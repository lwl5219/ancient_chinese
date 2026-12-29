'use strict';
// node tests/e2e/browser.cjs /path/to/staged/site
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, spawn } = require('node:child_process');
const { once } = require('node:events');
const { touchPanChecks } = require('./history-touch.cjs');
const { setTimeout: delay } = require('node:timers/promises');

const site = path.resolve(process.argv[2] || 'site');
const chrome = [process.env.CHROME_BIN, process.env.CHROME_PATH, '/usr/bin/google-chrome',
  '/usr/bin/chromium', '/usr/bin/chromium-browser', '/opt/google/chrome/chrome'].find(p => p && fs.existsSync(p));
assert(chrome, 'Chrome not found. Set CHROME_BIN to the Chrome executable.');
assert(fs.existsSync(path.join(site, 'version.json')), 'Run scripts/stage_site.py first');
const errors = [], servers = [], requests = [];
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
  '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.ogg': 'audio/ogg' };

const historyKey = 'history/index.html';
const historyHeaders = JSON.parse(execFileSync('python3', ['-c', `
import json, sys
from oss_headers import WWW_BUCKET, persistent_pairs
print(json.dumps(dict(persistent_pairs(WWW_BUCKET, sys.argv[1]))))
`, historyKey], { cwd: path.resolve(__dirname, '../../scripts'), encoding: 'utf8' }));
assert.ok(historyHeaders['content-security-policy']);

async function serve(root, headersByKey = {}) {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const file = path.resolve(root, '.' + url.pathname + (url.pathname.endsWith('/') ? 'index.html' : ''));
    if (!file.startsWith(root + path.sep) || !fs.statSync(file, { throwIfNoEntry: false })?.isFile()) {
      errors.push('404 ' + req.url);
      return res.writeHead(404).end();
    }
    const bytes = fs.readFileSync(file);
    if (url.pathname.startsWith('/data/')) requests.push({ url: url.pathname, size: bytes.length });
    const type = types[path.extname(file)] || 'application/octet-stream';
    const charset = type.startsWith('text/') || type === 'application/json' ? '; charset=utf-8' : '';
    const key = path.relative(root, file).split(path.sep).join('/');
    res.writeHead(200, { ...headersByKey[key], 'Content-Type': type + charset, 'Cache-Control': 'no-store' });
    res.end(bytes);
  });
  servers.push(server);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return 'http://127.0.0.1:' + server.address().port;
}

// Chrome's DevTools pipe carries NUL-delimited JSON on descriptors 3 and 4.
function devtools(child) {
  const pending = new Map(), urls = new Map();
  let seq = 0, buffer = '', sessionId;
  function send(method, params = {}) {
    const id = ++seq;
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Chrome timed out: ' + method)), 15000);
      pending.set(id, msg => {
        clearTimeout(timeout);
        if (msg.error) reject(new Error(method + ': ' + msg.error.message));
        else resolve(msg.result);
      });
      child.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + '\0');
    });
  }
  function receive({ id, method, params, ...rest }) {
    if (id) {
      pending.get(id)(rest);
      pending.delete(id);
      return;
    }
    if (method === 'Runtime.exceptionThrown') errors.push(params.exceptionDetails.exception?.description || params.exceptionDetails.text);
    if (method === 'Runtime.consoleAPICalled' && params.type === 'error') errors.push(JSON.stringify(params.args));
    if (method === 'Log.entryAdded' && params.entry.level === 'error') errors.push(params.entry.text);
    if (method === 'Network.requestWillBeSent') urls.set(params.requestId, params.request.url);
    if (method === 'Network.responseReceived' && params.response.status >= 400) errors.push(params.response.url);
    if (method === 'Network.loadingFailed' && !params.canceled) errors.push(urls.get(params.requestId) + ' ' + params.errorText);
    // Keep third-party statistics and account health checks entirely offline.
    if (method === 'Fetch.requestPaused') send('Fetch.fulfillRequest', {
      requestId: params.requestId, responseCode: 200, body: '',
      responseHeaders: [{ name: 'Access-Control-Allow-Origin', value: '*' },
        { name: 'Content-Type', value: 'application/javascript' }],
    });
  }
  child.stdio[4].setEncoding('utf8').on('data', chunk => {
    const messages = (buffer + chunk).split('\0');
    buffer = messages.pop();
    for (const message of messages) receive(JSON.parse(message));
  });
  return { send, async attach() {
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    ({ sessionId } = await send('Target.attachToTarget', { targetId, flatten: true }));
    for (const domain of ['Page', 'Network', 'Runtime', 'Log']) await send(domain + '.enable');
    await send('Fetch.enable', { patterns: [{ urlPattern: 'https://*' }] });
  } };
}

