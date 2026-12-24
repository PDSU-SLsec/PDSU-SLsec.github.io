import { defineUserConfig } from "vuepress";

import theme from "./theme.js";

export default defineUserConfig({
  base: "/",

  locales: {
    "/": {
      lang: "zh-CN",
      title: "SLsec 实验室",
      description:
        "平顶山学院信息工程学院 SLsec 网络安全实验室 —— CTF 入门手册、实战 Writeup 与团队知识库",
    },
  },

  head: [
    ["link", { rel: "icon", type: "image/svg+xml", href: "/logo.svg" }],
    ["meta", { name: "theme-color", content: "#faf9f5" }],
    // 字体由 scripts/sync-fonts.mjs 从 npm 字体包复制到 public/fonts，构建时随站点一起打包
    ["link", { rel: "stylesheet", href: "/fonts/fonts.css" }],
  ],

  theme,

  // Enable it with pwa
  // shouldPrefetch: false,
});
