import { sidebar } from "vuepress-theme-hope";

export const zhSidebar = sidebar({
  "/": [
    {
      text: "新生焚决",
      icon: "mdi:school",
      prefix: "freshman/",
      link: "freshman/",
      children: "structure",
    },
    {
      text: "SLsec · 实验室与 CTF",
      icon: "solar:hourglass-broken",
      prefix: "ctf/",
      link: "ctf/",
      children: "structure",
    },
    {
      text: "纸上得来",
      icon: "codicon:note",
      prefix: "articles/",
      link: "articles/",
      children: "structure",
    },
    {
      text: "运维",
      icon: "laptop-code",
      prefix: "operation/",
      link: "operation/",
      children: "structure",
    },
    {
      text: "Wiki · CTF 速查",
      icon: "mdi:earth",
      prefix: "wiki/ctf/",
      link: "wiki/ctf/",
      children: "structure",
    },
    {
      text: "沙龙",
      icon: "mdi:account-voice",
      prefix: "salon/",
      link: "salon/",
      children: "structure",
    },
    {
      text: "幻灯片",
      icon: "chalkboard",
      prefix: "slides/",
      link: "slides/",
      children: "structure",
    },
    {
      text: "参与贡献",
      icon: "mdi:heart",
      prefix: "contribute/",
      link: "contribute/",
    },
  ],
});
