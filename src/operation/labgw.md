---
title: labgw 路由器与签到平台
icon: mdi:router-wireless
order: 3
category:
  - 运维
tag:
  - OpenWrt
  - Go
  - FastAPI
  - SQLite
---

labgw 是实验室 605B 的签到与治理平台：RM2100 上刷 OpenWrt 并运行 Go 程序 `labgw`，负责门户认证、设备采集和网络准入；后端部署在 `172.16.173.140:8710`，用 FastAPI + SQLite 提供看板、到访日志、值班、座位抽卡与审计。

## 组件与路径

| 位置 | 作用 |
| --- | --- |
| 路由器 `192.168.1.1` | RM2100，OpenWrt 24.10.8，LAN `192.168.1.0/24` |
| 路由器 `/usr/sbin/labgw` | Go 采集/准入程序 |
| 路由器 `/etc/labgw/config.json` | 后端地址、Token、扫描接口等，权限 600 |
| 路由器 `/etc/labgw/users.tsv` | 设备认证表：MAC、IP、姓名、学号、时间戳、类型 |
| 路由器 `/etc/labgw/spool/` | 后端不可达时的本地缓存 |
| 路由器 `/etc/init.d/labgw` | procd 服务，开机自启 S99labgw |
| 服务器 `~/services/galileo-checkin-backend` | FastAPI + SQLite 后端，Docker Compose |
| 服务器 `/data/checkin.db`（容器内） | 签到/值班/座位/审计数据库，容器卷挂载 |

仓库在 `PDSU-SLsec/rm2100-tools`（路由器端与门户脚本）和 `PDSU-SLsec/galileo-checkin`（后端与前端模板），均为私有仓库，修改后按仓库内测试再发布。

## 路由器日常操作

### 查看状态

```bash
ssh root@192.168.1.1

# 服务与日志
logread -e labgw | tail -30
ps | grep labgw
/usr/sbin/labgw -c /etc/labgw/config.json version
/usr/sbin/labgw -c /etc/labgw/config.json scan

# 认证名单与防火墙
cat /etc/labgw/users.tsv
nft list table inet labgw
```

`users.tsv` 每行用制表符分隔，格式是：

```text
<mac>\t<ip>\t<姓名>\t<学号>\t<时间戳>\t<phone|laptop|tablet|other>
```

- `phone` 才计入在场/考勤；
- `laptop`、`tablet` 保留上网权限，但不产生在场观察；
- `other` 适合打印机等设备，可作为白名单直接访问公网，不计入考勤；
- 名字和学号会被同步到后端标签表，改学号应改这里，而不是只手改数据库。

修改后让规则生效：

```bash
/usr/sbin/labgw -c /etc/labgw/config.json rules apply
/etc/init.d/labgw restart
logread -e labgw | tail -20
```

### 把设备加入白名单/修正类型

1. 先确认设备 MAC 与当前 IP（`ip neigh` 或 `cat /proc/net/arp`）。
2. 在 `/etc/labgw/users.tsv` 中改对应行（新增设备时补一行），`kind` 设为 `other`/`laptop` 等。
3. 执行 `rules apply` 并重启 `labgw`，确认 `nft list table inet labgw` 中已出现该 MAC。
4. 如果该设备之前被误判为"人"，到后端管理页/数据库清理它的历史观察记录，并在审计中留下说明；不要直接删整个人的记录。

### 校园网自动认证

路由器通过无线 STA 连校园网 `PDSWF-ST`（接口 `wwan`），有线 `wan` 口并未参与上网。自动认证相关文件：

- `/root/portal_login.sh`：登录校园网门户；
- `/root/portal_watchdog.sh`：检测掉线并重新认证；
- `/etc/hotplug.d/iface/99-portal-login`：接口上线触发；
- `crond` 定时保活（正常情况下 2 分钟一次）。

查看认证日志与当前 IP：

```bash
tail -n 30 /root/portal.log
ip -4 addr show wwan
ping -c 2 223.5.5.5
```

配置里的账号密码只保存在路由器上，权限收紧为 600/700，不写入仓库。

## 后端部署与更新

服务器上的目录是 `~/services/galileo-checkin-backend`，核心文件：`app.py`、`db.py`、`templates/`、`static/`、`Dockerfile`、`docker-compose.yml`、`.env`。

更新流程：

```bash
# 1. 本地运行测试
uv run pytest -q

# 2. 备份服务器数据库
ssh slsec 'cd ~/services/galileo-checkin-backend && cp data/checkin.db data/checkin.db.bak.$(date +%F-%H%M)'

# 3. 传代码（不要覆盖服务器上的 .env 和 data/）
scp app.py db.py slsec:~/services/galileo-checkin-backend/
scp templates/*.html static/* slsec:~/services/galileo-checkin-backend/templates/  # 按实际目录传

# 4. 重建并启动
ssh slsec 'cd ~/services/galileo-checkin-backend && docker compose up -d --build'

# 5. 验证
curl -s http://172.16.173.140:8710/healthz
docker ps --filter name=galileo
docker logs --tail 50 galileo-checkin
```

