---
title: HOC 部署与交付
icon: mdi:currency-btc
order: 5
category:
  - 运维
tag:
  - Rust
  - PostgreSQL
  - Redis
  - Docker
---

HOC（HACKER OF THE CRYPTO）是虚拟币交易所形态的隔离靶场，部署在 `http://172.16.173.140:3000`，服务器目录 `/home/slsec/hoc-exchange`。项目结构是前端 Nginx + Rust 后端 + PostgreSQL + Redis 四个容器，交付时要保证干净数据、无演示账号、内部服务不对校园网暴露。

## 容器与网络

| 容器 | 作用 | 监听 |
| --- | --- | --- |
| `hoc-frontend-1` | 前端静态文件 + Nginx 入口 | 宿主机 `0.0.0.0:3000->80/tcp` |
| `hoc-backend-1` | Axum + Tokio 后端 API | 仅 `127.0.0.1:${HOC_API_PORT}`，默认 8080 |
| `hoc-db-1` | PostgreSQL | 仅 `127.0.0.1:${HOC_DB_PORT}`，默认 5432 |
| `hoc-redis-1` | Redis | 仅 `127.0.0.1:${HOC_REDIS_PORT}`，默认 6379 |

`.env` 中端口变量：

```dotenv
HOC_API_PORT=8080
HOC_WEB_PORT=3000
HOC_DB_PORT=5432
HOC_REDIS_PORT=6379
```

数据库、Redis、后端只绑定回环地址，对外只通过前端 Nginx 的 3000 端口访问。健康检查返回：

```bash
curl -s http://172.16.173.140:3000/api/health
# {"status":"ok","db":true,"redis":true}
```

部署前先确认 3000 端口空闲，历史上这个端口曾被其他论坛服务用过：

```bash
ssh slsec 'ss -ltn | grep ":3000 " || echo free'
```

## 从本地发布到服务器

推荐把源码和镜像分开传：

```bash
# 本地打包源码（排除构建产物、依赖、环境变量和临时文件）
tar -czf hoc-src.tar.gz \
  --exclude=backend/target --exclude=frontend/node_modules --exclude=frontend/dist \
  --exclude=.git --exclude=*.log --exclude=.env --exclude=./hoc-*

scp hoc-src.tar.gz slsec@172.16.173.140:/home/slsec/
ssh slsec 'mkdir -p ~/hoc-exchange && tar -xzf ~/hoc-src.tar.gz -C ~/hoc-exchange'
```

如果服务器拉依赖/镜像不稳定，本地构建并传镜像：

```bash
docker compose build
docker save -o hoc-backend.tar hoc-backend:latest
docker save -o hoc-frontend.tar hoc-frontend:latest
scp hoc-backend.tar hoc-frontend.tar slsec@172.16.173.140:/home/slsec/
ssh slsec 'docker load -i ~/hoc-backend.tar && docker load -i ~/hoc-frontend.tar'
ssh slsec 'cd ~/hoc-exchange && docker compose up -d'
```

更新时注意：

1. 改了前端要重新 `npm run build` 并重建 `hoc-frontend` 镜像，只替换文件不重建容器不会生效；
2. 两个镜像要分别 `docker load` 后在 compose 中 `up -d --force-recreate` 对应服务；
3. 启动后检查四个容器状态与健康接口：
   ```bash
   ssh slsec 'cd ~/hoc-exchange && docker compose ps'
   curl -s http://172.16.173.140:3000/api/health
   ```

## 交付前清理与重置

面向参赛者/靶场使用时，交付版本必须移除所有演示痕迹：

1. 删除预置演示账号、演示社区代币、前端演示凭证；
2. 确认源码和构建产物里没有 `alice@hoc`、`bob@hoc`、`HOC-demo`、`HOC-admin`、`演示账户`、`实验身份` 等字符串；
3. 登录页只能有注册/登录，运营账号密码随机生成并只交给管理员，不写进文档或前端；
4. 系统做市账户标记为 `system` 且不可登录；
5. 清空旧数据卷并重建干净的赛季种子：
   ```bash
   cd ~/hoc-exchange
   docker compose down -v
   docker compose up -d --no-build
   ```
6. 验收数据量：
   ```bash
   docker compose ps
   docker exec hoc-db-1 psql -U hoc -d hoc -tAc \
     'select (select count(*) from users), (select count(*) from markets), (select count(*) from trades), (select count(*) from orders);'
   ```
   干净种子应只有 1 个运营账号 + 3 个 system 做市账号、4 个市场、192 笔历史成交等预期值。

`docker compose down -v` 会删除 PostgreSQL/Redis 数据卷，执行前确认这是要清空的数据，生产使用期间禁止随手执行。

## 性能验证

后端按市场/用户/池子/仓位分片锁，数据库 `synchronous_commit=off`，Nginx 多 worker。在 32 核服务器上验证过：

- 48 个并发交易者：约 1,700 ops/s，约 12 核等效；
- 32 个逻辑核负载均超过 20%；
- p95 延迟约 40 ms；
- 账本对账通过，冒烟测试 61/61 通过。

压测后检查：

```bash
curl -s http://172.16.173.140:3000/api/health
docker logs --tail 100 hoc-backend-1
```

压测只针对测试环境，避免在正式对抗进行中压生产。

## 常见故障

- **3000 打不开**：`docker compose ps` 看 `hoc-frontend-1` 是否在跑；再 `ss -ltnp | grep 3000` 看端口是否被别的服务占用。
- **健康检查 db/redis 为 false**：看 `docker logs hoc-db-1`、`docker logs hoc-redis-1`，确认 `.env` 端口与密码没改坏；数据库/Redis 只绑定 127.0.0.1 是正常设计，不要改成 `0.0.0.0`。
- **更新后页面没变化**：前端容器仍在跑旧镜像；重新 build 并 recreate。
- **运营账号登不上**：确认用的是当前随机密码而不是旧演示密码；必要时重新生成运营密码并重建数据库（会清空数据，慎用）。
- **端口冲突**：先停掉占用 3000 的旧服务，再启动 HOC，不要同时起两个都在 3000 的容器。
