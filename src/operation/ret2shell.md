---
title: Ret2Shell 与 k3s 升级排障
icon: mdi:kubernetes
order: 3
category:
  - 运维
tag:
  - Kubernetes
  - Helm
  - PostgreSQL
---

Ret2Shell 平台由 `ret2boot` 安装到 k3s，用 Helm 管理 `ret2shell` release。升级时最需要记住的一句话是：**PVC 还在，不代表数据还在原来的子目录里**。

## 部署结构

| 组件 | 说明 |
| --- | --- |
| 命名空间 | `ret2shell-platform` |
| 平台主服务 | Pod `ret2shell-platform-0` |
| 数据库 | StatefulSet `ret2shell-postgresql-0` |
| 缓存 | `ret2shell-valkey-0` |
| 日志 | `ret2shell-victoria-logs-0` |
| 镜像仓库 | `ret2shell-registry` |
| 本地 PV 根目录 | `/srv/ret2shell/backend/storage/` |
| 本地 PV 示例 | `database-pv1`、`cache-pv1`、`logs-pv1`、`registry-pv1` |
| Helm chart 缓存 | `/var/cache/ret2shell/ret2boot/charts/ret2shell/` |

平台入口是 `http://172.16.173.140/`。

## 升级前：先备份、再看路径

升级前在服务器上执行：

```bash
# 当前 Pod、PVC、PV 状态
kubectl get pods -n ret2shell-platform
kubectl get pvc,pv | grep ret2shell

# 记录当前 Helm 版本与 manifest
helm history ret2shell -n ret2shell-platform
helm get manifest ret2shell -n ret2shell-platform > /tmp/ret2shell-manifest-$(date +%F-%H%M).yaml

# 逻辑备份数据库
kubectl exec -n ret2shell-platform ret2shell-postgresql-0 -- \
  sh -c 'pg_dumpall -U "$POSTGRES_USER"' > /tmp/ret2shell-dumpall-$(date +%F-%H%M).sql

# 打包整个数据库 PV（路径以实际 PV 为准）
sudo tar -czf /tmp/ret2shell-database-pv1-$(date +%F-%H%M).tar.gz \
  /srv/ret2shell/backend/storage/database-pv1
```

升级前还要确认 GitHub 认证：

```bash
gh auth status
# 如果未登录，先 gh auth login
ret2boot update
```

`ret2boot update` 需要通过 `gh auth token` 拉取 release 元数据；非交互 SSH 直接跑经常会卡在这里，不是数据或 k3s 的问题。

## 升级后：验收

```bash
kubectl get pods -n ret2shell-platform -o wide
helm history ret2shell -n ret2shell-platform | tail -5
kubectl logs -n ret2shell-platform ret2shell-platform-0 --tail=100 | tail -30
curl -I http://127.0.0.1/
```

确认平台能打开、历史用户与数据都在、Pod 不是反复重启。升级完成后把新版本写入运维记录，并保留本次备份至少到下一轮升级稳定后。

## 排障：升级后数据看起来"全没了"

先别清库、别重装、别执行 `ret2boot update` 第二次，按下面顺序查。

### 1. 先确认 PV 有没有丢

```bash
kubectl get pvc,pv | grep ret2shell
kubectl get sts ret2shell-postgresql -n ret2shell-platform -o yaml | grep -A5 -E "volumeMounts|PGDATA"
```

如果 PVC 仍然 Bound 在旧 PV 上，通常数据没丢，只是新版本换了挂载路径。

### 2. 看数据库 PV 下有几个数据目录

```bash
sudo find /srv/ret2shell/backend/storage/database-pv1 -maxdepth 3 \
  \( -name PG_VERSION -o -name base -o -name global \) -printf '%p\n'
```

真实踩过的坑是：旧版本的 PostgreSQL 数据在 `database-pv1/18/docker`，新版本把 PVC 挂到 `/var/lib/postgresql` 且 `PGDATA=/var/lib/postgresql/data`，于是 PostgreSQL 在同一个 PV 里用 `data/` 初始化了一个全新空库。旧数据仍在 `18/docker`。

### 3. 先备份现场，再恢复

```bash
# 逻辑导出当前新库（哪怕它是空的）
kubectl exec -n ret2shell-platform ret2shell-postgresql-0 -- \
  sh -c 'pg_dumpall -U "$POSTGRES_USER"' > /tmp/current-pg-dumpall.sql

# 再备份一次整个 PV
sudo tar -czf /tmp/database-pv1-before-fix.tar.gz \
  /srv/ret2shell/backend/storage/database-pv1
```

然后根据现场情况二选一：

- **回退 Helm**：确认旧 chart 版本（如 `ret2shell-3.10.11`）能兼容现有 PV 布局，执行 Helm 回滚；
- **迁移数据目录**：把旧集群目录（如 `18/docker`）的内容复制到新版本期望的 `data/`，再重启 StatefulSet。

无论哪一种，都先保留原始目录副本，不要把 `18/docker` 或 `data` 直接删掉。

### 4. 恢复后验证

```bash
kubectl get pods -n ret2shell-platform
kubectl logs -n ret2shell-platform ret2shell-platform-0 --tail=100
```

并用平台登录检查历史数据；旧的备份文件建议统一放在 `/home/slsec/ret2shell-recovery-<日期>/`，确认稳定后再按保留策略清理。

## 常见问题

- **`gh auth token` 报错**：没有 GitHub OAuth token，先在服务器上完成 `gh auth login`。
- **`ret2boot update` 显示成功但容器起不来**：看 `kubectl describe pod` 与 `logs`，检查是不是镜像拉取、端口占用或挂载路径问题。
- **想重置数据库**：不要用空库覆盖旧 PV；先确认已经不需要旧数据，再单独备份并记录操作。
