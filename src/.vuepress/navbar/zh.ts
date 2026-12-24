import { navbar } from "vuepress-theme-hope";

export const zhNavbar = navbar([
  "/",
  { text: "新生焚决", icon: "mdi:school", link: "/freshman/" },
  {
    text: "实验室",
    icon: "solar:hourglass-broken",
    children: [
      {
        text: "关于 SLsec 实验室",
        icon: "solar:hourglass-broken",
        link: "/ctf/about-lab.html",
      },
      {
        text: "招新宣传",
        icon: "mdi:account-plus-outline",
        link: "/ctf/招新宣传.html",
      },
      {
        text: "在第一步之前......",
        icon: "game-icons:walking-boot",
        link: "/ctf/before-begin.html",
      },
      {
        text: "第一步......",
        icon: "game-icons:walking-boot",
        link: "/ctf/first-step.html",
      },
    ],
  },
  {
    text: "CTF",
    icon: "flag",
    children: [
      { text: "CTF 分区首页", icon: "flag", link: "/ctf/" },
      {
        text: "入门手册",
        icon: "mdi:book-open-page-variant",
        link: "/ctf/00-preface/",
      },
      {
        text: "Writeup 实战",
        icon: "mdi:file-document-edit",
        link: "/ctf/writeup/",
      },
      {
        text: "Wiki 速查",
        icon: "mdi:earth",
        link: "/wiki/ctf/",
      },
    ],
  },
  "/salon/",
  "/articles/",
  "/operation/",
  "/slides/",
  { text: "友链", icon: "link", link: "/friends/" },
  {
    text: "GitHub",
    icon: "mdi:github",
    link: "https://github.com/PDSU-SLsec",
  },
]);
