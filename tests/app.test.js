'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { reader, storage } = require('./reader-harness.cjs');

test('a stale tab saving navigation preserves another tab read marker', () => {
  const shared = storage(), a = reader(shared), b = reader(shared);
  a.app.state.progress.learned['v01-01'] = 123;
  a.app.saveProgress();
  b.app.state.progress.last = 'v02-01';
  b.app.saveProgress();
  assert.equal(b.app.state.progress.learned['v01-01'], 123);
});

test('explicit removal survives a stale legacy tab and a reload', () => {
  const shared = storage({ 'gwgz-progress-v1': JSON.stringify({ learned: { 'v01-01': 123 } }) });
  const a = reader(shared), b = reader(shared);
  delete a.app.state.progress.learned['v01-01']; a.app.saveProgress();
  b.app.state.progress.last = 'v02-01'; b.app.saveProgress();
  assert.equal(shared.data.get('gwgz-progress-v2:learned:v01-01'), 'null');
  assert.equal(reader(shared).app.state.progress.learned['v01-01'], undefined);
});

test('storage events synchronize fields without losing pending writes', () => {
  const shared = storage(), a = reader(shared), b = reader(shared);
  a.app.state.progress.font = 't'; a.app.saveProgress();
  b.window.listeners.storage({ key: 'gwgz-progress-v2:font' });
  assert.equal(b.app.state.progress.font, 't');
  shared.setItem = () => { throw new Error('QuotaExceededError'); };
  b.app.state.progress.learned['v02-01'] = 456; b.app.saveProgress();
  b.window.listeners.storage({ key: 'gwgz-progress-v2:font' });
  assert.equal(b.app.state.progress.learned['v02-01'], 456);
});

test('corrupt stored fields do not prevent startup', () => {
  const shared = storage({ 'gwgz-progress-v1': '{bad json', 'gwgz-progress-v2:font': '"t"',
    'gwgz-progress-v2:learned:v01-01': '{bad json' });
  assert.equal(reader(shared).app.state.progress.font, 't');
});

test('write denial preserves in-memory progress and still renders reading', async () => {
  const shared = storage(); shared.setItem = () => { throw new Error('QuotaExceededError'); };
  const t = reader(shared);
  t.context.fetch = async () => ({ ok: true, json: async () => ({ id: 'v01-01', volume: 1 }) });
  await t.app.showArticle('v01-01');
  assert.equal(t.context.rendered, 'v01-01');
  assert.equal(t.app.state.progress.last, 'v01-01');
  assert.match(t.get('app-notice').textContent, /未能保存/);
});

test('late JSON response body cannot overwrite a newer navigation', async () => {
  const t = reader(); let finishA, startA;
  const bodyA = new Promise(resolve => { finishA = resolve; });
  const startedA = new Promise(resolve => { startA = resolve; });
  t.context.fetch = async url => ({ ok: true, json: () => {
    if (url.includes('v01-01')) { startA(); return bodyA; }
    return Promise.resolve({ id: 'v01-02', volume: 1 });
  } });
  const pendingA = t.app.showArticle('v01-01'); await startedA;
  await t.app.showArticle('v01-02'); finishA({ id: 'v01-01', volume: 1 }); await pendingA;
  assert.equal(t.context.rendered, 'v01-02');
  assert.equal(t.app.state.progress.last, 'v01-02');
});

test('network failure presents a retry that can recover the same article', async () => {
  const t = reader(); t.app.state.catalog = { volumes: [] };
  t.context.location.hash = '#/read/v01-01';
  t.context.fetch = async () => { throw new Error('offline'); };
  await t.app.route();
  const error = t.get('main').children[0];
  assert.equal(error.role, 'alert');
  const retry = error.children.find(child => child.textContent === '重新载入');
  assert.ok(retry);
  t.context.fetch = async () => ({ ok: true, json: async () => ({ id: 'v01-01', volume: 1 }) });
  await retry.listeners.click();
  assert.equal(t.context.rendered, 'v01-01');
});

test('HTTP failure during boot produces a visible retry', async () => {
  const t = reader(); t.context.fetch = async () => ({ ok: false, status: 503 });
  await t.app.startBoot();
  assert.equal(t.get('main').children[0].role, 'alert');
});

test('missing audio in the real manifest never attempts an invented URL', async () => {
  const t = reader(); let plays = 0;
  t.app.state.audioManifest = { 'pù': 'pu4' };
  t.context.Audio = function () { plays += 1; };
  assert.equal(await t.app.playSyllable('cēn'), false);
  assert.equal(plays, 0);
  assert.match(t.get('app-notice').textContent, /暂无录音/);
});

