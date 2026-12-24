---
title: 系统操作：更新、重启与维护
icon: mdi:cog-sync
order: 2
category:
  - 运维
tag:
  - Arch Linux
  - systemd
  - 系统更新
---

这篇讲服务器系统本身的维护：看系统状态、日常更新、重启、服务接管和应急处理。原则是**先确认影响范围、先备份、能软重启就不硬重启，不在比赛或备份进行中升级**。

## 日常巡检

```bash
# 运行时间、负载、内存、磁盘
uptime
free -h
df -h /
df -h /boot /srv /mnt/data

# 失败的系统服务与本次启动的错误日志
systemctl --failed
journalctl -p err -b --no-pager | tail -50

# 登录会话与时间同步
who
timedatectl
```

容器和平台侧顺便看一眼：

```bash
docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
docker ps -a --filter status=exited --format "{{.Names}}\t{{.Status}}"
docker system df
kubectl get pods -n ret2shell-platform
ss -ltn | head -40
```

巡检时重点看：

- 根分区或 `/boot` 是否快满；`/boot` 空间不足会导致内核更新失败；
- `systemctl --failed` 是否有 failed 服务；
- 是否有反复重启/退出的容器；
- 日志是否在快速增长（`journalctl --disk-usage`）。

## 系统更新

服务器是 Arch Linux，使用滚动更新。**只做完整升级，不做只升单个包的局部更新**。

### 更新前

1. 确认当前没有正在进行的比赛、对抗赛或重要数据写入；
2. 记录当前内核版本，确认如果更新后需要重启，自己能接受这段时间服务中断：
   ```bash
   uname -r
   pacman -Q linux
   ```
3. 确认磁盘空间：
   ```bash
   df -h / /boot
   ```
4. 备份关键配置和数据（至少 `~/stockgod/data`、`~/services/galileo-checkin-backend/data`、`/srv/ret2shell` 的数据库备份，以及改过的 systemd unit / compose / `.env`）。

### 执行完整升级

```bash
sudo pacman -Syu
```

注意：

- 全程保持交互，认真看输出；不要用 `--noconfirm` 无人值守升级生产服务器。
- 如果提示需要替换包、删除冲突包、更新 `.pacnew` 配置，先停下来确认，不清楚就先取消或问管理员，不要盲按回车。
- 升级过程中若更新了内核、systemd、glibc、OpenSSL 等基础组件，通常需要重启才能让新版本完全生效；不要刚升级完就认为已经在跑新内核。
- 升级完成后检查：
  ```bash
  pacman -Q linux
  systemctl --failed
  journalctl -p err -b --no-pager | tail -30
  ```
- 若要清理 Pacman 缓存，先确认 `paccache` 是否已安装（来自 `pacman-contrib`），保留最近几个版本以便回滚；不要 `pacman -Rns` 乱删系统依赖。

### 更新后的配置合并

升级后如果出现 `*.pacnew` / `*.pacorig`，说明默认配置和你的配置不一致：

```bash
# 找出待合并的配置（若已安装 pacdiff）
sudo pacdiff
```

处理原则：先备份原文件，再逐项对比合并；不要直接覆盖掉服务器上改过的网络、SSH、systemd 配置。

## 重启服务器

重启前先判断：**能不能只重启单个服务？** 能只重启 `docker compose` 服务、单个 systemd 服务或 k3s Pod，就不要重启整机。

### 重启前检查

```bash
# 确认没有正在进行的包管理/更新
pgrep -af 'pacman|mkinitcpio' || true

# 确认没有正在跑的备份/压缩任务
pgrep -af 'rsync|tar|xz|zstd|pg_dump|mysqldump' || true

# 确认需要随系统自动恢复的容器/服务有自启策略
docker inspect --format '{{.Name}} restart={{.HostConfig.RestartPolicy.Name}}' $(docker ps -q)
systemctl is-enabled sl-shell-bot.service docker
```

如果发现某个容器没有 `restart: unless-stopped` 或 systemd 托管，重启后它不会自己回来，需要提前补好或准备好手动启动命令。

### 正常重启

提前通知使用者（比赛群/实验室群），然后：

```bash
# 可选：延迟 5 分钟并给登录用户发提示
sudo shutdown -r +5 "服务器维护重启，请保存工作"

# 取消已计划的重启
sudo shutdown -c

# 立即正常重启（sync 会由 systemd 处理，也可以先手动 sync）
sync
sudo systemctl reboot
```

- SSH 会断开，这是正常的；等待机器重新启动后重新连接。
- 如果机器在办公室且你不在现场，先确认有人能处理"重启后起不来"的情况，再执行远程重启。
- 不要在系统更新/写盘过程中强行断电；不要连续重复按电源键或反复 `reboot`。

### 重启后验收

机器回来后按顺序检查：

```bash
ssh slsec 'uptime'

# 系统层
ssh slsec 'systemctl --failed; journalctl -p err -b --no-pager | tail -40'

# 容器与自启服务
ssh slsec 'docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"'
ssh slsec 'systemctl status sl-shell-bot.service --no-pager'

# Kubernetes 平台
ssh slsec 'kubectl get pods -n ret2shell-platform'

# 关键服务健康检查
curl -s -m 5 http://172.16.173.140:8710/healthz
curl -s -m 5 http://172.16.173.140:9000/api/health
curl -s -m 5 http://172.16.173.140:3000/api/health
```

