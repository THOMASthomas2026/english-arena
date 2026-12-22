// Shared safe mathematical typesetting for dynamically rendered learning content.
// Source text is inserted as escaped text by each renderer; this module only adds
// TeX delimiters to common mathematical notation and asks MathJax to typeset it.
window.EnglishArena = window.EnglishArena || {};

window.EnglishArena.math = (() => {
  let loaderPromise = null;

  function normalizePlainMath(text) {
    const value = String(text ?? "");
    if (!value || /\\\(|\\\[/.test(value)) return value;
    return value
      .replace(/\bsqrt\(([^()]+)\)/gi, "\\(\\sqrt{$1}\\)")
      .replace(/(?<![A-Za-z])\b(\d+)\s*\/\s*(\d+)\b(?![A-Za-z])/g, "\\(\\frac{$1}{$2}\\)")
      .replace(/\b(\d+)\^(\d+)\b/g, "\\($1^{$2}\\)")
      .replace(/\b([A-Za-z])\^(\d+)\b/g, "\\($1^{$2}\\)")
      .replace(/\b(\d+(?:\.\d+)?)\s*pi\b/gi, "\\($1\\pi\\)")
      .replace(/\b(cm|mm|m|km|kg|mL|L)([23])\b/g, "\\($1^{$2}\\)");
  }

  function loadMathJax() {
    if (window.MathJax?.typesetPromise) return Promise.resolve(window.MathJax);
    if (loaderPromise) return loaderPromise;

    window.MathJax = window.MathJax || {};
    window.MathJax.tex = {
      ...(window.MathJax.tex || {}),
      inlineMath: [["\\(", "\\)"]],
      displayMath: [["\\[", "\\]"]],
      processEscapes: false,
      packages: { "[+]": ["ams"] }
    };
    window.MathJax.options = {
      ...(window.MathJax.options || {}),
      skipHtmlTags: ["script", "noscript", "style", "textarea", "pre", "code"]
    };
    window.MathJax.startup = {
      ...(window.MathJax.startup || {}),
      typeset: false
    };

    loaderPromise = new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = "https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-mml-chtml.js";
      script.async = true;
      script.onload = () => resolve(window.MathJax);
      script.onerror = () => {
        script.src = "https://unpkg.com/mathjax@3/es5/tex-mml-chtml.js";
        script.onerror = () => resolve(null);
      };
      document.head.appendChild(script);
    });
    return loaderPromise;
  }

  function normalizeTextNodes(root) {
    if (!root || !document.createTreeWalker) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    let node;
    while ((node = walker.nextNode())) {
      if (node.parentElement?.closest("script, style, textarea, pre, code, mjx-container")) continue;
      if (/sqrt\(|\b\d+\s*\/\s*\d+\b|\b(?:[A-Za-z]|\d+)\^\d+\b|\b\d+(?:\.\d+)?\s*pi\b|\b(?:cm|mm|m|km|kg|mL|L)[23]\b/i.test(node.nodeValue)) nodes.push(node);
    }
    nodes.forEach((textNode) => {
      textNode.nodeValue = normalizePlainMath(textNode.nodeValue);
    });
  }

  function hasUnrenderedMath(root) {
    if (!root || !document.createTreeWalker) return false;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      if (node.parentElement?.closest("script, style, textarea, pre, code, mjx-container")) continue;
      if (/\\\(|\\\[|sqrt\(|\b(?:[A-Za-z]|\d+)\^\d+\b|\b\d+\s*\/\s*\d+\b|\b\d+(?:\.\d+)?\s*pi\b|\b(?:cm|mm|m|km|kg|mL|L)[23]\b/i.test(node.nodeValue)) return true;
    }
    return false;
  }

  async function typeset(root = document.body) {
    if (!root) return;
    if (root.querySelector?.("mjx-container") && !hasUnrenderedMath(root)) return;
    normalizeTextNodes(root);
    const mathJax = await loadMathJax();
    if (!mathJax?.typesetPromise) return;
    try {
      mathJax.typesetClear?.([root]);
      await mathJax.typesetPromise([root]);
    } catch (error) {
      console.warn("Math typesetting failed; source notation remains readable.", error);
    }
  }

  function observeDynamicContent() {
    const start = () => {
      if (!document.body || !window.MutationObserver) return;
      let scheduled = false;
      let typesetting = false;
      const mathPattern = /\\\(|\\\[|sqrt\(|\b(?:[A-Za-z]|\d+)\^\d+\b|\b\d+\s*\/\s*\d+\b|\b\d+(?:\.\d+)?\s*pi\b|\b(?:cm|mm|m|km|kg|mL|L)[23]\b/i;
      const observer = new MutationObserver((mutations) => {
        const roots = mutations
          .flatMap((mutation) => Array.from(mutation.addedNodes))
          .map((node) => node.nodeType === 1 ? node : node.parentElement)
          .filter((element) => element && !element.closest?.("mjx-container") && mathPattern.test(element.textContent || ""));
        if (typesetting || !roots.length) return;
        if (scheduled) return;
        scheduled = true;
        window.setTimeout(async () => {
          scheduled = false;
          typesetting = true;
          observer.disconnect();
          await typeset(roots[0]);
          observer.observe(document.body, { childList: true, subtree: true });
          typesetting = false;
        }, 80);
      });
      observer.observe(document.body, { childList: true, subtree: true });
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
    else start();
  }

  observeDynamicContent();

  return { typeset, normalizePlainMath };
})();