test('existing audio is requested by its manifest key and play errors are visible', async () => {
  const t = reader(); let requested;
  t.app.state.audioManifest = { 'pù': 'pu4' };
  t.context.Audio = function (url) { requested = url; this.play = async () => { throw new Error('blocked'); }; };
  assert.equal(await t.app.playSyllable('pù'), false);
  assert.equal(requested, 'audio/pu4.ogg');
  assert.match(t.get('app-notice').textContent, /无法播放/);
});

test('upstream poem header toggles retain per-field progress and redraw the poem', () => {
  const t = reader();
  t.app.state.view = 'piece'; t.app.state.piece = { id: 'jingyesi' };
  t.get('tool-font').listeners.click();
  assert.equal(t.app.state.progress.font, 't');
  assert.equal(t.context.rendered, 'piece:jingyesi');
  t.get('tool-py').listeners.click();
  assert.equal(t.app.state.progress.pinyin, false);
  assert.equal(JSON.parse(t.localStorage.data.get('gwgz-progress-v2:pinyin')), false);
});

test('switching syllables does not report a cancelled older playback as a failure', async () => {
  const t = reader();
  t.app.state.audioManifest = { 'pù': 'pu4', 'shān': 'shan1' };
  let rejectFirst, firstStarted;
  const started = new Promise(resolve => { firstStarted = resolve; });
  t.context.Audio = function (url) {
    if (url === 'audio/pu4.ogg') {
      this.play = () => { firstStarted(); return new Promise((resolve, reject) => { rejectFirst = reject; }); };
      this.pause = () => rejectFirst(new Error('AbortError: play interrupted by pause'));
    } else {
      this.play = async () => {};
      this.pause = () => {};
    }
  };
  const first = t.app.playSyllable('pù');
  await started;
  assert.equal(await t.app.playSyllable('shān'), true);
  assert.equal(await first, false);
  assert.equal(t.get('app-notice').textContent, undefined);
});

test('only the latest requested syllable plays after a delayed manifest load', async () => {
  const t = reader();
  let finishManifest;
  t.context.fetch = () => new Promise(resolve => { finishManifest = resolve; });
  const played = [];
  t.context.Audio = function (url) {
    this.play = async () => { played.push(url); };
    this.pause = () => {};
  };
  const first = t.app.playSyllable('pù');
  const latest = t.app.playSyllable('shān');
  finishManifest({ ok: true, json: async () => ({ 'pù': 'pu4', 'shān': 'shan1' }) });
  assert.equal(await first, false);
  assert.equal(await latest, true);
  assert.deepEqual(played, ['audio/shan1.ogg']);
});

test('Shiji read markers survive reload and removal, Guwen resumes within its own catalog', async () => {
  const shared = storage(), a = reader(shared);
  for (const id of ['s001', 's130', 'v01-02', 'z01-01', 'l01-01', 'd01-01', 'h01-01']) {
    a.app.state.progress.learned[id] = 123;
  }
  a.app.saveProgress();
  const b = reader(shared);
  assert.equal(Object.keys(b.app.state.progress.learned).length, 7);
  delete b.app.state.progress.learned.s130;
  b.app.saveProgress();
  assert.equal(reader(shared).app.state.progress.learned.s130, undefined);
  b.context.fetch = async url => ({ ok: true, json: async () => ({ id: url.split('/').pop().split('.')[0], volume: 1 }) });
  await b.app.showArticle('v01-02');
  await b.app.showArticle('s001');
  const c = reader(shared);
  c.app.state.catalog = { articleCount: 2, volumes: [{ volume: 1, articles: [{ id: 'v01-01' }, { id: 'v01-02' }] }] };
  c.context.location.hash = '#/gwgz';
  await c.app.route();
  const children = c.get('main').children[0].children;
  assert.match(children[1].textContent, /已读 1 \/ 2/);
  assert.equal(children.find(el => el.className === 'resume').href, '#/read/v01-02');
});

