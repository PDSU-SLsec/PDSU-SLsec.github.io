---
title: 常驻服务管理
icon: mdi:format-list-bulleted-square
order: 9
category:
  - 运维
tag:
  - Docker
  - systemd
  - AstrBot
---

服务器上除了几个大项目，还常驻着聊天机器人、论坛、文件分享、writeup 平台等。管理这类服务的原则：**先盘点再动手，记住 path/compose/systemd 三件套，更新前备份数据**。

## 先学会盘点现状

每次维护前先跑：

```bash
ssh slsec 'docker ps --format "table {{.Names}}\t{{.Image}}\t{{.Status}}\t{{.Ports}}"'
ssh slsec 'systemctl list-units --type=service --state=running | grep -E "docker|nginx|labgw|sl-shell"'
ssh slsec 'ss -ltnp | head -40'
ssh slsec 'df -h /; free -h'
```

## sl-shell-bot（AstrBot）

聊天机器人栈位于 `/home/slsec/sl-shell-bot/AstrBot`，WebUI 在 `http://172.16.173.140:6185`。

### 启停与日志

```bash
cd /home/slsec/sl-shell-bot/AstrBot

# 手动启停
docker compose -f compose.yml -f compose.source.yml up -d --remove-orphans
docker compose -f compose.yml -f compose.source.yml down

# 看日志
docker logs --tail 100 astrbot
```

### 开机自启

由 `/etc/systemd/system/sl-shell-bot.service` 管理（oneshot + RemainAfterExit，状态 `active (exited)` 是正常的）：

```ini
[Unit]
Description=sl-shell-bot AstrBot stack
Requires=docker.service
After=docker.service network-online.target
Wants=network-online.target

[Service]
Type=oneshot
RemainAfterExit=yes
WorkingDirectory=/home/slsec/sl-shell-bot/AstrBot
ExecStart=/usr/bin/docker compose -f compose.yml -f compose.source.yml up -d --remove-orphans
ExecStop=/usr/bin/docker compose -f compose.yml -f compose.source.yml down
TimeoutStartSec=0

[Install]
WantedBy=multi-user.target
```

修改 unit 后：

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now sl-shell-bot.service
systemctl status sl-shell-bot.service --no-pager
```

### 常见故障

- **WebUI 打不开**：`docker ps` 看 `astrbot` 是否在跑；`ss -ltn | grep 6185` 看端口是否监听；`docker logs astrbot` 看启动报错。
- **插件推送失败**：日志里若提示连接 `172.29.184.111` 失败，说明某个插件依赖另一个内网服务，先确认网络可达再查插件配置，不要先重启容器。
- **非交互 sudo 失败**：SSH 远程执行时使用 `printf '%s\n' '<密码>' | sudo -S -p '' <命令>`；若失败次数过多被 faillock 锁住，需要本机管理员执行 `faillock --user slsec --reset`。
- **修改配置后不生效**：确认改的是 `~/sl-shell-bot/AstrBot/data` 下的配置文件，而不是容器内临时副本；然后重启 compose。

## slsec-forum

课程设计论坛，目录 `/home/slsec/slsec-forum/`，技术栈是 Rust（Axum）+ MySQL + Redis，曾被 Tauri 客户端访问。

### 构建与部署

```bash
# 本地构建镜像
cargo build --release --manifest-path server/Cargo.toml
docker build -f Dockerfile.server -t slsec-forum-server .

# 导出并上传（服务器拉镜像不稳定时可一并带 Redis 镜像）
docker save slsec-forum-server | gzip > /tmp/slsec-forum-server.tar.gz
scp /tmp/slsec-forum-server.tar.gz slsec@172.16.173.140:/home/slsec/slsec-forum/
scp docker-compose.yml slsec@172.16.173.140:/home/slsec/slsec-forum/

# 服务器加载并启动
cd /home/slsec/slsec-forum
docker load < slsec-forum-server.tar.gz
docker compose down
docker compose up -d
```

环境变量（示意，值以服务器现场为准）：

```dotenv
DATABASE_URL=mysql://<user>:<password>@mysql:3306/slsec_forum
REDIS_URL=redis://redis/
JWT_SECRET=<随机字符串>
PORT=3000
DB_MAX_CONNECTIONS=50
```

### 排查经验

- **客户端连不上 API**：先在服务器 `curl http://127.0.0.1:3000/api/categories` 验证后端本身；若服务器通、客户端报 `Load failed`，Windows 上检查是不是旧的 Tauri release 二进制（重新 `npx tauri build --no-bundle`），macOS 上检查 WebKit 对局域网明文 HTTP 的限制。
- **端口**：这个项目早年用 3000，现在 3000 已被 HOC 占用；重新部署前先改端口或停掉冲突服务。
- **测试容器**：曾用 `slsec-forum-test` 映射 `5000:3000` 连接同一网络做对比测试；确认测试完删除，避免长期占用端口和数据库连接。

## writeup-platform

服务器上有三件套容器：`writeup-platform-frontend-1`（对外 `3001->80`）、`writeup-platform-server-1`（内部 8080）、`writeup-platform-postgres-1`（内部 5432）；部署目录为 `~/writeup-platform`。

```bash
cd ~/writeup-platform
docker compose ps
docker compose up -d
docker logs --tail 100 writeup-platform-server-1
```

入口 `http://172.16.173.140:3001`，控制台登录页在 `/login`。若浏览器控制台报 CORS（例如页面在 `:3001` 请求 `http://172.16.173.140/api/...` 被拒）：

- 优先统一为同源访问，通过前端反向代理把 `/api` 转到后端；
- 或把实际访问的 Origin 明确加入后端 CORS 允许列表；
- 不要在未确认来源的情况下简单 `Access-Control-Allow-Origin: *` 配上凭证。

## 其他容器与清理

历史上还出现过这些常驻/临时容器：`fileshare` / `fileshare-nginx`（8080）、`join-gate`（8787）、`rules-banner`（5000）、`iperf3-server`（5201）、`vsftpd`、`music-service`（8090）、`targets-atk-04-stored-xss`（测试靶机残留）等。

定期巡检命令：

```bash
# 已退出的容器
ssh slsec 'docker ps -a --filter status=exited --format "{{.Names}}\t{{.Image}}\t{{.Status}}"'
# 占用磁盘的前几名
ssh slsec 'docker system df'
# 清理无用镜像/构建缓存（确认没有要保留的旧版本后再执行）
ssh slsec 'docker image prune -f'
```

注意：

- `docker system prune -a` 会删掉未使用镜像，包括回滚用的旧版本镜像，生产更新前后不要随手执行。
- 临时靶机/测试容器用完就 `docker rm -f`，并确认释放了宿主机端口。
- 长期运行的容器必须有 `restart: unless-stopped` 或 systemd 托管，服务器重启后要能自己回来。
