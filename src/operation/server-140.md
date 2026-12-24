---
title: 服务器上手指南
icon: mdi:server-network
order: 1
category:
  - 运维
tag:
  - Arch Linux
  - SSH
  - Docker
---

在动服务器之前，先把"机器长什么样、服务在哪、改完怎么验证"弄清楚。这篇是 `172.16.173.140` 的实操入口。

## 开始之前

- 必须连接校园网；服务器没有公网入口，离校后访问不了是正常现象。
- 需要有 SSH 密钥和管理员给的登录权限，`slsec` 用户可以通过 `sudo` 提权。
- 服务器上同时跑着 k3s、Docker Compose、systemd 服务和临时靶机容器，动手前先看现场，不要照旧文档直接覆盖。

### 配好 SSH 别名

把管理员提供的私钥放到本机 `~/.ssh/`（权限收紧到 `600`），然后在 `~/.ssh/config` 写：

```text
Host slsec
    HostName 172.16.173.140
    User slsec
    IdentityFile ~/.ssh/btrfs_id_ed25519
```

验证能否免密登录：

```bash
ssh slsec 'hostname && whoami'
```

输出 `slsec` 和 `slsec` 就说明通了。若卡住或超时，先确认自己在校园网内，再检查本机代理软件的 TUN/全局模式是否劫持了 `172.16.173.140` 的路由。

## 五分钟认识这台机器

| 项 | 情况 |
| --- | --- |
| 系统 | Arch Linux x86_64 |
| 资源 | 32 逻辑核，约 31 GiB 内存；根分区约 450 GiB |
| 容器 | Docker 29.x；另有 k3s/Helm 跑 Ret2Shell |
| 代理 | 系统 nginx 1.30.x |
| 权限 | `slsec` 属于 `docker`、`wheel` 等组，`sudo` 需要密码 |
| 位置 | 老师办公室，只接校园网 |

快速看现状：

```bash
ssh slsec 'uptime; free -h; df -h /; nproc'
ssh slsec 'docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"'
ssh slsec 'ss -ltn | head -30'
```

## 服务速查

| 端口/地址 | 服务 | 快速检查 |
| --- | --- | --- |
| 22 | SSH | `ssh slsec true` |
| 80 | nginx / Ret2Shell 平台 | `curl -I http://127.0.0.1/` |
| 1337 | Lean 4 题目容器 `lean-challenge` | `docker ps --filter name=lean-challenge` |
| 3000 | HACKER OF THE CRYPTO 前端 | `curl -s http://127.0.0.1:3000/api/health` |
| 3001 | writeup-platform 前端 | `curl -I http://127.0.0.1:3001/` |
| 5000 | rules-banner | `docker ps --filter name=rules-banner` |
| 6185 / 6199 | AstrBot WebUI/附属端口 | `docker logs --tail 50 astrbot` |
| 8080 | fileshare-nginx | `curl -I http://127.0.0.1:8080/` |
| 8710 | labgw 签到与治理平台 | `curl -s http://127.0.0.1:8710/healthz` |
| 8787 | join-gate | `docker ps --filter name=join-gate` |
| 9000 | STOCK GOD 沙盒 | `curl -s http://127.0.0.1:9000/api/health` |
| 21115–21119 | RustDesk hbbs/hbbr | `docker logs --tail 50 hbbs` |
| 28080 | WebDAV `/mdav/` | `curl -I http://127.0.0.1:28080/mdav/` |
| 30310 | 私有 Docker Registry（HTTP） | `curl -I http://127.0.0.1:30310/v2/` |
| 30000+ | 出题平台动态分配的靶机端口 | 以平台或 `docker ps` 当前显示为准 |

注意：端口会被新项目复用。例如 3000 在 6 月是 `slsec-forum`，12 月已经是 HOC 前端。每次部署前先执行：

```bash
ssh slsec 'ss -ltn | grep -E ":(端口号) " || echo free'
```

## 目录地图

| 服务器路径 | 对应内容 |
| --- | --- |
| `~/services/galileo-checkin-backend` | labgw 后端（Docker Compose，8710） |
| `~/stockgod` | STOCK GOD 应用、WAF、SQLite 数据与自动补丁脚本 |
| `~/hoc-exchange` | HOC 靶场四个容器与交付文档 |
| `~/lean2pwn` | Lean 4 kernel pwn 题目容器与 flag 文件 |
| `~/sl-shell-bot/AstrBot` | AstrBot 机器人栈 |
| `~/rustdesk` | RustDesk 中继与密钥数据 |
| `~/writeup-platform` | writeup-platform 的 compose 与数据 |
| `/srv/ret2shell/backend/storage/` | Ret2Shell 的本地 PV（PostgreSQL、缓存、日志、Registry） |
| `/mnt/data/.media` | WebDAV 媒体目录 |

## 改服务器前的固定动作

1. **确认目标**：`docker ps`、`ss -ltnp` 看当前容器和端口，确认没有改错环境。
2. **备份**：至少备份数据目录/数据库文件；Kubernetes 场景额外导出 Helm manifest 和 PV 目录。
3. **小步改动**：先本地改、本地测试，再 `scp` 或 `docker save` 上传，不在生产容器里直接改文件。
4. **验证**：看容器状态、健康检查和日志，不要只看 `docker compose up` 的输出。
5. **能回滚**：记下旧镜像 tag、旧配置备份路径，知道出问题时怎么退。

脚本和配置的约定：

- 从 Windows 传到 Linux 的 `.sh` 必须是 LF 行尾，否则会报 `env: 'bash\r': No such file or directory` 之类的错；必要时 `sed -i 's/\r$//' file.sh`。
- 非交互 SSH 下 `sudo` 没有终端，远程命令可用 `printf '%s\n' '<密码>' | sudo -S -p '' <命令>`；高危操作尽量人工交互执行。
- 不要把真实密码、Token、私钥写进仓库或文档，部署前检查 `.env`、`users.tsv`、SQLite 数据和测试用例里的真实姓名学号。

## 连不上服务器怎么办

按顺序排查：

```bash
ping 172.16.173.140
curl -v --max-time 5 http://172.16.173.140/healthz
ssh -v slsec true
```

- 完全不通：先确认连着校园网，不是手机热点或校外网络。
- 本机能访问其他校内站点但连不上服务器：检查 Clash/Mihomo 是否开了 TUN 模式，可给 `172.16.173.140/32` 加直连规则，或临时关掉代理。
- 能 ping 但 22 不通：确认没有误改防火墙/路由，联系管理员从路由器侧检查。

## 下一步

各服务的部署、更新和排障分别见：

- [系统操作：更新、重启与维护](./system.md)
- [Ret2Shell 与 k3s 升级排障](./ret2shell.md)
- [labgw 路由器与签到平台](./labgw.md)
- [STOCK GOD 部署与运维](./stockgod.md)
- [HOC 部署与交付](./hoc.md)
- [CTF 出题容器与私有仓库](./ctf-containers.md)
- [远程访问与文件传输](./remote-access.md)
- [常驻服务管理](./other-services.md)
- [值班排障速查](./runbook.md)
