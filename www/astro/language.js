// Classic script shared with the homepage. Run before module evaluation so the
// loader and even a failed module graph can show the selected language.
(() => {
  const url = new URL(location.href);
  let lang = url.searchParams.get('lang');
  const explicit = lang === 'en' || lang === 'zh';
  try {
    if (explicit) localStorage.setItem('lucca-lang', lang);
    else lang = localStorage.getItem('lucca-lang');
  } catch {
    // Private browsers can deny storage. The URL still works.
  }
  const english = lang === 'en';
  document.documentElement.lang = english ? 'en' : 'zh-CN';
  if (english && document.querySelector('#loader')) {
    const preload = document.createElement('link');
    preload.rel = 'modulepreload';
    preload.href = './english.js';
    document.head.append(preload);
  }

  function translate(root) {
    if (!english) return;
    for (const el of root.querySelectorAll('[data-en]')) {
      if (el.hasAttribute('aria-label')) el.setAttribute('aria-label', el.dataset.en);
      else if (el.tagName === 'META') el.content = el.dataset.en;
      else el.firstChild.textContent = el.dataset.en;
    }
  }

  const loader = document.querySelector('#loader');
  if (loader) {
    translate(loader);
    document.documentElement.classList.add('localized');
  }
  function localize() {
    translate(document);
    if (english) {
      for (const link of document.querySelectorAll('a[href="/"], a[href="/astro/index.html"], a[href="/history/index.html"]'))
        link.setAttribute('href', link.pathname + '?lang=en');
    }
    for (const button of document.querySelectorAll('[data-lang]')) {
      const active = (button.dataset.lang === 'en') === english;
      button.setAttribute('aria-pressed', active);
      button.onclick = () => {
        if (active) return;
        const next = new URL(location.href);
        next.searchParams.set('lang', button.dataset.lang);
        window.__astro?.saveScene(next);
        location.replace(next);
      };
    }
  }
  if (document.readyState === 'loading')
    document.addEventListener('readystatechange', localize, { once: true });
  else localize();
})();
