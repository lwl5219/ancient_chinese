import { english, tr } from './i18n.js';
import { reset } from './view.js';
import { bodies } from './data.js';
const $ = (q) => document.querySelector(q);
const aside = $('aside'),
  extra = $('#extra'),
  controls = $('#controls'),
  modes = $('#modes'),
  layout = $('#layout');
const icons = {
  solar:
    '<circle cx="12" cy="12" r="5"/><ellipse cx="12" cy="12" rx="11" ry="4" transform="rotate(-35 12 12)"/>',
  stars:
    '<path d="M10 3Q11 12 19 13Q11 14 10 22Q9 14 1 13Q9 12 10 3ZM19 2V8M16 5H22M19 17V21M17 19H21"/>',
  famous:
    '<path d="M4 16L9 5L15 13L21 7M15 13L18 20"/><circle cx="4" cy="16" r="2"/><circle cx="9" cy="5" r="2"/><circle cx="15" cy="13" r="2"/><circle cx="21" cy="7" r="1.5"/><circle cx="18" cy="20" r="1.5"/>',
  galaxy:
    '<path d="M3 17C-2 5 20 0 19 10C18 17 5 18 8 12C10 7 24 7 21 15Q18 23 7 21"/><circle cx="12" cy="12" r="1"/>',
  moon: '<path d="M19 16A10 10 0 0 1 8 3A10 10 0 1 0 19 16ZM17 3V11M13 7H21"/>',
  quiz: '<path d="M6 3H18V8A6 6 0 0 1 6 8ZM6 5H2Q2 12 7 12M18 5H22Q22 12 17 12M12 14V20M7 21H17"/>',
  list: '<path d="M8 5H22M8 12H22M8 19H22M2 5H3M2 12H3M2 19H3"/>',
  reset: '<path d="M3 4V10H9M3 10A9 9 0 1 1 5 18"/>',
  size: '<circle cx="7" cy="12" r="5"/><circle cx="18" cy="14" r="3"/>',
  ruler: '<path d="M2 6H22V18H2ZM7 6V12M12 6V10M17 6V12"/>',
  play: '<path fill="currentColor" d="M6 4L19 12L6 20Z"/>',
  pause: '<path stroke-width="4" d="M8 5V19M16 5V19"/>',
};
const icon = (id) =>
  `<svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true">${icons[id]}</svg>`;
function button(parent, title, click, active = false, id = '') {
  const el = document.createElement('button');
  el.innerHTML = title;
  el.onclick = click;
  el.classList.toggle('active', active);
  if (id) el.dataset.testid = id;
  parent.append(el);
  return el;
}
export function backTo(name, action, id = 'back') {
  const trail = $('#trail');
  trail.replaceChildren();
  button(trail, tr('← 返回') + name, action, false, id);
}
function row(parent, cls = 'row') {
  const el = document.createElement('div');
  el.className = cls;
  parent.append(el);
  return el;
}
function slider(parent, id, title, min, max, value, change, step = 1) {
  const el = document.createElement('label');
  el.innerHTML =
    title +
    `<input data-testid="${id}" aria-label="${title}" type="range" min="${min}" max="${max}" step="${step}" value="${value}">`;
  parent.append(el);
  el.lastChild.oninput = (e) => change(+e.target.value);
  return el.lastChild;
}
const fmt = (n) => n.toLocaleString('en-US', { maximumSignificantDigits: 8 });
function stamp(text) {
  $('#stamp').innerHTML = '<i></i>' + text;
}
function resetButton() {
  button(modes, icon('reset') + tr('重置视角'), reset, false, 'reset').className = 'reset';
}
function player(parent, state, yes = tr('暂停'), no = tr('播放')) {
  const b = button(
    parent,
    '',
    () => {
      state.play = !state.play;
      paint();
    },
    false,
    'play',
  );
  function paint() {
    b.innerHTML = state.play ? icon('pause') + yes : icon('play') + no;
  }
  b.className = 'primary';
  paint();
  return paint;
}
function dataCard(parent, heading, pairs, notes) {
  parent.innerHTML =
    '<h2>' +
    heading +
    '</h2><dl>' +
    pairs.map(([k, v]) => '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>').join('') +
    '</dl>' +
    notes.map((t) => '<p>' + t + '</p>').join('');
}
function dimensions(b, prefix = tr('平均')) {
  const label = (name) => english && prefix ? prefix + ' ' + name.toLowerCase() : prefix + name;
  return [
    [label(tr('半径')), fmt(b.radius) + ' km'],
    [label(tr('直径')), fmt(b.diameter) + ' km'],
    [tr('大小比'), b.ratio || tr('地球的 {n} 倍').replace('{n}', +(b.radius / bodies[3].radius).toPrecision(3))],
  ];
}
export {
  $,
  aside,
  extra,
  controls,
  modes,
  layout,
  icon,
  button,
  row,
  slider,
  fmt,
  stamp,
  resetButton,
  player,
  dataCard,
  dimensions,
};
