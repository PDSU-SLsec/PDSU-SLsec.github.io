# SLsec 实验室知识库

平顶山学院信息工程学院 **SLsec 网络安全实验室** 的官方站点源码，基于 [VuePress 2](https://v2.vuepress.vuejs.org/zh/) 与 [VuePress Theme Hope](https://theme-hope.vuejs.org/zh/) 构建。

- 线上站点：<https://slsec.top/>
- 站点源码：<https://github.com/PDSU-SLsec/PDSU-SLsec.github.io>
- 部署方式：推送到 `main` 分支后，GitHub Actions（`.github/workflows/deploy-docs.yml`）会自动构建并发布到 `gh-pages` 分支，无需手动操作。

本文档面向实验室组织成员，说明如何为实验室博客添加或修改内容。

---

## 一、本地运行

环境要求：**Node.js 22+**、**pnpm 10+**（没有 pnpm 可先执行 `npm i -g pnpm` 或 `corepack enable`）。

```bash
# 安装依赖（首次）
pnpm install

# 启动本地预览（默认 http://localhost:8080）
pnpm run docs:dev

# 构建静态站点（输出到 src/.vuepress/dist）
pnpm run docs:build
```

> 不需要提交 `node_modules/`、`src/.vuepress/dist/`、`.cache/`、`.temp/`，这些已写入 `.gitignore`。
>
> 字体（Poppins / Lora / Noto Sans SC / Noto Serif SC）来自 `@fontsource` npm 包，由 `scripts/sync-fonts.mjs` 在 `docs:dev` / `docs:build` 前自动同步到 `src/.vuepress/public/fonts/`（已写入 `.gitignore`），运行时不依赖字体 CDN；执行 `pnpm install` 后即可离线构建。

---

## 二、内容放在哪里

所有内容都是 `src/` 下的 Markdown 文件：

| 目录 | 内容 |
| --- | --- |
| `src/freshman/` | 新生焚决：面向新生的入口地图，以及《一周速通 C 语言》系列 |
| `src/ctf/` | CTF 分区：`about-lab.md`（实验室介绍）、`招新宣传.md`、`before-begin.md`、`first-step.md`、入门手册 `00-preface/` ~ `07-ai-security/`、`appendix/`、`writeup/`（Writeup 实战与出题笔记） |
| `src/salon/` | 沙龙分区：每期技术沙龙的分享材料与复盘记录 |
| `src/articles/` | 纸上得来：过程性记录、开发随记、经验文章 |
| `src/operation/` | 运维：实验室服务器 `172.16.173.140` 的部署、排障与运维记录 |
| `src/wiki/ctf/` | CTF 速查卡片（Web / Reverse / Pwn / Crypto / Misc 等） |
| `src/slides/` | 幻灯片说明页；真正的静态 HTML 幻灯片放在 `src/.vuepress/public/slides/` |
| `src/friends/README.md` | 友链 · 实验室成员页（成员博客导航） |
| `src/contribute/README.md` | 参与贡献：贡献方式、内容规范与企业合作说明 |
| `src/README.md` | 站点首页（Hero、各章节入口、跑马灯与页尾 CTA） |

站点配置、导航与视觉：

| 文件 | 用途 |
| --- | --- |
| `src/.vuepress/config.ts` | 站点标题、描述、favicon、字体等 |
| `src/.vuepress/theme.ts` | 主题选项、页脚、RSS/Feed、组件、图标 |
| `src/.vuepress/navbar/zh.ts` | 顶部导航栏 |
| `src/.vuepress/sidebar/zh.ts` | 侧边栏分组 |
| `src/.vuepress/styles/` | 配色、字体与全部视觉样式（`palette.scss` / `config.scss` / `index.scss`） |
| `src/.vuepress/public/` | 静态资源：logo、徽记、背景、插画、`friends/` 头像、幻灯片、Flag 提交页等 |

---

## 三、新增一篇文章

1. 进入对应目录（例如 `src/ctf/writeup/` 或 `src/salon/`）。
2. 新建一个 `.md` 文件，文件名就是页面标题（如 `第十四届御网杯部分wp.md`），也可以起英文文件名再在 frontmatter 中写 `title`。
3. 在文件顶部写 frontmatter：

```md
---
title: 文章标题
order: 10
icon: mdi:file-document-edit
category:
  - CTF
  - Writeup
tag:
  - 御网杯
  - Writeup
---

正文从这里开始……
```

常用 frontmatter 字段：

| 字段 | 说明 |
| --- | --- |
| `title` | 页面标题（不写则使用文件名） |
| `icon` | [Iconify](https://icon-sets.iconify.design/) 图标名，如 `mdi:flag`、`solar:hourglass-broken` |
| `order` | 侧边栏 / 目录中的排序，数字越小越靠前 |
| `category` / `tag` | 页面分类与标签（展示在文章信息栏） |
| `index: false` | 该页作为分区首页时使用（参见各分区 `README.md`） |
| `sidebar: false` | 当前页不显示侧边栏（友链页使用） |

写作提示：

- 正文直接使用 Markdown：标题、列表、表格、代码块（注明语言）、链接、图片均可。
- 提示容器：`::: tip`、`::: note`、`::: info`、`::: important`、`::: warning`、`::: danger`、`::: details 标题`，以 `:::` 结束。
- 数学公式：行内 `$...$`，块级 `$$...$$`（已启用 MathJax）。
- 支持 `<Tabs>`、代码组、上下标、标记、任务列表等 Theme Hope 扩展语法，可参考现有 `src/ctf/` 文章。
- 站内链接直接写相对路径，如 `[CTF 黑话册](./01-basics/jargon.md)`；链接到其他分区可以用 `/ctf/`、`/salon/` 这样的绝对路径。
- 分区首页中的 `<Catalog />` 会自动列出下级目录的子页面；只要新文章放在对应目录下即可自动出现在列表和侧边栏中。

### 图片怎么放

推荐把图片放在**与文章同名的目录**中，正文用相对路径引用（现有文章都采用这种方式）：

```text
src/ctf/writeup/
├── 我的新Writeup.md
└── 我的新Writeup/
    ├── image-01.png
    └── image-02.png
```

```md
![步骤一](我的新Writeup/image-01.png)
```

也可以把图片放在 `src/.vuepress/public/` 下，用 `/xxx.png` 绝对路径引用。提交前建议压缩图片、删除无用的大文件。

---

## 四、新增一期沙龙

在 `src/salon/` 下新建 Markdown 文件，例如 `src/salon/02-something.md`：

```md
---
title: 第 02 期 · 分享主题
order: 2
icon: mdi:presentation
category:
  - 沙龙
tag:
  - 分享
---

本期沙龙简介……

## 演示与预览

<div class="sl-salon-actions sl-salon-actions-start">
  <a class="sl-btn is-primary" href="/slides/xxx/index.html" target="_blank" rel="noopener noreferrer">全屏演示 ↗</a>
</div>

<div class="sl-deck-embed">
  <iframe src="/slides/xxx/index.html" title="分享幻灯片" allow="fullscreen"></iframe>
</div>
```

- 沙龙首页 `src/salon/README.md` 使用 `<Catalog />`，新增文件会自动出现在「沙龙列表」和侧边栏中。
- 如果分享的是静态 HTML 幻灯片，把整套文件放到 `src/.vuepress/public/slides/你的主题/`，并参考 `src/slides/steglab.md` 或 `src/salon/cross-modal-steganography.md` 的写法嵌入预览。
- 修改 `src/salon/README.md` 中「本期分享」等等内容时，直接编辑对应说明即可。

---

## 五、维护成员页（友链）

成员页是 `src/friends/README.md`，按年级分组，当前为 24 级、25 级。新增成员时：

1. 把头像下载到 `src/.vuepress/public/friends/`（建议 webp/png，小尺寸，做成本地托管，避免外链失效）。
2. 在 `src/friends/README.md` 对应年级的 `<div class="vp-card-container">` 中追加一个 `VPCard` 代码块：

````md
```component VPCard
title: 成员昵称
desc: 一句话简介
logo: /friends/头像文件名.webp
link: https://example.com/
background: rgba(253, 230, 138, 0.15)
```
````

3. 如果是新的年级，直接增加一个 `## XX 级` 二级标题和新的 `<div class="vp-card-container">` 即可。

---

## 六、修改导航、侧边栏与首页

- **顶部导航**：编辑 `src/.vuepress/navbar/zh.ts`，按现有格式增删导航项或下拉菜单。
- **侧边栏**：编辑 `src/.vuepress/sidebar/zh.ts`，按分区配置分组；`children: "structure"` 会自动递归生成目录。
- **首页**：编辑 `src/README.md` 的 frontmatter（`heroText`、`tagline`、`actions`、`highlights` 等）以及文末的跑马灯 / CTA。
- **站点信息**：站点标题、简介、favicon、社交信息在 `src/.vuepress/config.ts`；作者、页脚、RSS/Atom/JSON Feed 在 `src/.vuepress/theme.ts`。
- **视觉样式**：浅色/深色配色、字体和组件样式集中在 `src/.vuepress/styles/`。改样式后请同时检查浅色与深色模式、桌面与移动端显示效果。

> 站点图标使用本地托管的 `iconify-icon` 运行时，图标图形数据由 `api.iconify.design` 在线获取；如果图标不显示，请先检查网络是否能访问该域名。

---

## 七、贡献流程

1. 先 `git pull` 同步最新代码；
2. 从 `main` 新建分支（例如 `git checkout -b content/your-topic`），完成修改；
3. 本地运行 `pnpm run docs:dev` 检查效果，并执行 `pnpm run docs:build` 确认构建通过；
4. 提交并推送分支：

```bash
git add .
git commit -m "docs: 添加 xxx"
git push origin content/your-topic
```

5. 在 GitHub 上向 `main` 发起 Pull Request，等待审阅合并。合并（或直接推送到 `main`）后，Actions 会自动部署上线，通常一两分钟即可在 <https://slsec.top/> 看到更新。

注意事项：

- **不要手动向 `gh-pages` 分支提交**，它是构建产物，每次部署都会被覆盖。
- 新增或修改内容时请保持中文表达清晰，引用他人资料注明出处；不要包含违法、侵权、泄露隐私或未授权的攻击性内容。
- 提交前检查 Markdown 链接与图片路径是否正确，避免出现 404。
- 遇到构建失败，优先查看 Actions 日志或本地 `pnpm run docs:build` 报错信息；常见原因是 Node 版本过低、frontmatter 语法错误或图片路径不存在。

---

如果对内容结构有新的想法（比如新增分区、调整首页、改版样式），欢迎在 Issue 里讨论，或者直接来实验室找负责人聊聊。
