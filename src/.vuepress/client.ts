import { defineClientConfig } from "vuepress/client";

/**
 * 首页标题 / 功能章节标题在 frontmatter 中只能写纯文本，
 * 这里在客户端把指定关键词包成 <em>，实现衬线斜体强调。
 */
const decoratePhrase = (el: Element | null, phrase: string) => {
  if (!(el instanceof HTMLElement) || el.querySelector("em")) return;

  const text = el.textContent ?? "";
  const index = text.indexOf(phrase);
  if (index === -1) return;

  el.textContent = "";
  if (index > 0) {
    el.appendChild(document.createTextNode(text.slice(0, index)));
  }
  const em = document.createElement("em");
  em.textContent = phrase;
  el.appendChild(em);
  if (index + phrase.length < text.length) {
    el.appendChild(document.createTextNode(text.slice(index + phrase.length)));
  }
};

const decorateHomeHeadings = () => {
  decoratePhrase(
    document.querySelector(".vp-project-home .vp-hero-title"),
    "一把剑",
  );

  document
    .querySelectorAll(".vp-project-home .vp-feature-header")
    .forEach((el) => {
      const text = el.textContent ?? "";
      if (text.includes("更在于怎么走到")) {
        decoratePhrase(el, "更在于怎么走到");
      } else if (text.includes("都留在这里")) {
        decoratePhrase(el, "都留在这里");
      }
    });
};

export default defineClientConfig({
  setup() {
    if (typeof window === "undefined") return;

    const start = () => {
      decorateHomeHeadings();
      const observer = new MutationObserver(() => decorateHomeHeadings());
      observer.observe(document.body, { childList: true, subtree: true });
    };

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", start, { once: true });
    } else {
      start();
    }
  },
});
