import { hopeTheme } from "vuepress-theme-hope";

import { zhNavbar } from "./navbar/index.js";
import { zhSidebar } from "./sidebar/index.js";

export default hopeTheme({
  hostname: "https://pdsu-slsec.github.io",

  author: {
    name: "SLsec 实验室",
    url: "https://github.com/PDSU-SLsec",
  },

  logo: "logo.svg",

  docsDir: "src",

  locales: {
    /**
     * Chinese locale config
     */
    "/": {
      // navbar
      navbar: zhNavbar,

      // sidebar
      sidebar: zhSidebar,

      footer: "SLsec 实验室 · 平顶山学院信息工程学院",

      displayFooter: true,

      // page meta
      metaLocales: {},
    },
  },

  // These features are enabled for demo, only preserve features you need here
  markdown: {
    align: true,
    attrs: true,
    codeTabs: true,
    component: true,
    demo: true,
    figure: true,
    gfm: true,
    imgLazyload: true,
    imgSize: true,
    include: true,
    mark: true,
    plantuml: true,
    spoiler: true,
    stylize: [
      {
        matcher: "Recommended",
        replacer: ({ tag }) => {
          if (tag === "em")
            return {
              tag: "Badge",
              attrs: { type: "tip" },
              content: "Recommended",
            };
        },
      },
    ],
    sub: true,
    sup: true,
    tabs: true,
    tasklist: true,
    vPre: true,

    // uncomment these if you need TeX support
    math: {
      // install katex before enabling it
      // type: "katex",
      // or install @mathjax/src before enabling it
      type: "mathjax",
    },

    // install chart.js before enabling it
    // chartjs: true,

    // install echarts before enabling it
    // echarts: true,

    // install flowchart.ts before enabling it
    // flowchart: true,

    // install mermaid before enabling it
    // mermaid: true,

    // playground: {
    //   presets: ["ts", "vue"],
    // },

    // install @vue/repl before enabling it
    // vuePlayground: true,

    // install sandpack-vue3 before enabling it
    // sandpack: true,

    // install @vuepress/plugin-revealjs and uncomment these if you need slides
    // revealjs: {
    //   plugins: ["highlight", "math", "search", "notes", "zoom"],
    // },
  },

  plugins: {
    blog: false,
    slimsearch: true,

    feed: {
      rss: true,
      atom: true,
      json: true,
      channel: {
        title: "SLsec 实验室",
        link: "https://pdsu-slsec.github.io",
        description:
          "平顶山学院信息工程学院 SLsec 网络安全实验室 —— CTF 入门手册、实战 Writeup 与团队知识库",
        copyright: "© 2026 SLsec 实验室",
      },
    },

    components: {
      components: ["Badge", "VPCard"],
    },

    icon: {
      prefix: "fa6-solid:",
      // 使用本地托管的 iconify-icon 运行时，避免依赖 jsDelivr CDN
      assets: "/assets/iconify-icon/iconify-icon.min.js",
    },
  },
});
