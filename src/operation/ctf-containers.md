---
title: CTF 出题：容器、私有仓库与端口
icon: mdi:docker
order: 7
category:
  - 运维
tag:
  - Docker
  - CTF
  - Registry
---

一道题从本地 Dockerfile 到服务器上能打的靶机，要过四关：镜像做对、Flag 注入对、端口分对、平台/选手连得上。这篇是出题到上线的操作流程。

## 出题镜像的硬性约定

1. **Flag 通过环境变量注入**：容器启动时从 `FLAG`（或平台约定的 `DASFLAG` / `A1CTF_FLAG`）读取并写到文件，不能把 flag 硬编码进镜像。
2. **监听端口可配**：程序监听 `PORT` 环境变量指定的端口，默认给一个合理值，平台负责对外映射。
3. **交付物是镜像 tar**：本地 `docker save -o <题目>.tar <镜像>`，平台侧 `docker load` 后编排；需要下发的附件从容器里 `docker cp` 出来。
4. **最小化镜像**：优先 `alpine` / `nginx:alpine` / 静态二进制，减少传输时间和启动开销。
5. **本地打通再上线**：本地 `docker run -e FLAG='SLsec{test}' -e PORT=... -p 本地端口:容器端口` 验证，再导出 tar。

启动脚本写法示例：

```sh
#!/bin/sh
set -e
if [ -n "$FLAG" ]; then
  printf '%s' "$FLAG" > /flag
  chmod 444 /flag
fi
# 启动前可以清理环境变量，但别影响需要读取 FLAG 的应用初始化顺序
exec "$@"
```

注意：如果启动脚本先 `unset FLAG` 再启动程序，而程序依赖环境变量初始化，flag 会变空；反之，如果 flag 只写在环境变量里没落盘，也可能被 `/proc/self/environ` 或命令注入读到。按题目预期选择写入只读文件并清理环境。

## 用私有 Registry 拉镜像

服务器上有 HTTP 私有仓库 `172.16.173.140:30310`。本地 Docker 默认走 HTTPS，直接 `docker pull` 会报：

```text
http: server gave HTTP response to HTTPS client
```

在客户端配置 insecure registry：

```json
{
  "insecure-registries": [
    "172.16.173.140:30310"
  ]
}
```

- Windows Docker Desktop：写入 `%USERPROFILE%\.docker\daemon.json`，重启 Docker Desktop；
- Linux：写入 `/etc/docker/daemon.json` 后重启 `docker`。

然后拉取：

```bash
docker pull 172.16.173.140:30310/<命名空间>/<题目>:latest
docker tag 172.16.173.140:30310/<命名空间>/<题目>:latest <本地镜像名>:<版本>
```

拉下来发现问题时，正确做法是修改镜像内的启动脚本/配置后重新打包上传，不要直接改生产容器。

曾遇到的真实案例：某个 kernel 题的启动脚本没处理注入的 `FLAG` 环境变量，导致 `KERNEL.ELF` 里还是 placeholder。修法就是在启动脚本里正确处理 `FLAG` 后重新 `docker build`、`docker save` 交给平台。

## 动态端口与题面

Ret2Shell 平台会给题目容器动态分配宿主机端口（常见在 30000–32767 区间），题面写 `172.16.173.140:<端口>`。注意：

- 每次重新分配后端口都会变，不要把旧题面的端口当成固定服务；
- 上线后先 `docker ps` 或看平台面板确认当前映射端口，再写题面；
- 题目容器通常监听 `0.0.0.0:<内部端口>`，如果只监听 `127.0.0.1`，端口映射后外部仍然打不通。

历史项目中 AWDP 教学靶机曾使用 `30001–30030` 作为攻击靶机入口；如果要做批量靶机，建议在 compose 里统一管理端口段，部署前先 `ss -ltn` 检查冲突。

## 长连接题目：手动容器部署示例

以 Lean 4 kernel pwn 题 `lean2pwn` 为例，题目的限制是"同一时间只允许一个连接，其他人 FIFO 排队，单次最长 10 分钟"：

- 服务器目录：`~/lean2pwn`
- 容器名：`lean-challenge`
- 端口：`0.0.0.0:1337->1337/tcp`
- 资源限制：`--memory 2g --cpus 2 --pids-limit 256 --security-opt no-new-privileges`
- Flag 文件：宿主机 `~/lean2pwn/flag` 只读挂载到容器 `/home/ctf/flag`
- 重启策略：`--restart unless-stopped`
- 部署脚本：`~/lean2pwn/deploy.sh`

部署命令类似：

```bash
docker run -d --name lean-challenge --restart unless-stopped \
  -p 1337:1337 --memory 2g --cpus 2 --pids-limit 256 \
  --security-opt no-new-privileges \
  -v /home/slsec/lean2pwn/flag:/home/ctf/flag:ro \
  lean-challenge-slim:latest
```

**Docker NAT 的坑**：用 `-p` 发布端口时，容器内看到的客户端源 IP 经常被折叠成 Docker 网关地址。如果题目按源 IP 做限流/单连接限制，第二个玩家可能被误判成重复连接。解决办法：

- 拆分为按全局队列限制，不按 IP（如本题最终把 `ONE_TICKET_PER_IP=0`，全局仍只允许一个连接）；
- 或改 `network_mode: host`、使用真实来源 IP 代理（proxy protocol 等）。

测试连接数限制时至少开两个客户端：

```bash
# 终端 A 占住第一个连接
nc 172.16.173.140 1337
# 终端 B 再连，应看到排队提示而不是被直接断开/拒绝
nc 172.16.173.140 1337
```

## 上线前检查清单

- [ ] 镜像里没有硬编码 flag，`docker save` 的 tar 不含旧 flag 文件；
- [ ] 容器内服务监听 `0.0.0.0`，端口与 `PORT` 环境变量一致；
- [ ] 本地用预期解法打通，并验证错误输入不会把容器打崩；
- [ ] 资源限制（CPU/内存/PIDs）和重启策略已配置；
- [ ] 宿主机端口不冲突，平台分配/手动映射的端口已写入题面；
- [ ] 容器日志能在服务器上看到（`docker logs <name>`），出题人知道怎么重启/删除；
- [ ] 题目附件从容器抠出，不要直接把整个镜像给选手。

## 故障速查

| 现象 | 先查什么 | 处理 |
| --- | --- | --- |
| 本地 pull 失败，提示 HTTPS | Docker daemon 的 insecure-registries 是否配置 | 加 `172.16.173.140:30310` 并重启 Docker |
| 容器起来就退出 | `docker ps -a`、`docker logs <name>` | 看启动脚本、权限、FLAG/PORT 环境变量 |
| 端口映射了但连不上 | `docker ps` 的映射、容器内 `ss -ltnp` | 确认服务监听 `0.0.0.0` 而非 `127.0.0.1` |
| 平台能访问本机不行 | 题面写的是否为当前动态端口 | 重新确认平台分配端口 |
| 第二个连接被拒 | 是否按源 IP 限制、是否经过 Docker NAT | 改为全局队列或真实来源 IP 方案 |
| Flag 是 placeholder | 启动脚本是否读取并写入 FLAG | 修脚本，重新 build/save 上传 |