test('only a single uninterrupted swipe outside tables and horizontal scrollers turns a page', () => {
  const t = reader(), events = t.get('main').listeners;
  const articles = [{ id: 's013' }, { id: 's014' }];
  Object.assign(t.app.state, { view: 'article', article: articles[0], shiji: { volumes: [{ articles }] } });
  const finger = { identifier: 1, clientX: 240, clientY: 80 };
  const start = (target = {}, touches = [finger]) => events.touchstart({ target, touches });
  const end = (identifier = 1) => events.touchend({ changedTouches: [{ ...finger, identifier, clientX: 50 }], touches: [] });
  for (const selector of ['.biao-scroll', 'table', '.verse-panel']) {
    start({ closest: selectors => selectors.split(', ').includes(selector) });
    end();
  }
  t.context.getComputedStyle = () => ({ overflowX: 'auto' });
  start({ parentElement: { clientWidth: 300, scrollWidth: 600 } });
  end();
  start(); events.touchcancel(); end();
  start(); start({}, [finger, { identifier: 2 }]); end(2); end();
  start(); t.window.listeners.touchstart({ touches: [finger, { identifier: 2 }] }); end();
  start(); end(2);
  assert.equal(t.context.location.hash, '');
  start(); end();
  assert.equal(t.context.location.hash, '#/read/s014');
});

function catalogReader() {
  const t = reader();
  const catalog = prefix => ({ articleCount: 2, volumes: [{ volume: 1, articles: [
    { id: prefix + '01-01', title: '春秋' }, { id: prefix + '01-02', title: '冬至' },
  ] }] });
  t.app.state.catalog = catalog('v');
  t.app.state.renjian = catalog('h');
  return t;
}

test('both catalog searches keep the same input and refresh only results during IME composition', async () => {
  for (const hash of ['#/gwgz', '#/rjch']) {
    const t = catalogReader();
    t.context.location.hash = hash;
    await t.app.route();
    const children = () => t.get('main').children[0].children;
    const input = children().find(el => el.className === 'catalog-search');
    for (const [value, composing] of [['chun', true], ['春', false], ['', false]]) {
      input.value = value;
      input.listeners.input({ isComposing: composing });
      assert.ok(children().includes(input));
      const results = children().at(-1);
      const list = hash === '#/gwgz' ? results.children.at(-1) : results;
      if (composing) assert.equal(list.children[0].className, 'catalog-empty');
      else if (value) assert.equal(list.children[0].children[1].textContent, '春秋');
      else if (hash === '#/gwgz') assert.equal(list.className, 'vol-rows');
      else assert.equal(list.children.length, 2);
    }
  }
});

test('continue and recent links restore saved offsets once, after fonts and layout', async () => {
  for (const hash of ['#/', '#/gwgz', '#/tang', '#/ci']) {
    const t = catalogReader(), kind = hash.slice(2), state = t.app.state;
    const poem = kind === 'tang' || kind === 'ci';
    const id = poem ? kind + ':spring' : 'v01-01';
    const title = { s: '春秋' };
    state.progress.last = 'v01-01';
    state.progress.collections[kind] = 'spring';
    state.collections[kind] = { title, pieces: [{ id: 'spring', title, author: { s: '作者' } }] };
    t.app.applyHistory({ recent: [{ id, at: Date.now(), title: title.s, y: 720 }] });
    t.context.location.hash = hash;
    await t.app.route();
    const children = t.get('main').children[0].children;
    const recent = children.find(el => el.className === 'recent-reads').children[1].children[0];
    recent.listeners.click();
    assert.equal(t.context.sessionStorage.getItem('gwgz-resume'), id);
    t.context.sessionStorage.removeItem('gwgz-resume');
    const link = children.find(el => el.className === 'resume');
    link.listeners.click();
    assert.equal(t.context.sessionStorage.getItem('gwgz-resume'), id);
    const frames = [], scrolls = [];
    let loaded;
    t.context.document.fonts = { ready: new Promise(resolve => { loaded = resolve; }) };
    t.context.requestAnimationFrame = fn => frames.push(fn);
    t.context.setTimeout = () => 0;
    t.window.scrollTo = (x, y) => scrolls.push(y);
    t.context.location.hash = link.href;
    t.context.fetch = async () => ({ ok: true, json: async () => ({ id, title, volume: 1 }) });
    await t.app.route();
    t.app.beginReading();
    assert.equal(t.context.sessionStorage.getItem('gwgz-resume'), null);
    frames.shift()();
    t.window.listeners.scroll();
    assert.equal(frames.length, 0);
    loaded();
    await Promise.resolve();
    assert.deepEqual(scrolls, []);
    frames.shift()();
    assert.deepEqual(scrolls, [720]);
    await t.app.route();
    t.app.beginReading();
    assert.equal(frames.length, 0);
  }
});

