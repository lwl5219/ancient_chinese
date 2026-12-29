'use strict';
// Touch regression for the 时间长河 river: a swipe that starts on a Chinese dynasty block,
// its label or the ruler must keep panning for the whole gesture, and the 中国朝代 and
// 世界历史 bands must stay locked to the same time scale at every position.
const assert = require('node:assert/strict');
const { setTimeout: delay } = require('node:timers/promises');

const SNAPSHOT = [
  '(() => {',
  '  const stage = document.querySelector(".stage").getBoundingClientRect();',
  '  const read = el => ({ id: el.dataset.span || el.dataset.id, left: parseFloat(el.style.left), width: parseFloat(el.style.width) });',
  '  const tang = document.querySelector(".china-band [data-span=tang]");',
  '  return {',
  '    china: [...document.querySelectorAll(".china-band .period")].map(read),',
  '    world: [...document.querySelectorAll(".world-band .period")].map(read),',
  '    tang: tang ? tang.getBoundingClientRect().left - stage.left : null,',
  '    cancels: window.__touchCancels || 0,',
  '    hash: location.hash,',
  '  };',
  '})()',
].join('\n');

async function touchPanChecks(send, evaluate, wait, click, label) {
  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  const touch = (type, x, y) => send('Input.dispatchTouchEvent', {
    type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }],
  });
  async function swipe(x, y, dx, dy, steps = 8) {
    await touch('touchStart', x, y);
    for (let i = 1; i <= steps; i++) {
      await touch('touchMove', x + dx * i / steps, y + dy * i / steps);
      await delay(16);
    }
    await touch('touchEnd', x + dx, y + dy);
    await delay(200);
  }
  const snapshot = () => evaluate(SNAPSHOT);
  // Both bands are placed by the same x(u). Compare each world period with the dynasty
  // whose start is nearest, using layout coordinates (style.left), independent of labels.
  // Offset of every rendered world period from every rendered dynasty block, keyed by id.
  function alignment(s) {
    const offsets = new Map();
    for (const w of s.world) for (const c of s.china) offsets.set(w.id + '|' + c.id, w.left - c.left);
    return offsets;
  }
  const flowPoint = frac => evaluate('(() => { const b = document.querySelector("div.flow").getBoundingClientRect(); return { x: b.left + b.width * ' + frac + ', y: b.top + b.height / 2 }; })()');

  await evaluate('location.hash = ""');
  await click('[data-preset="dynasties"]');
  await wait('document.querySelector(".stage:not([aria-busy])")');
  await evaluate('scrollTo(0, 0)');
  for (let i = 0; i < 2; i++) {
    await click('[data-zoom="1"]');
    await wait('document.querySelector(".stage:not([aria-busy])")');
    await delay(150);
  }
  await evaluate('window.__touchCancels = 0; for (const t of ["touchcancel", "pointercancel"]) document.addEventListener(t, () => window.__touchCancels++, true);');

  const starts = [
    ['dynasty label', '.china-band .period span'],
    ['dynasty block', '.china-band .period'],
    ['ruler', '.ruler span'],
  ];
  const base = alignment(await snapshot());
  assert.ok(base.size >= 3, label + ': world band missing');
  const positions = [];
  for (const [name, selector] of starts) {
    const point = await evaluate('(() => { for (const el of document.querySelectorAll(' + JSON.stringify(selector) + ')) { const b = el.getBoundingClientRect(); if (b.width > 12 && b.left > 4 && b.right < innerWidth - 4 && b.top > 0 && b.bottom < innerHeight) return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; } return null; })()');
    assert.ok(point, label + ': no visible ' + name);
    const before = await snapshot();
    const trace = [];
    await touch('touchStart', point.x, point.y);
    for (let i = 1; i <= 8; i++) {
      await touch('touchMove', point.x - 20 * i, point.y);
      await delay(16);
      trace.push((await snapshot()).tang);
    }
    await touch('touchEnd', point.x - 160, point.y);
    await delay(200);
    const after = await snapshot();
    const steps = trace.filter((x, i) => x !== null && Math.abs(x - (i ? trace[i - 1] : before.tang)) > 1).length;
    assert.equal(after.cancels, before.cancels, label + ': swipe starting on ' + name + ' was cancelled');
    assert.ok(steps >= 7, label + ': swipe starting on ' + name + ' stopped early: ' + JSON.stringify([before.tang, ...trace]));
    assert.ok(before.tang - after.tang > 120, label + ': swipe starting on ' + name + ' moved only ' + (before.tang - after.tang));
    assert.equal(after.hash, before.hash, label + ': swipe must not open a dynasty');
    positions.push(after);
    const flow = await flowPoint(0.2);
    await swipe(flow.x, flow.y, 160, 0);
  }
  for (const s of positions) {
    const now = alignment(s);
    let compared = 0;
    for (const [key, d] of now) {
      if (!base.has(key)) continue;
      compared++;
      assert.ok(Math.abs(d - base.get(key)) <= 1, label + ': world band drifted from dynasties at ' + key + ': ' + base.get(key) + ' -> ' + d);
    }
    assert.ok(compared >= 6, label + ': too few shared band elements to compare alignment: ' + compared);
  }

  // A tap on a dynasty block still opens its page.
  const block = await evaluate('(() => { for (const el of document.querySelectorAll(".china-band a.period")) { const b = el.getBoundingClientRect(); if (b.width > 30 && b.left > 0 && b.right < innerWidth && b.top > 0 && b.bottom < innerHeight) return { id: el.dataset.span, x: b.left + b.width / 2, y: b.top + b.height / 2 }; } return null; })()');
  assert.ok(block, label + ': no dynasty block to tap');
  await touch('touchStart', block.x, block.y);
  await touch('touchEnd', block.x, block.y);
  await wait('location.hash === "#dynasty/' + block.id + '" && document.querySelector(".dynasty")');
  await evaluate('location.hash = ""');
  await wait('document.querySelector(".stage")');

  // A vertical swipe that starts on the stage still scrolls the page.
  await click('[data-preset="dynasties"]');
  await wait('document.querySelector(".stage:not([aria-busy])")');
  await evaluate('scrollTo(0, 0)');
  if (await evaluate('document.documentElement.scrollHeight > innerHeight + 100')) {
    const flow = await evaluate('(() => { const b = document.querySelector("div.flow").getBoundingClientRect(); return { x: b.left + b.width / 2, y: Math.min(innerHeight - 40, b.top + b.height / 2) }; })()');
    await swipe(flow.x, flow.y, 0, -220, 10);
    await delay(600);
    assert.ok(await evaluate('scrollY > 20'), label + ': vertical swipe on the stage did not scroll the page');
  }
  await evaluate('scrollTo(0, 0)');
  await send('Emulation.setTouchEmulationEnabled', { enabled: false });
  console.log(label, 'touch pan checks passed');
}

module.exports = { touchPanChecks };
