import { tr } from './i18n.js';
import { onProgress, ready } from './textures.js';
import { available } from './view.js';

const loader = document.querySelector('#loader'),
  meter = loader.querySelector('[role=progressbar]'),
  mini = document.querySelector('#scene-loader'),
  fallback = document.querySelector('#fallback');
let first = true,
  percent = 0,
  timer,
  navigation;

function finish() {
  first = false;
  loader.classList.add('done');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) loader.hidden = true;
  else setTimeout(() => (loader.hidden = true), 620);
}
function waiting() {
  if (timer || !mini.hidden) return;
  timer = setTimeout(() => {
    // The distance ruler and quiz results temporarily hide the whole stage.
    if (document.querySelector('#layout').hidden) document.querySelector('#modes').after(mini);
    mini.hidden = false;
  }, 250);
}
function stopWaiting() {
  clearTimeout(timer);
  timer = null;
  mini.hidden = true;
  if (mini.parentElement !== fallback.parentElement) fallback.before(mini);
  percent = 0;
}
function errorMessage() {
  stopWaiting();
  document.querySelector('#layout').hidden = false;
  fallback.textContent = tr('有些资源未能加载，请检查网络后重试。');
  fallback.hidden = false;
}
function report(value, failed) {
  if (navigation && !first) return;
  percent = Math.max(percent, value);
  if (first) {
    loader.style.setProperty('--loaded', percent / 100);
    meter.setAttribute('aria-valuenow', percent);
    document.querySelector('#loader-pct').textContent = percent + '%';
    if (percent === 100) finish();
  } else if (percent < 100) {
    mini.querySelector('span').textContent = percent + '%';
    waiting();
  }
  if (percent === 100) {
    stopWaiting();
    if (failed) errorMessage();
    else fallback.hidden = true;
  }
}
if (available) onProgress(report);
else finish();

export const sceneReady = () => !navigation && (!available || ready());
const imports = {
  models: () => import('./models.js'),
  moons: () => import('./moons.js'),
  eclipses: () => import('./eclipses.js'),
  stars: () => import('./stellar.js'),
  famous: () => import('./famous.js'),
  gallery: () => import('./gallery.js'),
  explore: () => import('./explore.js'),
  spacecraft: () => import('./spacecraft.js'),
  quiz: () => import('./quiz.js'),
};
export const modules = {};
// Keep the existing scene interactive until the next builder is available.
// Only the latest navigation may replace it, even if imports finish out of order.
export function visit(keys, show) {
  const missing = keys.filter((key) => !modules[key]);
  if (missing.length) return load(missing, show);
  navigation = null;
  show();
  if (sceneReady()) stopWaiting();
}
async function load(missing, show) {
  const request = {};
  navigation = request;

  mini.querySelector('span').textContent = '';
  waiting();
  try {
    await Promise.all(
      missing.map(async (key) => {
        modules[key] = await imports[key]();
      }),
    );
  } catch (error) {
    if (navigation === request) {
      navigation = null;
      errorMessage();
    }
    console.error(error);
    return;
  }
  if (navigation === request) visit([], show);
}