同时确认：

- `uname -r` 是否已经切到新内核；
- 历史数据（STOCK GOD 账户、labgw 数据库、Ret2Shell 用户数据）能正常打开；
- SSH、Web 服务、靶机平台和 RustDesk 中继都能访问；
- 日志里没有新的启动失败/崩溃循环。

## 关机和计划维护

远程执行关机前必须确认现场有人能重新开机，否则不要关：

```bash
sudo shutdown -h +5 "服务器计划关机，请保存工作"
# 取消计划关机
sudo shutdown -c
```

建议把系统更新安排在低峰时段（避开比赛、教学对抗和集体提交/备份），一次只做一类变更：要么系统升级，要么服务升级，出问题更容易定位。

## 单服务重启与自启管理

优先重启单个服务：

```bash
# systemd 服务
systemctl status <unit>
sudo systemctl restart <unit>
journalctl -u <unit> -b --no-pager | tail -50

# Docker Compose 项目
cd <项目目录>
docker compose restart
docker compose up -d --force-recreate <service>
```

修改 systemd unit 后：

```bash
sudo systemctl daemon-reload
sudo systemctl restart <unit>
```

容器服务更新后确认重启策略：

```yaml
restart: unless-stopped
```

## 日志、缓存与磁盘维护

```bash
# 系统日志占用与清理（保留最近 14 天）
journalctl --disk-usage
sudo journalctl --vacuum-time=14d

# Pacman 缓存（需 pacman-contrib）
sudo paccache -r

# Docker 占用情况；清理前确认没有要保留的旧镜像/数据卷
docker system df
# 只清悬空镜像，不要随手 docker system prune -a
docker image prune -f

# 找出大文件/大日志
du -sh /var/log/* 2>/dev/null | sort -h | tail -10
du -sh /srv/ret2shell/backend/storage/* 2>/dev/null | sort -h
```

注意：

- 不要删 `/srv/ret2shell/backend/storage/` 下的数据库/日志/Registry PV，空间不够先备份迁移；
- 不要对正在写的 SQLite/PostgreSQL 数据文件做删除；
- 清理旧 Docker 镜像前确认还留着最近一次可回滚的版本。

## 基础故障排查

### SSH 连不上或系统卡死

1. 先确认是否在校园网、本机代理是否劫持路由；
2. 找现场/老师确认服务器电源与网线是否正常，是否有系统日志画面；
3. 如果能连但 shell 卡住，另开窗口看是否被升级/磁盘满/高负载卡住；
4. 无法远程处理时，由现场人员接入显示器和键盘排查，避免远程反复强制重启导致文件系统损坏。

### 系统负载高或内存不足

```bash
uptime
top -b -n1 | head -20
ps aux --sort=-%cpu | head -15
ps aux --sort=-%mem | head -15
dmesg -T | tail -50
```

先判断是哪个服务（例如 STOCK GOD 压测、某个容器死循环、备份任务），优先停掉对应压测/任务或限制容器资源，不要直接杀系统关键进程。

### 磁盘满了

```bash
df -h
df -i
du -xh --max-depth=2 / 2>/dev/null | sort -h | tail -20
```

优先清理日志、临时 tar 包、悬空镜像、旧缓存；涉及数据库/PV 的必须先备份再操作。清理后确认 `df -h` 恢复余量，再重启受影响服务。

### 重启后某个服务没起来

```bash
systemctl --failed
journalctl -u <unit> -b --no-pager | tail -100
docker ps -a
docker logs --tail 100 <容器名>
kubectl get pods -n ret2shell-platform
kubectl describe pod -n ret2shell-platform <pod名>
```

先看日志定位原因（挂载路径、端口冲突、镜像损坏、数据库锁/权限），再修复启动；不要在不了解原因的情况下反复覆盖数据卷。

### 时间不对

时间偏移会导致 TLS、登录验证码、签到时间、审计记录异常：

```bash
timedatectl
# 确认 NTP 同步开启；若时间偏差很大，先检查网络再同步
sudo timedatectl set-ntp true
timedatectl show
```

## 系统维护检查清单

**更新前**

- [ ] 不在比赛/对抗/值班高峰，已通知使用者
- [ ] 关键数据已备份，知道回滚方式
- [ ] `/boot`、`/` 空间充足
- [ ] 记住当前内核版本和关注的 systemd 服务

**更新后**

- [ ] `pacman -Syu` 完整结束，没有中断报错
- [ ] `.pacnew` 配置已确认处理
- [ ] 需要时已重启，重启后系统/容器/k3s/核心健康接口全部正常
- [ ] 日志无新增持续报错，旧数据可访问

**重启前后**

- [ ] 确认可现场恢复，能只重启服务就不重启整机
- [ ] 所有需要常驻的服务有自启策略
- [ ] 重启后逐项检查 `systemctl`、`docker ps`、k3s Pod 和健康接口
