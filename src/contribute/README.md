---
title: 参与贡献
icon: mdi:heart
category:
  - 贡献
---

SLsec 实验室站点和知识库能一直更新，靠的是实验室每一届成员的积累。无论是一篇 Writeup、一条勘误，还是一份沙龙讲稿，都*欢迎贡献出来*。

## 你可以贡献什么

- **知识内容**：CTF 入门手册、Writeup、Wiki 速查、沙龙分享、新生焚决、技术文章。
- **勘误与优化**：修正错别字、失效链接、排版问题，压缩过大的图片。
- **工具与平台**：参与维护本站、靶场、ret2shell、Writeup 提交平台等实验室开源项目。
- **任何形式的改进**：哪怕只是提一个 Issue 说说哪里看不懂，同样有价值。

## 实验室成员如何提交

本站源码托管在 GitHub 仓库：[PDSU-SLsec/PDSU-SLsec.github.io](https://github.com/PDSU-SLsec/PDSU-SLsec.github.io)。

1. 先阅读仓库根目录的 [README.md](https://github.com/PDSU-SLsec/PDSU-SLsec.github.io/blob/main/README.md)，里面有本地运行方式、目录结构、frontmatter 字段、图片规范和完整贡献流程。
2. 从 `main` 新建分支，完成修改后在本地运行 `pnpm run docs:dev` 预览效果，并执行 `pnpm run docs:build` 确认构建通过。
3. 向 `main` 发起 Pull Request（或联系管理员审阅合并）。合并后 GitHub Actions 会自动构建并部署到 [slsec.top](https://slsec.top/)。

几点约定：

- **不要手动向 `gh-pages` 分支提交**，它是构建产物，每次部署都会被覆盖。
- 文章放在对应分区目录下，并补齐 `title`、`icon`、`order`、`category`、`tag` 等 frontmatter。
- 图片建议放在与文章同名的目录中，用相对路径引用；大图片先压缩再提交。
- 引用他人文章、代码或题解时请注明出处；不要提交违法、侵权、泄露隐私或未经授权的攻击性内容。

## 企业合作与赞助

如果你是**企业或组织**，希望向 SLsec 实验室提供贡献或赞助（包括资金、设备、平台、赛事支持等），请通过**平顶山学院信息工程学院**联系实验室指导老师，由学院和指导老师统一沟通对接。

实验室不通过个人渠道接受商业赞助、捐赠或合作，也请勿轻信任何以个人名义发起的收款或合作邀约。