function controls(send) {
  const evaluate = async expression => {
    const result = await send('Runtime.evaluate', { expression, returnByValue: true });
    assert(!result.exceptionDetails, result.exceptionDetails?.exception?.description);
    return result.result.value;
  };
  const wait = async condition => {
    for (let i = 0; i < 150; i++) {
      assert.deepEqual(errors, []);
      if (await evaluate('Boolean(' + condition + ')')) return;
      await delay(60);
    }
    throw new Error('Timed out waiting for ' + condition + ' at ' + await evaluate('location.href + document.body.innerText.slice(0,160)'));
  };
  const click = selector => evaluate('document.querySelector(' + JSON.stringify(selector) + ').click()');
  const navigate = url => send('Page.navigate', { url });
  return { evaluate, wait, click, navigate };
}

async function exercise(send, guwen, www, mobile) {
  const { evaluate, wait, click, navigate } = controls(send);
  await send('Emulation.setDeviceMetricsOverride', { width: mobile ? 390 : 1366, height: 844, mobile, deviceScaleFactor: 1 });
  await send('Storage.clearDataForOrigin', { origin: guwen, storageTypes: 'all' });
  requests.length = 0;
  await navigate(guwen + '/');
  await wait('document.querySelectorAll(".book-row").length >= 9');
  const home = requests.splice(0);
  assert.deepEqual(home.map(r => r.url.split('.')[0]).sort(), ['/data/books', '/data/catalog']);
  const size = files => files.reduce((sum, f) => sum + f.size, 0);
  assert(size(home) < 40000);
  await evaluate('location.hash = "#/tang/jingyesi"');
  await wait('document.querySelector(".shi-reader .author-card") && document.querySelector("main h1").textContent === "静夜思"');
  await click('.verse-bar button');
  await wait('document.querySelector(".verse-panel").innerText.includes("月")');
  await click('.verse-bar button:nth-child(4)');
  await wait('document.querySelector(".verse-panel").innerText.includes("出处")');
  const poem = requests.splice(0);
  assert.equal(poem.length, 4);
  for (const file of [...home, ...poem]) assert.match(file.url, /\.[a-f0-9]{12}\.json$/);
  assert(size(poem) < 80000);
  console.log(mobile ? 'Mobile' : 'Desktop', { homepage: size(home), jingyesi: size(poem) });
  await evaluate('location.hash = "#/tang"');
  await wait('document.querySelector(".famous-toggle:enabled")');
  await click('.grade-seg button:nth-child(2)');
  await click('.famous-toggle');
  await wait('document.querySelector(".piece[href=\'#/tang/jingyesi\'] .grade-tag")');
  await click('.grade-seg button:first-child');
  await click('.famous-toggle');
  await evaluate('location.hash = "#/gwgz"');
  await wait('document.querySelector(".catalog-search")');
  await evaluate('document.querySelector(".catalog-search").focus()');
  await send('Input.insertText', { text: '郑伯克段' });
  await wait('document.querySelectorAll("main .piece").length === 2');
  await click('main .piece[href="#/read/v01-01"]');
  await wait('document.querySelector(".reader .source-line") && document.querySelector("main h1").textContent === "郑伯克段于鄢"');
  await click('.mark');
  await wait('document.querySelector(".mark.done")');
  await evaluate('location.hash = "#/"');
  await wait('document.querySelector(".resume")?.innerText.includes("已读 1 /")');
  await evaluate('window.beforeReload = true');
  await send('Page.reload');
  await wait('!window.beforeReload && document.readyState === "complete" && document.querySelector(".resume")?.innerText.includes("已读 1 /")');
  await click('.resume');
  await wait('document.querySelector(".reader .mark.done") && document.querySelector(".source-line")');
  await evaluate('location.hash = "#/zztj/1"');
  await wait('document.querySelector("main a[href^=\'#/read/z\']")');
  await click('main a[href="#/read/z01-01"]');
  await wait('document.querySelector(".reader .kicker")?.innerText.includes("1 / 690")');
  await evaluate('location.hash = "#/"');
  await wait('document.querySelector(".resume[href=\'#/read/z01-01\']")');
  await evaluate('window.beforeReload = true');
  await send('Page.reload');
  await wait('!window.beforeReload && document.querySelector(".resume[href=\'#/read/z01-01\']")?.innerText.includes("0 / 690")');
  for (const [route, title] of [['ci/c001', '宴山亭·北行见杏花'], ['ke/bochuan', '泊船瓜洲']]) {
    await navigate(guwen + '/?deep=' + route + '#/' + route);
    await wait('document.querySelector(".reader h1")?.textContent === ' + JSON.stringify(title) +
      ' && document.querySelector(".reader .body .zi")');
  }
  await send('Emulation.setDeviceMetricsOverride', { width: mobile ? 390 : 1280, height: mobile ? 844 : 800, mobile, deviceScaleFactor: 1 });
  if (mobile) await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  // Observe before module evaluation, even when every asset is served locally.
  const { identifier } = await send('Page.addScriptToEvaluateOnNewDocument', { source: `
    document.addEventListener('securitypolicyviolation', event => {
      console.error('CSP violation', event.effectiveDirective, event.blockedURI);
    });
    document.addEventListener('readystatechange', () => {
      const loader = document.querySelector('#loader, #boot-loader'), pct = document.querySelector('#loader-pct');
      window.loadingSteps = [pct.textContent];
      const observer = new MutationObserver(records => {
        for (const record of records) {
          if (record.target === pct) loadingSteps.push(record.addedNodes[0].textContent);
          else if (record.attributeName === 'class') loadingSteps.push('done');
          else loadingSteps.push('hidden');
        }
      });
      observer.observe(pct, { childList: true });
      observer.observe(loader, { attributeFilter: ['class', 'hidden'] });
    }, { once: true });
  ` });
  await navigate(www + '/history/index.html');
  await wait('document.querySelector("#boot-loader")?.hidden');
  assert.equal(await evaluate('document.querySelector("#loader-pct").textContent'), '100%');
  assert.equal(await evaluate('document.querySelector("[role=progressbar]").ariaValueNow'), '100');
  const boot = await evaluate('window.loadingSteps');
  assert.equal(boot[0], '0%');
  assert.deepEqual(boot.slice(-3), ['100%', 'done', 'hidden']);
  const values = boot.slice(0, -2).map(value => Number(value.slice(0, -1)));
  assert.ok(values.some(p => p > 0 && p < 100));
  assert.ok(values.every((p, i) => !i || p >= values[i - 1]));
  const checkHistory = async () => {
    assert.ok(await evaluate('document.documentElement.scrollWidth <= innerWidth'), await evaluate('location.href'));
    assert.deepEqual(errors, []);
  };
  await wait('document.querySelector(".events [data-id=bigbang]") && document.querySelector(".events [data-id=ai]")');
  const resources = () => evaluate('performance.getEntriesByType("resource").map(r => new URL(r.name).pathname)');
  assert.deepEqual((await resources()).filter(p => p.endsWith('.glb')), []);
  const riverInitial = await resources();
  assert.deepEqual(riverInitial.filter(p => /^\/history\/views\/(?!river-(camera|scale)\.js$)/.test(p)), ['/history/views/river.js']);
  assert.ok(!riverInitial.some(p => /dynasty-(pages|view)|assets\/dynasties/.test(p)));
  const settled = () => wait('document.querySelector(".stage:not([aria-busy])")');
  const level = () => evaluate('parseFloat(document.querySelector(".zoom output").value)');
  const checkLabels = async () => {
    assert.ok(await evaluate(`['.events', '.world-pins', '.ruler'].every(selector => {
      const boxes = [...document.querySelector(selector).querySelectorAll('button,span,b')].map(el => el.getBoundingClientRect());
      return boxes.every((a,i) => boxes.slice(i+1).every(b => a.right <= b.left || b.right <= a.left ||
        a.bottom <= b.top || b.bottom <= a.top));
    }) && [...document.querySelectorAll('.stage button')].every(el =>
      el.offsetWidth >= 44 && el.offsetHeight >= 44 && el.scrollWidth <= el.clientWidth + 1)`));
  };
  const visible = selector => wait(`(() => {
    const box = document.querySelector(${JSON.stringify(selector)})?.getBoundingClientRect();
    return box && box.height >= 44 && box.width >= 44 && box.top < innerHeight && box.bottom > 0 &&
      box.left >= 0 && box.right <= innerWidth;
  })()`);
  const sizes = mobile ? [[390, 844]] : [[1180, 820], [820, 1180], [1440, 900]];
  for (const [width, height] of sizes) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, mobile: width <= 820, deviceScaleFactor: 1 });
    await click('[data-preset=overview]');
    await settled();
    await evaluate('scrollTo(0, 0)');
    assert.equal(await level(), 1);
    await checkLabels();
    await visible('.events [data-id=ai]');
    await click('[data-era="3"]');
    await settled();
    const classical = await level();
    assert.ok(classical > 4);
    await visible('.china-band [data-id=han_w]');
    await visible('.world-pins [data-id=caesar]');
    await click('[data-span="han_w"]');
    await wait('location.hash === "#dynasty/han_w" && document.querySelector(".dynasty-hero h2")?.textContent === "西汉"');
    for (const module of ['views/dynasty-view.js', 'data/dynasty-pages.js']) {
      assert.ok((await resources()).includes('/history/' + module));
    }
    for (const [selector, min, max] of [['.dynasty-event', 4, 8], ['.figure', 3, 6], ['.artifact', 2, 4]]) {
      const count = await evaluate('document.querySelectorAll("' + selector + '").length');
      assert.ok(count >= min && count <= max, selector);
    }
    assert.ok(await evaluate(`document.querySelector('a.artifact[href^="#hall/"] .inspect') &&
      document.querySelector('.dynasty-world a[href^="#river/"]') &&
      document.querySelectorAll('.image-credits a').length === 3 &&
      [...document.querySelectorAll('.dynasty a,.dynasty button,.dynasty summary')].every(el => el.offsetHeight >= 44 && el.offsetWidth >= 44)`));
    await click('.dynasty [data-discover]');
    await checkHistory();
    await click('#lang-toggle');
    await wait('document.querySelector(".dynasty-hero h2")?.textContent.includes("Western Han") && !document.querySelector("#lang-toggle").disabled');
    assert.doesNotMatch(await evaluate('document.querySelector("main").innerText'), /[一-鿿]|undefined/);
    assert.ok(await evaluate('!!document.querySelector(".dynasty .hook-box.lit p:not([hidden])")'));
    assert.deepEqual((await resources()).filter(p => p.endsWith('.glb')), []);
    await checkHistory();
    await click('.dynasty-nav a[href="#river/han_w"]');
    await wait('location.hash === "#river/han_w" && document.querySelector(".entry .explore")?.textContent.includes("Explore This Dynasty")');
    await settled();
    await click('#lang-toggle');
    await wait('document.querySelector(".entry h2")?.textContent === "西汉" && !document.querySelector("#lang-toggle").disabled');
    assert.equal(await evaluate('document.querySelector(".entry h2").innerText'), '西汉');
    assert.match(await evaluate('document.querySelector(".parallel").innerText'), /古罗马/);
    await click('[data-era="3"]');
    await settled();
    await click('.world-pins [data-id=caesar]');
    assert.equal(await evaluate('document.querySelector(".entry h2").innerText'), '凯撒');
    assert.ok(await evaluate(`['han_w', 'rome'].every(id => {
      const box = document.querySelector('[data-id=' + id + ']').getBoundingClientRect();
      const x = document.querySelector('.guide').getBoundingClientRect().left + 1;
      const pin = document.querySelector('.world-pins [data-id=caesar]').getBoundingClientRect();
      return x > box.left && x < box.right && Math.abs(x - pin.left - pin.width/2) < 1;
    })`));
    await click('[data-zoom="1"]');
    await settled();
    assert.ok(await level() > classical);
    await checkLabels();
    await click('[data-zoom="-1"]');
    await settled();
    assert.equal(await level(), classical);
    await click('[data-era="0"]');
    await settled();
    await checkHistory();
    assert.equal(await evaluate('document.querySelectorAll("[data-era]").length'), 6);
    assert.equal(await evaluate('document.querySelector(".more").open'), false);
    await visible('[data-era="0"]');
    await visible('[data-id=bigbang]');
    await visible('.entry');
    await click('.more summary');
    await click('.more [data-card=cmb]');
    await wait('document.querySelector(".entry [data-discover=cmb]")');
    await click('[data-discover=cmb]');
    assert.ok(await evaluate('document.querySelector(".hook-box.lit p:not([hidden])") && JSON.parse(localStorage.getItem("lucca-history-discovered-v1")).includes("cmb")'));
    await checkHistory();
    await click('.more summary');
    await click('[data-era="0"]');
    await settled();
    await click('[data-id=bigbang]');
    await click('[data-step="1"]');
    await wait('document.querySelector("[data-id=supernova]").ariaPressed === "true"');
    await evaluate(`document.querySelector('#global-search').value = '凯撒';
      document.querySelector('#global-search').dispatchEvent(new Event('input'))`);
    await wait('document.querySelector("#search-results:not([hidden]) [role=option]")?.textContent.startsWith("凯撒")');
    await click('#hit-0');
    await wait('document.querySelector(".entry h2")?.textContent === "凯撒"');
    assert.match(await evaluate('document.querySelector(".parallel").innerText'), /同一时期的世界[\s\S]*西汉/);
    await checkHistory();
    await settled();
    await click('#lang-toggle');
    await wait('document.querySelector(".entry h2")?.textContent === "Julius Caesar" && !document.querySelector("#lang-toggle").disabled');
    assert.match(await evaluate('document.querySelector(".parallel").innerText'), /Around the same time[\s\S]*Western Han/);
    assert.doesNotMatch(await evaluate('document.querySelector("main").innerText'), /[一-鿿]/);
    await evaluate('scrollTo(0, 0)');
    await visible('[data-era="3"]');
    await visible('[data-id=caesar]');
    assert.match(await evaluate('document.querySelector("[data-id=han_w]").ariaLabel'), /Western Han/);
    await checkLabels();
    await checkHistory();
    await click('#lang-toggle');
    await wait('document.querySelector(".entry h2")?.textContent === "凯撒" && !document.querySelector("#lang-toggle").disabled');
  }
  for (const [width, height] of mobile ? [[390, 844]] : [[1180, 820], [820, 1180]]) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, mobile: true, deviceScaleFactor: 1 });
    await touchPanChecks(send, evaluate, wait, click, width + 'x' + height);
    await checkHistory();
  }
  await send('Emulation.setDeviceMetricsOverride', { width: mobile ? 390 : 1280, height: mobile ? 844 : 800, mobile, deviceScaleFactor: 1 });
  for (const [tab, selector, count] of [['calendar', '.month', 12], ['games', '.game-modes button', 3]]) {
    await click('nav a[href="#' + tab + '"]');
    await wait('document.querySelectorAll("' + selector + '").length === ' + count);
    await checkHistory();
  }
  assert.deepEqual((await resources()).filter(p => /hall-[a-z-]+\.js$|\.glb$|hall-view|meshopt_decoder/.test(p)), []);
  await evaluate('location.hash = "#river/han_w"');
  await wait('document.querySelector(".entry .explore")?.hash === "#dynasty/han_w"');
  await click('.entry .explore');
  await wait('document.querySelector(".dynasty-nav a:nth-child(2)")?.hash === "#dynasty/qin"');
  await click('.dynasty-nav a[href="#dynasty/qin"]');
  await wait('document.querySelector(".dynasty-hero h2")?.textContent === "秦"');
  assert.deepEqual((await resources()).filter(p => p.endsWith('.glb')), []);
  await click('a.artifact[href="#hall/hall_qin_han/terracotta_archer"]');
  await wait('document.querySelector("#hall-loader")?.hidden && document.querySelector("#hall-stamp").textContent.includes("跪射俑")');
  assert.ok((await resources()).includes('/history/assets/models/terracotta.glb'));
  await checkHistory();
  await click('.locate');
  await settled();
  assert.ok(await level() > 1);
  await evaluate('location.hash = "#river/caesar"');
  await wait('document.querySelector(".entry h2")?.textContent === "凯撒"');
  await settled();
  await evaluate('location.hash = "#hall/dinosaurs/trex"');
  await wait('document.querySelector("#hall-loader")?.hidden && document.querySelector("#hall-stamp").textContent.includes("霸王龙")');
  assert.ok((await resources()).includes('/history/assets/models/trex.glb'));
  await evaluate('location.hash = "#hall/dinosaurs/stegosaurus"');
  await wait('document.querySelector("#hall-loader")?.hidden && document.querySelector("#hall-stamp").textContent.includes("剑龙")');
  assert.ok((await resources()).includes('/history/assets/models/stegosaurus.glb'));
  await wait('document.querySelector("#hall-frame canvas").getContext("webgl2")?.drawingBufferWidth > 0');
  await checkHistory();

  await navigate(www + '/astro/index.html');
  await wait('window.__astro && document.querySelector("#labels button")');
  await send('Page.removeScriptToEvaluateOnNewDocument', { identifier });
  assert.ok(await evaluate(`document.querySelector('header a[href="/history/index.html"]')`));
  const astroClick = async key => {
    const selector = '[data-testid="' + key + '"]';
    await wait('document.querySelector(' + JSON.stringify(selector) + ')');
    await click(selector);
  };
  assert.ok(await evaluate('document.querySelector("#fallback").hidden'));
  const readyScene = async () => {
    await wait('window.__astro.ready()');
    assert.ok(await evaluate('document.documentElement.scrollWidth <= innerWidth'));
    const collisions = await evaluate(`(() => {
      const labels = [...document.querySelectorAll('#labels :is(button,span):not([hidden])')];
      const controls = [...document.querySelectorAll('#zoom,#stamp,#hint,#inset:not([hidden]),#scene-loader:not([hidden])')];
      return labels.flatMap((a,i) => labels.slice(i+1).concat(controls).filter(b => {
        const x=a.getBoundingClientRect(), y=b.getBoundingClientRect();
        return x.left<y.right && x.right>y.left && x.top<y.bottom && x.bottom>y.top;
      }).map(b => a.textContent+' / '+b.textContent));
    })()`);
    assert.deepEqual(collisions, []);
    assert.deepEqual(errors, []);
  };
  await readyScene();
  await wait('document.querySelector("#loader").hidden');
  const steps = await evaluate('window.loadingSteps');
  assert.deepEqual(steps.slice(0, 2), ['···', '0%']);
  assert.deepEqual(steps.slice(-3), ['100%', 'done', 'hidden']);
  const percentages = steps.slice(1, -2).map(value => Number(value.slice(0, -1)));
  assert.ok(percentages.some(p => p > 0 && p < 100));
  assert.ok(percentages.every((p, i) => !i || p >= percentages[i - 1]));
  assert.equal(await evaluate('getComputedStyle(document.querySelector("#loader")).opacity'), '0');
  if (mobile) {
    assert.equal(await evaluate('getComputedStyle(document.querySelector(".orbit-dot")).animationName'), 'none');
    await send('Emulation.setEmulatedMedia', { features: [] });
  }
  const initial = await evaluate('performance.getEntriesByType("resource").map(r => new URL(r.name).pathname.split("/").pop())');
  assert.ok(initial.includes('preview_earth.webp') && initial.includes('thumbnails.webp'));
  assert.deepEqual(initial.filter(name => /^(moon|pluto|ceres|haumea|vesta|eris|halley|rock)[_.]|^(gallery|explore|spacecraft|stellar|famous|quiz|models|universe)\.js$/.test(name)), []);
  assert.equal(new Set(initial).size, initial.length);
  const checkCard = async selector => {
    const { frame, top, bottom, height } = await evaluate(`(() => {
      const frame = document.querySelector('#frame').getBoundingClientRect().top;
      const { top, bottom } = document.querySelector('${selector}').getBoundingClientRect();
      return { frame, top, bottom, height: innerHeight };
    })()`);
    assert.ok(top >= 0 && bottom <= height, `${selector} at ${top}–${bottom} in ${height}px`);
    if (mobile) assert.ok(Math.abs(frame) <= 1, '3D frame starts at ' + frame);
  };
  await astroClick('body-3');
  assert.equal(await evaluate('document.querySelector("aside h2").textContent'), '地球');
  assert.equal(await evaluate('document.querySelectorAll("[data-testid=detail]").length'), 1);
  assert.equal(await evaluate('document.querySelector("aside > h2 + button.active[data-testid=detail]")?.textContent'), '3D 观察台 →');
  assert.ok(!await evaluate('document.querySelector("#trail").textContent.includes("观察台")'));
  await checkCard('aside [data-testid=detail]');
  await astroClick('detail');
  await readyScene();
  assert.match(await evaluate('document.querySelector("#stamp").textContent'), /地球 · 3D 观察台/);
  await checkCard('aside h2');
  await astroClick('back');
  await readyScene();
  const layer = id => evaluate(`document.querySelector('[data-testid="${id}"]').checked`);
  assert.equal(await layer('layer-dwarfs'), false);
  assert.equal(await layer('layer-comet'), false);
  await astroClick('layer-dwarfs');
  await readyScene();
  assert.ok(await evaluate('performance.getEntriesByType("resource").some(r => r.name.endsWith("/pluto.glb"))'));
  await astroClick('layer-dwarfs');
  await evaluate('document.querySelector("[data-testid=body-9]").scrollIntoView()');
  await astroClick('body-9');
  await checkCard('aside [data-testid=detail]');
  assert.equal(await layer('layer-dwarfs'), true);
  await astroClick('back');
  await astroClick('layer-dwarfs');
  await astroClick('body-16');
  assert.equal(await layer('layer-comet'), true);
  await readyScene();
  await astroClick('back');
  await astroClick('layer-comet');
  for (const scene of ['belt-oort', 'voyager']) {
    await astroClick(scene);
    await readyScene();
    await astroClick('back');
  }
  await astroClick('body-6');
  await astroClick('detail');
  await readyScene();
  assert.match(await evaluate('document.querySelector("aside").innerText'), /卡西尼/);
  await astroClick('toggle-moons');
  await wait('!document.querySelector("#labels button:not([hidden])")');
  await astroClick('toggle-moons');
  await wait('document.querySelector("#labels button:not([hidden])")');
  await astroClick('moon-titan');
  await astroClick('titan-lakes');
  await readyScene();
  await astroClick('moon-enceladus');
  await readyScene();
  assert.match(await evaluate('document.querySelector("aside").innerText'), /504\.2 km/);
  await astroClick('back-host');
  await astroClick('back');
  await astroClick('compare');
  await astroClick('ruler');
  await astroClick('linear');
  for (const id of ['stars', 'famous', 'galaxy', 'moon', 'quiz']) {
    await astroClick('tab-' + id);
    await readyScene();
    assert.equal(await evaluate('window.__astro.tab()'), id);
    if (id === 'stars') {
      await astroClick('massive');
      await astroClick('pulsar');
      await astroClick('blackhole');
      await astroClick('bh-m87');
      await readyScene();
    } else if (id === 'famous') {
      for (const key of ['famous-constellations','const-orion','constellation-depth','const-summer','famous-compare','level-3']) {
        await astroClick(key);
        await readyScene();
      }
    } else if (id === 'galaxy') {
      for (const key of ['galaxy-ladder','galaxy-trappist','planet-h','galaxy-nebulae','nebula-pillars','galaxy-timeline','epoch-5','galaxy-observatories','obs-stations']) {
        await astroClick(key);
        await readyScene();
      }
      const exhibit = async (id, expected) => {
        await astroClick(id);
        await readyScene();
        if (expected) assert.match(await evaluate('document.querySelector("aside").innerText'), expected, id);
      };
      assert.equal(await evaluate('document.querySelectorAll("nav button").length'), 6);
      assert.equal(await evaluate('document.querySelectorAll(".hall button").length'), 6);
      assert.ok(await evaluate('["nav",".hall","#modes"].every(s=>{const n=document.querySelector(s);return n.scrollWidth<=n.clientWidth})'));
      await exhibit('explore-telescopes', /哈勃超深场/);
      await exhibit('obs-jwst', /18 块/);
      await exhibit('obs-csst', /计划发射（待发射）/);
      await exhibit('obs-hubble', /2.4 m/);
      await exhibit('obs-fast', /贵州/);
      await exhibit('obs-compare', /波段与口径/);
      for (const [band,count] of [['射电',1],['紫外',2],['红外',3],['可见光',2],['全部',4]]) {
        await exhibit('band-' + band);
        assert.equal(await evaluate('document.querySelectorAll(".band").length'), count);
      }
      await exhibit('explore-stations', /天和/);
      await wait('document.querySelectorAll("#labels button:not([hidden])").length===5');
      for (const name of ['天和核心舱','问天实验舱','梦天实验舱','神舟载人飞船','天舟货运飞船']) {
        await evaluate('[...document.querySelectorAll("#labels button")].find(b=>b.textContent==="' + name + '").click()');
      }
      await exhibit('station-iss', /109 m/);
      await exhibit('station-tiangong', /55 m/);
      await exhibit('station-compare', /空间站对比/);
      await exhibit('explore-moon-mars', /静海/);
      await exhibit('craft-change4', /鹊桥/);
      await exhibit('sample-change5', /1,731 g/);
      await exhibit('sample-change6', /1,935.3 g/);
      await exhibit('craft-apollo11', /1969/);
      await exhibit('craft-tianwen1', /乌托邦/);
      await exhibit('craft-perseverance', /72 次/);
      await exhibit('explore-deepspace', /冥王星/);
      await exhibit('craft-cassini', /惠更斯号/);
      await exhibit('craft-parker', /692,000/);
      await exhibit('craft-voyager', /星际空间/);
      await exhibit('craft-newhorizons', /Arrokoth/);
      await exhibit('explore-rockets', /110.6/);
      await wait('document.querySelectorAll("#labels span:not([hidden])").length===3');
      await evaluate('[...document.querySelectorAll("#labels button")].find(b=>b.textContent.includes("1.75")).click()');
      await exhibit('reset');
      await exhibit('explore-where', /毫秒/);
      await wait('document.querySelectorAll("#labels button:not([hidden])").length===8');
      await evaluate('[...document.querySelectorAll("#labels button")].find(b=>b.textContent==="日地 L2").click()');
      await wait('document.querySelector("aside").innerText.includes("5 秒")');
      await delay(900);
      await wait('document.querySelectorAll("#labels button:not([hidden])").length===1');
      await exhibit('where-reset');
      for (const [key, time, destination] of [
        ['leo',/毫秒/,'tiangong'],['moon',/1.28 秒/,'change4'],['l2',/5 秒/,'jwst'],['sun',/20.3 秒/,'parker'],
        ['mars',/分钟/,'perseverance'],['saturn',/1\.33 小时/,'cassini'],['kuiper',/小时/,'newhorizons'],['interstellar',/小时/,'voyager'],
      ]) {
        await exhibit('where-' + key, time);
        await exhibit('jump-' + destination);
        assert.ok(await evaluate('document.querySelector("#controls .active").dataset.testid.endsWith("-' + destination + '")'));
        await exhibit('explore-where');
      }
      assert.ok(await evaluate('performance.getEntriesByType("resource").every(r=>new URL(r.name).origin===location.origin)'));
    } else if (id === 'moon') {
      for (const day of [8, 23]) {
        const rightBright = await evaluate(`(() => {
          const slider = document.querySelector('[data-testid=day]');
          slider.value = ${day};
          slider.dispatchEvent(new Event('input'));
          const ctx = document.querySelector('#inset canvas').getContext('2d');
          return ctx.getImageData(130,90,1,1).data[0] > ctx.getImageData(50,90,1,1).data[0];
        })()`);
        assert.equal(rightBright, day === 8);
      }
      for (const [key,text] of [['earth-solar','日冕'],['eclipse-annular','金环'],['earth-lunar','红月亮']]) {
        await astroClick(key);
        await readyScene();
        assert.ok((await evaluate('document.querySelector("#inset b").textContent')).includes(text));
        const changed = await evaluate(`(() => {
          const ctx = document.querySelector('#inset canvas').getContext('2d');
          const green = () => ctx.getImageData(90,90,1,1).data[1];
          const initial = green();
          const slider = document.querySelector('[data-testid=eclipse]');
          slider.value = 30;
          slider.dispatchEvent(new Event('input'));
          return green() > initial;
        })()`);
        assert.equal(changed, true);
      }
      await astroClick('earth-season');
      await astroClick('season-3');
    } else if (id === 'quiz') {
      await astroClick('answer-0');
      await astroClick('next');
    }
    assert.ok(await evaluate('document.documentElement.scrollWidth <= innerWidth'));
    assert.deepEqual(errors, []);
  }
  await navigate(www + '/pinyin/reflex/index.html');
  await wait('document.querySelector("main h1")?.textContent.includes("听音秒选")');
  await click('[data-act=tips]');
  await wait('document.querySelector("dialog[open] strong")');
  assert.deepEqual(errors, []);
}