test('a late font load cannot override manual scrolling or navigation', async () => {
  for (const action of ['scroll', 'navigate']) {
    const t = catalogReader();
    t.context.setTimeout = () => 0;
    t.context.sessionStorage.setItem('gwgz-resume', 'v01-01');
    t.app.applyHistory({ recent: [{ id: 'v01-01', at: Date.now(), title: '春秋', y: 820 }] });
    let loaded;
    t.context.document.fonts = { ready: new Promise(resolve => { loaded = resolve; }) };
    const scrolls = [];
    t.window.scrollTo = (x, y) => scrolls.push(y);
    Object.assign(t.app.state, { view: 'article', article: { id: 'v01-01', title: { s: '春秋' } } });
    t.app.beginReading();
    if (action === 'scroll') {
      t.window.scrollY = 200;
      t.window.listeners.scroll();
    } else {
      t.context.location.hash = '#/';
      await t.app.route();
    }
    loaded();
    await Promise.resolve();
    assert.deepEqual(scrolls, []);
  }
});

test('per-account progress keeps the signed-in reader\'s earlier marks and isolates other accounts', () => {
  const A = 'a'.repeat(32), B = 'b'.repeat(32);
  const shared = storage({ 'gwgz-session-v1': 'tok', 'gwgz-user-v1': A,
    'gwgz-progress-v2:learned:v01-01': '123', 'gwgz-progress-v2:learned:s005': '99' });
  assert.equal(reader(shared).app.state.progress.learned['v01-01'], 123);
  assert.equal(reader(shared).app.state.progress.learned['s005'], 99);
  shared.setItem('gwgz-user-v1', B);
  assert.equal(reader(shared).app.state.progress.learned['v01-01'], undefined);
  shared.removeItem('gwgz-session-v1');
  assert.equal(reader(shared).app.state.progress.learned['v01-01'], 123);
});

test('hub renders before the last book arrives, then shows its own progress', async () => {
  const t = catalogReader();
  const requests = [];
  let finish;
  const book = new Promise(resolve => { finish = resolve; });
  t.app.state.progress.last = 's001';
  t.app.state.progress.learned.s001 = 1;
  t.context.fetch = async path => {
    requests.push(path);
    return { ok: true, json: () => {
      if (path === 'data/shiji.json') return book;
      if (path === 'data/catalog.json') return t.app.state.catalog;
      return { books: [] };
    } };
  };
  await t.app.startBoot();
  const resume = () => t.get('main').children[0].children.find(el => el.className === 'resume');
  assert.equal(resume(), undefined);
  assert.deepEqual(requests, ['data/catalog.json', 'data/books.json', 'data/shiji.json']);
  finish({ volumes: [{ articles: [{ id: 's001', title: '五帝本纪' }, { id: 's002' }] }] });
  await new Promise(setImmediate);
  assert.equal(resume().href, '#/read/s001');
  assert.equal(resume().children[0].children[2].textContent, '史记 · 已读 1 / 2');
});

test('poem text is independent of notes and late notes cannot replace the next poem', async () => {
  const t = catalogReader();
  let finish;
  const delayed = new Promise(resolve => { finish = resolve; });
  const title = { s: '诗' };
  t.app.state.collections.tang = { title, pieces: ['one', 'two'].map(id => ({ id, title })) };
  t.context.fetch = async path => {
    if (path.endsWith('/two.notes.json')) throw new Error('notes offline');
    return { ok: true, json: () => path.endsWith('/one.notes.json') ? delayed : { lines: [] } };
  };
  t.context.location.hash = '#/tang/one';
  await t.app.route();
  assert.equal(t.context.rendered, 'piece:one');
  t.context.location.hash = '#/tang/two';
  await t.app.route();
  finish({ meta: { author: 'first' } });
  await new Promise(setImmediate);
  assert.equal(t.context.rendered, 'piece:two');
  assert.equal(t.app.state.notes, null);
});

test('catalog navigation supersedes a slow book and optional details can fail independently', async () => {
  const t = catalogReader();
  let finish;
  const book = new Promise(resolve => { finish = resolve; });
  t.context.fetch = async path => {
    if (path === 'data/zztj.json') return { ok: true, json: () => book };
    if (path.includes('v01-01')) return { ok: true, json: () => ({ id: 'v01-01', volume: 1 }) };
    if (path.endsWith('provenance.json')) return { ok: true, json: () => ({ pieces: {} }) };
    throw new Error('optional file offline');
  };
  t.context.location.hash = '#/zztj/1';
  const pending = t.app.route();
  t.context.location.hash = '#/read/v01-01';
  await t.app.route();
  finish({ volumes: [] });
  await pending;
  assert.equal(t.context.rendered, 'v01-01');
  assert.equal(t.app.state.view, 'article');
  assert.ok(t.app.state.provenance);
  assert.equal(t.app.state.glossSources, null);
});
