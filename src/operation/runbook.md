---
title: 值班排障速查
icon: mdi:lifebuoy
order: 10
category:
  - 运维
tag:
  - 故障排查
  - Checklist
---

出问题时先别急着重启。按这篇的顺序查，能区分"服务器挂了、服务挂了、还是网络/入口问题"，也能避免误删数据。

## 第一步：确认范围

```bash
# 能登录服务器吗？
ssh slsec 'hostname; uptime; whoami'

# 资源与磁盘还正常吗？
ssh slsec 'free -h; df -h /; uptime'

# 有哪些容器在跑/退出了？
ssh slsec 'docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"; docker ps -a --filter status=exited --format "{{.Names}}\t{{.Status}}"'
```

- SSH 都连不上：先看自己是否在校园网、代理是否劫持路由、服务器是否断电/断网。
- SSH 能通但网站打不开：继续查端口、容器/服务、健康接口。

## 常用健康检查

| 服务 | 检查命令 | 正常表现 |
| --- | --- | --- |
| Ret2Shell | `curl -I http://127.0.0.1/` + `kubectl get pods -n ret2shell-platform` | HTTP 返回正常，Pod Running |
| labgw 后端 | `curl -s http://127.0.0.1:8710/healthz` | 返回健康状态 |
| STOCK GOD | `curl -s -m 5 http://127.0.0.1:9000/api/health` | 返回 `"status":"ok"` |
| HOC | `curl -s -m 5 http://127.0.0.1:3000/api/health` | `db`、`redis` 均为 true |
| AstrBot | `docker logs --tail 50 astrbot` + `ss -ltn \| grep 6185` | 进程运行、端口监听 |
| RustDesk | `docker logs --tail 50 hbbs; docker logs --tail 50 hbbr` | 有监听/注册日志 |
| WebDAV | `curl -I http://127.0.0.1:28080/mdav/` | 返回 WebDAV 响应 |
| Docker Registry | `curl -I http://127.0.0.1:30310/v2/` | 返回 200/401 等 HTTP 响应 |
| 路由器 labgw | `ssh root@192.168.1.1 'logread -e labgw | tail -20'` | 无持续报错或 spool 堆积 |

## 常用命令速查

```bash
# 看某端口被谁占用
ss -ltnp | grep ':端口 '

# 看容器最近日志并跟踪
docker logs -f --tail 100 <容器名>

# 重启单个 compose 服务
cd <项目目录> && docker compose restart <服务名>
# 改了镜像或代码后重建
cd <项目目录> && docker compose up -d --force-recreate <服务名>

# 看 systemd 服务
systemctl status sl-shell-bot.service --no-pager

# Kubernetes 平台
kubectl get pods -n ret2shell-platform
kubectl logs -n ret2shell-platform ret2shell-platform-0 --tail=100
helm history ret2shell -n ret2shell-platform

# 路由器
ssh root@192.168.1.1
logread -e labgw | tail -30
nft list table inet labgw
```

远程执行带 sudo 的命令：

```bash
ssh slsec "printf '%s\n' '<sudo密码>' | sudo -S -p '' <命令>"
```

## 常见症状速查

| 症状 | 优先检查 | 处理方向 |
| --- | --- | --- |
| 某网站 502/504 | 后端容器是否在跑、健康接口、应用日志 | 先恢复后端；不要反复重启整个服务器 |
| 容器 Up 但接口超时 | `docker stats`、`docker logs`、SQLite 锁/CPU | 看是否性能打满或被压测，必要时限流/降并发 |
| 端口占用/启动失败 | `ss -ltnp \| grep ':端口 '` | 停掉旧容器或改端口，端口可能被别的项目复用 |
| 磁盘满 | `df -h`、`du -sh /srv/ret2shell/backend/storage/*`、`docker system df` | 清日志/旧镜像前确认不是数据卷/回滚镜像 |
| 平台升级后数据为空 | `kubectl get pvc,pv`、PV 下 `PG_VERSION` 目录 | 多半是 PGDATA 路径变化，按 Ret2Shell 文档备份后恢复 |
| 实验室同学掉线/时长不上传 | 路由器 WAN 口日志、`/etc/labgw/spool` | 多半 WAN 闪断导致 netifd 重配，关闭未用 wan auto 并调 portal 保活 |
| 题目打不开 | 平台分配的动态端口、容器映射、监听地址 | 确认服务监听 `0.0.0.0`，端口以当前 `docker ps`/平台为准 |
| 远程桌面连不上 | hbbs/hbbr 日志、21115–21119 端口、客户端 Key | 检查中继容器和客户端配置，必要时重启 RustDesk 容器 |
| 网页样式/接口没更新 | 镜像 tag、容器是否重建、浏览器缓存 | 重新 build 并 recreate，不要只传源文件 |

## 变更前检查清单

- [ ] 已确认要改的是哪台机器、哪个服务、哪个目录/容器；
- [ ] 已备份将要改动的数据（SQLite、PV、PostgreSQL dump、`.env` 等）；
- [ ] 已记录旧镜像 tag / 旧 chart 版本，知道怎么回滚；
- [ ] 脚本行尾是 LF，路径和端口没有写错；
- [ ] 改动先在副本或本地验证，再动生产。

## 变更后验收清单

- [ ] 容器/服务状态正常，不是刚启动又重启；
- [ ] 健康接口/页面返回正常；
- [ ] 关键数据还在（账户数、记录数、旧数据能打开）；
- [ ] 日志没有新的报错/异常堆栈；
- [ ] 已清理临时容器、临时 tar 包和测试文件。

## 敏感信息与权限

- 服务器密码、sudo 密码、数据库密码、Token、私钥只在服务器 `.env`、路由器配置或密码管理器中，不写进仓库、不贴到公开文档，也不要在群聊里明文传递。
- 需要发布到 GitHub 的代码先建私有仓库，删除真实成员姓名/学号/Token/测试数据后再考虑公开。
- 发现服务异常无法定位时，先保存现场日志与 `docker inspect` 信息，再联系管理员，不要直接删容器或数据卷。
