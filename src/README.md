---
home: true
catalog: false
icon: house
title: 首页
description: SLsec 实验室 —— 平顶山学院信息工程学院网络安全实验室，专注于 CTF 竞赛训练、漏洞研究与安全工具开发，提供 CTF 入门手册、Writeup 实战记录与团队知识库。
heroImage: /emblem.svg
heroImageDark: /emblem-dark.svg
bgImage: /assets/bg/parchment.svg
bgImageDark: /assets/bg/ink.svg
bgImageStyle:
  background-attachment: fixed
heroText: 把好奇心，磨成一把剑。
tagline: 'SLsec 是平顶山学院信息工程学院的网络安全实验室，专注于 <strong>CTF 竞赛训练、漏洞研究与安全工具开发</strong>。以赛促学，砺剑护盾，<em>攻防兼备</em>。'
actions:
  - text: 新生焚决
    icon: mdi:school
    link: ./freshman/
    type: primary

  - text: 翻开手册
    icon: book
    link: ./ctf/

  - text: 实验室介绍
    icon: solar:hourglass-broken
    link: ./ctf/about-lab.html

  - text: GitHub
    icon: mdi:github
    link: https://github.com/PDSU-SLsec

highlights:
  - header: '<span class="sl-eyebrow">Handbook · CTF 入门手册</span>不是教科书，是<em>走过的路</em>。'
    description: 由 SLsec 实验室编写的零基础入门手册。从学习方法到六大方向，一步一步走进 CTF 的世界。
    image: /assets/image/illust-book.svg
    highlights:
      - title: 写在前面
        icon: mdi:information-outline
        details: 手册说明、学习方法与免责声明
        link: ./ctf/00-preface/

      - title: 通用基础
        icon: mdi:laptop
        details: 虚拟机、Linux、Python 与 CTF 黑话
        link: ./ctf/01-basics/

      - title: 六大方向
        icon: mdi:compass-outline
        details: Web / Reverse / Pwn / Crypto / Misc / AI 安全
        link: ./ctf/02-web/

      - title: 附录与工具
        icon: mdi:tools
        details: 工具清单、学习路线与速查
        link: ./ctf/appendix/

  - header: 不止于 Flag，更在于怎么走到。
    description: 不只贴一个 Flag。信息收集、攻击面判断、利用链搭建与踩坑复盘，都写在每一篇里。
    image: /assets/image/illust-writeup.svg
    features:
      - title: 全部 Writeup
        icon: mdi:file-document-edit
        details: 赛题解析、出题笔记与团队实战记录
        link: ./ctf/writeup/

      - title: SLsec 训练赛
        icon: mdi:flag-variant
        details: 实验室内部训练题解，从密码到杂项
        link: ./ctf/writeup/SLsec Week1 Writeup.html

      - title: 校赛与省赛
        icon: mdi:trophy-outline
        details: 蓝桥杯、御网杯等赛事的部分题解
        link: ./ctf/writeup/第九届御网杯部分wp.html

      - title: 出题笔记
        icon: mdi:flask-outline
        details: 从 BadUSB 到 CrackMe 的出题过程记录
        link: ./ctf/writeup/BadUSB出题过程.html

  - header: '<span class="sl-eyebrow">About · 关于实验室</span>一方实验室，<em>一群磨剑的人</em>。'
    description: SLsec 是平顶山学院信息工程学院的网络安全实验室，专注于 CTF 竞赛训练、漏洞研究与安全工具开发。以赛促学，砺剑护盾。
    image: /assets/image/illust-hourglass.svg
    highlights:
      - title: 关于 SLsec 实验室
        icon: solar:hourglass-broken
        details: 我们是谁、在做什么、据点在哪里
        link: ./ctf/about-lab.html

      - title: 招新宣传
        icon: mdi:account-plus-outline
        details: 赛道方向、学习路线与加入方式
        link: ./ctf/招新宣传.html

      - title: 在第一步之前......
        icon: game-icons:walking-boot
        details: 提问的智慧与自驱学习的方法论
        link: ./ctf/before-begin.html

      - title: 第一步......
        icon: game-icons:walking-boot
        details: 快速了解 CTF 各大方向与入门资料
        link: ./ctf/first-step.html

  - header: 踩过的坑，都留在这里。
    description: 速查卡片、交互式幻灯片与技术文章——把踩过的坑沉淀成可以反复翻阅的东西。
    image: /assets/image/illust-compass.svg
    features:
      - title: Wiki · CTF 速查
        icon: mdi:earth
        details: 六类题型的速查卡片，比赛时快速查 Payload
        link: ./wiki/ctf/

      - title: 幻灯片 · 跨模态隐写
        icon: mdi:presentation
        details: 图像 / 音频 / 文本隐写与取证交互式 Deck
        link: ./slides/steglab.html

      - title: 纸上得来
        icon: codicon:note
        details: AWDP 容器、ret2shell 部署、Writeup 平台开发记录
        link: ./articles/

      - title: GitHub 仓库
        icon: mdi:github
        details: 本站源码与实验室开源项目
        link: https://github.com/PDSU-SLsec

copyright: false
footer: 使用 <a href="https://theme-hope.vuejs.press/zh/" target="_blank">VuePress Theme Hope</a> 主题 | MIT 协议, 版权所有 © 2026-至今 SLsec 实验室
---

<div class="sl-ticker" aria-hidden="true">
  <div class="sl-ticker-track">
    <div class="sl-ticker-group">
      <span>CTF Training</span><i>✦</i>
      <span>CTF 竞赛训练</span><i>✦</i>
      <span>Vulnerability Research</span><i>✦</i>
      <span>漏洞研究</span><i>✦</i>
      <span>Security Tooling</span><i>✦</i>
      <span>安全工具开发</span><i>✦</i>
      <span>Learn by Competing</span><i>✦</i>
      <span>以赛促学</span><i>✦</i>
      <span>Sharpen the Blade</span><i>✦</i>
      <span>砺剑护盾 · 攻防兼备</span><i>✦</i>
    </div>
    <div class="sl-ticker-group">
      <span>CTF Training</span><i>✦</i>
      <span>CTF 竞赛训练</span><i>✦</i>
      <span>Vulnerability Research</span><i>✦</i>
      <span>漏洞研究</span><i>✦</i>
      <span>Security Tooling</span><i>✦</i>
      <span>安全工具开发</span><i>✦</i>
      <span>Learn by Competing</span><i>✦</i>
      <span>以赛促学</span><i>✦</i>
      <span>Sharpen the Blade</span><i>✦</i>
      <span>砺剑护盾 · 攻防兼备</span><i>✦</i>
    </div>
  </div>
</div>

<section class="sl-cta">
  <span class="sl-cta-kicker">Start here</span>
  <h2>准备好翻开这本手册了吗？</h2>
  <p>从「在第一步之前」开始，先学会<em>如何提问与自学</em>，再一步步走进 CTF 的世界。</p>
  <div class="sl-cta-actions">
    <a class="sl-cta-btn is-primary" href="./ctf/">翻开手册 <span aria-hidden="true">↗</span></a>
    <a class="sl-cta-btn" href="./ctf/about-lab.html">了解实验室</a>
  </div>
</section>