服务只保留一个对外容器 `galileo-checkin`，监听 `8710`；早期只读展示容器占用的 `8711` 已合并掉，大屏直接访问 `http://172.16.173.140:8710/board`。

### 备份与恢复

```bash
# 备份
docker cp galileo-checkin:/data/checkin.db /tmp/checkin.db.$(date +%F-%H%M)

# 恢复：先停容器，替换数据库文件，再启动
docker compose stop
cp data/checkin.db.bak.<时间> data/checkin.db
docker compose start
curl -s http://127.0.0.1:8710/healthz
```

恢复前建议把当前数据库也留一份，避免误覆盖。

## 日常使用入口

| 路径 | 谁用 | 用途 |
| --- | --- | --- |
| `/`、`/board` | 所有人/大屏 | 在场看板、手动签退/恢复 |
| `/visits`、`/visits.csv` | 所有人/管理员 | 到访日志与导出 |
| `/duty`、`/seats`、`/draw` | 所有成员 | 本周值班、座位使用、抽卡展示 |
| `/schedule/template` | 成员 | 下载课表 CSV 模板 |
| `/member/login`、`/member` | 成员 | 学号 + 4 位个人码登录；请假/替补/固定座申请 |
| `/login` | 管理员 | 管理后台登录 |
| `/admin/seats` | 管理员 | 目标周座位抽签、异常重抽、固定座绑定 |
| `/admin/duty` | 管理员 | 目标周值班抽签、停值周/恢复 |
| `/admin/members` | 管理员 | 成员管理、生成/重置个人码 |
| `/admin/schedule` | 管理员 | 导入课程表 CSV |
| `/admin/fixed` | 管理员 | 固定席位申请、考核、收回、豁免 |
| `/audit` | 所有人 | 公开审计记录 |

管理员常用操作：

- **补录考勤/绑定固定座**：先在审计里确认当前周和目标成员，操作时写清原因；补录数据会进入公开审计。
- **异常重抽**：管理页默认显示下一周；重抽前看清"目标周"再点，重抽后确认审计里的 `seat.redraw target=YYYY-MM-DD`。
- **停值周**：节假日/封楼期间在 `/admin/duty` 设置停值周并填写原因，恢复时手动取消。
- **设备处理**：误导设备不要直接删人，按上面的 `users.tsv` 方法改类型并清理对应观察记录，审计里保留 `device.*` 事件。

## 常见故障处理

### 在场列表里人不对/重复

1. 看 `/api/presence` 返回了哪些 MAC：
   ```bash
   ssh slsec "curl -s http://127.0.0.1:8710/api/presence"
   ```
2. 核对 `users.tsv` 里这些 MAC 的人名、学号、类型是否一致；同一学号多台设备会在前端按人头合并，但标签/学号写错会拆成两个人。
3. 检查是否有笔记本/平板被标成 `phone`，或打印机被当成设备；修正 `users.tsv` 并重启 `labgw`。
4. 看后端审计是否有管理员补录、去重等操作。

### 同学反馈经常掉线、时长传不上去

先查 WAN 口闪断，不要先怀疑 Wi-Fi：

```bash
ssh root@192.168.1.1
logread | grep -E "wan.*Link|netifd" | tail -50
ifstatus wan
cat /etc/config/network | grep -A3 "config interface 'wan'"
```

如果日志里 `wan` 口每隔几秒 up/down，导致 `netifd` 反复拉起 `udhcpc`、重载防火墙和 `dnsmasq`：

```bash
cp /etc/config/network /etc/config/network.bak.$(date +%Y%m%d%H%M)
uci set network.wan.auto='0'
uci set network.wan6.auto='0'
uci commit network
```

并把 portal 保活改成 2 分钟。观察 2 分钟内不再重配、负载下降、`labgw` 日志不再出现上传失败即可。WAN 口网线本身有问题时先拔掉或换线，将来需要用有线作为上游再恢复 `auto='1'`。

### 后端收不到路由器上报

```bash
# 服务器健康
curl -s http://172.16.173.140:8710/healthz
# 路由器是否能访问服务器
ssh root@192.168.1.1 'curl -s --max-time 5 http://172.16.173.140:8710/healthz'
# 看路由器缓存
ssh root@192.168.1.1 'ls -lh /etc/labgw/spool; logread -e labgw | tail -20'
```

恢复后缓存会自动重放；如果一直堆积，检查 `config.json` 的 `server_url`、Token 是否与服务器 `.env` 一致。

### 改了代码但页面没变

- 确认只把文件传到了服务器，且执行了 `docker compose up -d --build`；只 `scp` 不重建容器，运行的还是旧镜像。
- 如果是热更新临时文件，重建前先 `docker compose build` 确认新文件已经进镜像，避免下次重建被旧代码覆盖。
- 页面缓存问题可以强刷或用无痕窗口验证。

## 发布前检查

- 后端：`uv run pytest -q` 通过；确认没有把真实成员姓名/学号/Token 写进测试数据或种子常量。
- 路由器端：`go test ./...` 通过；确认 `config.example.json` 里 Token 是占位符，仓库没有提交 `users.tsv` 和真实账号。
- 推送私有仓库前检查 commit 作者与邮箱，别用错成别人的 GitHub noreply 邮箱。
