// A separate entry keeps even a failed dependency graph recoverable under CSP.
import('./app.js').catch((error) => {
  console.error(error);
  document.querySelector('#loader').hidden = true;
  const fallback = document.querySelector('#fallback');
  fallback.textContent = document.documentElement.lang === 'en'
    ? 'The museum couldn’t load. Check your connection and refresh the page.'
    : '天文馆加载失败，请检查网络后刷新页面。';
  fallback.hidden = false;
  fallback.parentElement.classList.add('unavailable');
});
