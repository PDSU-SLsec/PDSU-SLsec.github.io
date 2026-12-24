---
title: 远程访问与文件传输
icon: mdi:remote-desktop
order: 7
category:
  - 运维
tag:
  - SSH
  - RustDesk
  - WebDAV
  - rsync
---

日常访问服务器主要有三种方式：SSH 做管理，RustDesk 做图形远程，WebDAV/rsync 做文件传输。按场景选工具，不要拿一种方式硬套所有场景。

| 场景 | 推荐方式 | 说明 |
| --- | --- | --- |
| 改配置、部署、看日志 | SSH | 必须连校园网，密钥登录 |
| 手机/异地控制实验室电脑 | RustDesk 自建中继 | 两端都在校园网内可用 |
| 少量文件下载/上传 | WebDAV | `172.16.173.140:28080/mdav/` |
| 大文件/批量同步 | rsync over SSH | 比 WebDAV 大文件 PUT 稳，支持断点续传 |

## SSH：日常管理入口

本机 `~/.ssh/config`：

```text
Host slsec
    HostName 172.16.173.140
    User slsec
    IdentityFile ~/.ssh/btrfs_id_ed25519
```

检查权限并测试：

```bash
chmod 600 ~/.ssh/btrfs_id_ed25519
ssh -o BatchMode=yes slsec 'hostname && whoami'
```

如果报 `Permission denied (publickey)`：

1. 确认用的私钥被服务器 `authorized_keys` 接受（管理员处确认指纹）；
2. 用 `ssh -vvv slsec` 看实际尝试了哪个 identity 文件；
3. 确认私钥权限是 `600`，Windows 上还要检查文件 ACL；
4. 服务器在校园网内，手机热点/校外网络连不上是正常的。

如果 SSH 能通但访问网页/API 不懂，先检查本机代理是否劫持了 `172.16.173.140` 的路由（Clash/Mihomo TUN 模式常见），给该地址加直连规则或临时关闭代理测试。

## RustDesk 自建中继

服务器 `~/rustdesk` 跑两个容器 `hbbs`、`hbbr`（`network_mode: host`），给校园网内的电脑/手机做远程控制。

### 端口与参数

| 端口 | 协议 | 用途 |
| --- | --- | --- |
| 21115 | TCP | NAT 类型测试 |
| 21116 | TCP + UDP | 注册、心跳、打洞 |
| 21117 | TCP | 中继转发 |
| 21118 / 21119 | TCP | WebSocket（如需网页客户端再开） |

启动参数要点：

- `hbbs -r 172.16.173.140:21117 -k _`：指定中继地址，`-k _` 强制客户端携带公钥；
- `hbbr -k _`：同样开启密钥校验；
- 使用 host 网络，避免 UDP 打洞在 bridge 下被误判；
- 服务器防火墙若开启，需要放行上述 TCP 端口与 `21116/udp`。

### 部署与验证

```bash
mkdir -p ~/rustdesk/data
cd ~/rustdesk
docker compose up -d
docker logs --tail 50 hbbs
docker logs --tail 50 hbbr
ss -lntup | grep -E '2111[5-9]'
```

客户端配置：

- ID/中继服务器：`172.16.173.140`
- Key：`~/rustdesk/data/id_ed25519.pub` 的内容
- 中继服务器可留空，自动从 ID 服务器获取；或显式填 `172.16.173.140`
- 被控端设置固定密码并安装为系统服务；关闭自动睡眠；BIOS 可设断电恢复开机

验证成功时日志里会有 `update_pk` 与 `Relayrequest`/`Both are raw`。如果两端在不同校园网段（如 `10.41.x.x` 和 `10.42.x.x`）无法 P2P，走中继是正常的。

**运维注意**：

- 备份 `~/rustdesk/data/id_ed25519` 私钥，丢了所有客户端都要重配 Key；
- 中继对校园网开放，知道 Key 的人都能用；后续可按校园网段加 nftables 白名单；
- 客户端配置文件里的自定义服务器、Key、固定密码三项缺一不可；
- 若要用直连，`local-ip-addr` 不要留着 Clash 的 `198.18.0.1`，应改成真实内网地址。

## WebDAV 与 rsync 文件传输

WebDAV 地址：`http://172.16.173.140:28080/mdav/`，服务器上对应 `/mnt/data/.media`。适合视频、镜像、压缩包等文件的存放与下载，但大文件 PUT 容易遇到 409/超时，批量传输用 rsync 更稳。

### rsync 同步步骤

在 WSL 或 Linux 里先确保 SSH 密钥可用：

```bash
rsync -av --partial --inplace --human-readable --info=progress2,stats \
  --timeout=600 --size-only \
  /本地/源目录/ slsec@172.16.173.140:/mnt/data/.media/
```

常用选项说明：

- `--partial --inplace`：中断后可续传，避免每次从头传；
- `--size-only`：跳过已存在且大小一致的文件（快，但只适合确认大小能代表内容的场景）；
- `--dry-run -n`：先看会传哪些文件；
- 重要文件加 `--checksum` 或事后比对哈希/大小。

操作前检查：

```bash
df -h /mnt/data
ssh slsec 'test -d /mnt/data/.media && echo ok'
```

常见问题：

- **Permission denied (publickey)**：WSL/本机没有放对私钥，先让 `ssh slsec true` 通过再跑长传输；
- **WebDAV PUT 409**：大文件或目录权限/配额问题，改用 rsync；
- **磁盘满**：先 `du -sh /mnt/data/.media/* | sort -h` 定位，再决定清理；
- **传了一半断开**：同一 rsync 命令重跑即可续传，完成后用文件大小/数量核对。