async function run(scenario = exercise) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'reader-chrome-'));
  const child = spawn(chrome, ['--headless', '--touch-events=enabled', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-dev-shm-usage', '--disable-background-networking',
    '--no-first-run', '--remote-debugging-pipe', '--user-data-dir=' + profile],
  { detached: process.platform !== 'win32', stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'] });
  const closed = new Promise(resolve => child.once('close', resolve));
  let stderr = '';
  child.stderr.on('data', chunk => { stderr += chunk; });
  try {
    const guwen = await serve(site);
    const www = await serve(path.resolve(__dirname, '../../www'), { [historyKey]: historyHeaders });
    const driver = devtools(child);
    await driver.attach();
    for (const mobile of [false, true]) await scenario(driver.send, guwen, www, mobile);
  } catch (error) {
    console.error(stderr.slice(-1500));
    throw error;
  } finally {
    for (const server of servers) server.close();
    // Chrome helpers can outlive the browser and keep writing to the profile.
    // Signal the entire detached POSIX group even if its leader already exited.
    try {
      if (process.platform === 'win32') child.kill('SIGKILL');
      else if (child.pid) process.kill(-child.pid, 'SIGKILL');
    } catch (error) {
      if (error.code !== 'ESRCH') throw error;
    }
    await closed;
    try {
      await fs.promises.rm(profile, { recursive: true, force: true, maxRetries: 6, retryDelay: 200 });
    } catch (error) {
      console.warn('Could not remove temporary Chrome profile', profile, error.message);
    }
  }
}
module.exports = { run, controls };
if (require.main === module) run().catch(error => { console.error(error); process.exitCode = 1; });
