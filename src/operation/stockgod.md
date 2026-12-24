---
title: STOCK GOD 部署与运维
icon: mdi:chart-line
order: 5
category:
  - 运维
tag:
  - Rust
  - Docker
  - ModSecurity
---

STOCK GOD 是 Rust 写的金融模拟攻防沙盒，生产目录在服务器 `~/stockgod`，对外入口 `http://172.16.173.140:9000`。运维重点是：**在线更新不能丢数据，性能问题先看数据库和单线程撮合，而不是盲目加核**。

## 容器结构

`docker-compose.yml` 里有两个服务：

| 容器 | 镜像 | 职责 |
| --- | --- | --- |
| `stockgod-app` | `stockgod-app:<版本>`，Alpine 运行时 + 静态 musl 二进制 | 交易、结算、API 与页面，内部监听 9000 |
| `stockgod-waf` | `owasp/modsecurity-crs:nginx-alpine` | 对外 9000 入口，转发到 `app:9000`；ModSecurity 设为 `DetectionOnly`，日志写入共享卷 `/waf/audit.log` 供应用触发安全成就 |

- 端口：`0.0.0.0:9000->8080/tcp` 映射到 `stockgod-waf`，`app` 只在内部网络暴露 `9000`。
- 数据：宿主机 `~/stockgod/data/` 挂载到容器 `/data`，核心是 SQLite `stockgod.db`。
- 资源：`stockgod-app` 建议 `cpus: 8`、`mem_limit: 4g`；`stockgod-waf` 为 `cpus: 2`、`mem_limit: 1g`。
- 健康检查：`GET /api/health`；基础信息：`GET /api/meta`。

## 构建与首次部署

本地交叉编译静态二进制，再传到服务器做小镜像：

```bash
# 本地
cargo zigbuild --release --target x86_64-unknown-linux-musl

scp target/x86_64-unknown-linux-musl/release/stockgod slsec:~/stockgod/stockgod-<版本>
ssh slsec 'cd ~/stockgod && docker build -q -f Dockerfile.runtime -t stockgod-app:<版本> .'
ssh slsec 'cd ~/stockgod && docker compose up -d'
```

`docker-compose.yml` 的 `app.image` 必须写成 `stockgod-app:<明确版本>`，不要依赖 `latest` 或旧 tag。

部署后验证：

```bash
curl -s http://172.16.173.140:9000/api/health
curl -s http://172.16.173.140:9000/api/meta
ssh slsec 'docker ps --filter name=stockgod --format "table {{.Names}}\t{{.Image}}\t{{.Status}}\t{{.Ports}}"'
```

## 标准更新流程

目录中 `deploy/autopatch.sh` 是补丁工具，默认行为是**保留数据库**：

```bash
cd ~/stockgod

# 构建/加载新镜像后，切换并做健康检查（默认保留数据）
IMAGE_NEW=stockgod-app:<新版本> IMAGE_OLD=stockgod-app:<旧版本> ./deploy/autopatch.sh apply

# 指定时间执行（同样保留数据）
./deploy/autopatch.sh schedule "2026-12-12 22:00"

# 只有明确要清库时才允许重置，必须二次确认
CONFIRM_RESET=1 ./deploy/autopatch.sh apply --reset
```

操作要点：

1. 更新前确认 `backups/pre-*.tgz` 备份已经生成，或手动再备份一份 `data/stockgod.db*`。
2. 更新后核对实际镜像版本与资源限制：
   ```bash
   docker ps --filter name=stockgod-app --format "{{.Image}} {{.Status}}"
   docker inspect stockgod-app --format 'cpus={{.HostConfig.NanoCpus}} mem={{.HostConfig.Memory}}'
   ```
3. 如果 `docker ps` 显示 Up 但接口超时，看日志：
   ```bash
   docker logs --tail 100 stockgod-app
   ```
4. 如果 compose 里镜像 tag 没更新，重建后可能回退到旧镜像；每次改 compose 都重新确认 `image:` 行。
5. 脚本从 Windows 编辑后要转 LF，否则会出现 `env: 'bash\r': No such file or directory`：
   ```bash
   sed -i 's/\r$//' deploy/autopatch.sh
   ```

## 性能排查：CPU 打满

曾出现的现象：容器 CPU 长期 100%，调高 CPU 限额也没改善。原因是成就引擎每 10 秒遍历所有账户、逐账户查询并做全表审计关联；SQLite 单写连接 + 撮合单线程，堆核数没有意义。

处理思路：

1. 先看当前 CPU 与账户规模：
   ```bash
   docker stats --no-stream stockgod-app
   curl -s http://127.0.0.1:9000/api/meta
   ```
2. 不在生产上直接试错，复制数据库到临时目录，用副本容器验证：
   ```bash
   ssh slsec 'rm -rf /tmp/sg-exp && mkdir -p /tmp/sg-exp && cp ~/stockgod/data/stockgod.db* /tmp/sg-exp/'
   ssh slsec 'docker run -d --name sg-exp -p 9002:9000 -e DATA_DIR=/data -e PORT=9000 -e WAF_LOG= -v /tmp/sg-exp:/data stockgod-app:<新版本>'
   ```
   验证副本的 `/api/meta` 账户数一致、CPU 用量下降、账本对账通过。
3. 已落地的优化方式：成就评估改为一条聚合 SQL 算全量排名，每轮只评估 32 个账户轮转；审计关联从每账户一次改为每轮一次。生产上 2,000+ 账户时 CPU 可从 100% 降到个位数。
4. 确认副本无误后再原地更新生产，更新后核对账户数没有减少。

## 高并发与故障处理

实测这套架构（SQLite 单写 + 单线程撮合）应用层大约承受 **200–300 tx/s**。压测或对抗时：

- 不要把客户端并发开到几千；4,000+ 并发可能把排行榜接口打成 502，服务恢复需要时间。
- 出现 502 先降低/停止压测，再检查：
  ```bash
  curl -s -m 5 http://172.16.173.140:9000/api/health
  ssh slsec 'docker logs --tail 100 stockgod-app'
  ssh slsec 'docker stats --no-stream stockgod-app stockgod-waf'
  ```
- 服务恢复后验证 `/api/meta` 和排行榜能正常返回，再恢复业务。
- 已知待修问题：限流按请求头 `X-Forwarded-For` 识别来源 IP，可被伪造绕过；修复方向是改用 TCP 真实来源地址，并确保最外层代理正确覆盖该头。

## 数据保护与回滚

- 日常更新严禁顺手删除 `data/stockgod.db*`；`autopatch.sh apply` 默认保留数据，只有 `CONFIRM_RESET=1 ... --reset` 才清库。
- 备份文件在 `~/stockgod/backups/pre-*.tgz`，保留旧镜像 `stockgod-app:<旧版本>` 至少一轮，出问题可以切回。
- 如果数据库损坏或需要迁移，先停容器再复制文件，不要对正在写的 SQLite 文件直接做破坏性操作。
- 需要清库重来必须由管理员确认，并保留旧库备份；清库后 `/api/meta` 的账户数和初始资金应回到预期种子值。
