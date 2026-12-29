'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '../www/history');
const shared = path.resolve(root, '../shared');
const read = file => fs.readFileSync(file, 'utf8');
const files = fs.readdirSync(root, { recursive: true }).map(name => path.join(root, name))
  .filter(file => fs.statSync(file).isFile());
const data = import('../www/history/data/index.js');

test('中国朝代顺序、年代和史料标记', async () => {
  const { CHINA_DYNASTIES: eras, ALL_CARDS } = await data;
  assert.deepEqual(eras.map(e => e.name), [
    '三皇五帝', '夏', '商', '西周', '东周·春秋', '东周·战国', '秦', '西汉', '新', '东汉', '三国', '西晋',
    '东晋十六国', '南北朝', '隋', '唐', '五代十国', '北宋', '南宋', '元', '明', '清', '中华民国', '中华人民共和国',
  ]);
  assert.equal(eras[0].status, 'legend');
  assert.equal(eras[1].status, 'debated');
  for (const [i, era] of eras.entries()) {
    for (const key of ['years', 'capital', 'founder']) assert.ok(era[key]?.trim(), era.name + key);
    assert.ok(Array.isArray(era.keyEvents) && era.keyEvents.length, era.name);
    assert.ok(Number.isInteger(era.yearStart) && Number.isInteger(era.yearEnd), era.name);
    assert.ok(era.yearStart <= era.yearEnd && (!i || eras[i - 1].yearStart <= era.yearStart), era.name);
    const cards = ALL_CARDS.filter(c => c.track === 'china' &&
      era.yearsAgoEnd <= c.yearsAgo && c.yearsAgo <= era.yearsAgoStart);
    assert.ok(cards.length >= 3, era.name + ' 卡片数 ' + cards.length);
  }
});

test('五条时间线、展品、学科和小游戏齐全', async () => {
  const d = await data;
  assert.equal(d.TRACKS.length, 5);
  assert.equal(d.CHINA_DYNASTIES.length, 24);
  assert.equal(d.WORLD_ERAS.length, 13);
  assert.equal(d.ALL_CARDS.length, 401);
  assert.equal(Object.keys(d.CARD_MAP).length, d.ALL_CARDS.length);
  assert.equal(d.TURNING_POINTS.length, 13);
  assert.equal(d.HALLS.length, 12);
  assert.equal(d.HALLS.flatMap(h => h.exhibits).length, 52);
  assert.equal(d.DISCIPLINES.length, 13);
  for (const rounds of [d.WHICH_FIRST_PAIRS, d.SORT_CHALLENGES, d.QUIZ_QUESTIONS]) {
    assert.ok(Array.isArray(rounds) && rounds.length);
  }
});

test('卡片年代、层级、双层内容和关联条目有效', async () => {
  const { ALL_CARDS, CARD_MAP, ERA_MAP, DISCIPLINE_MAP, HALL_MAP, TRACKS } = await data;
  for (const c of ALL_CARDS) {
    assert.ok(c.id?.trim() && CARD_MAP[c.id] === c, c.id);
    assert.ok(TRACKS.some(t => t.id === c.track), c.id);
    assert.ok([1, 2, 3].includes(c.tier), c.id);
    assert.ok(Number.isFinite(c.yearsAgo) && c.yearsAgo >= 0 && c.yearsAgo <= 14e9, c.id);
    if (c.yearStart != null && c.yearEnd != null) assert.ok(c.yearStart <= c.yearEnd, c.id);
    for (const key of ['hook', 'oneLiner', 'kidStory', 'parentDetail']) {
      assert.ok(c[key]?.trim(), c.id + ' ' + key);
    }
    assert.ok(Array.isArray(c.bullets) && c.bullets.length >= 2 && c.bullets.every(b => b.trim()), c.id);
    assert.ok(Array.isArray(c.disciplines) && c.disciplines.length, c.id);
    for (const id of c.disciplines) assert.ok(Object.hasOwn(DISCIPLINE_MAP, id), c.id + ' ' + id);
    assert.ok(HALL_MAP[c.hallId]?.exhibits.some(e => e.id === c.exhibitId), c.id);
    assert.ok(Array.isArray(c.related) && c.related.length, c.id);
    for (const id of c.related) {
      assert.ok(id !== c.id && (Object.hasOwn(CARD_MAP, id) || Object.hasOwn(ERA_MAP, id)), c.id + ' ' + id);
    }
  }
});

test('人物和化石搜索优先命中对应卡片', async () => {
  const { searchTimeline } = await data;
  for (const [query, id] of Object.entries({
    王莽: 'wang_mang', 郑和: 'zhenghe_ship', 花拉子米: 'khwarizmi', 提塔利克鱼: 'land_colonization',
  })) assert.equal(searchTimeline(query)[0]?.id, id, query);
});

test('凯撒与西汉同时代', async () => {
  const { CARD_MAP, searchTimeline, getContemporaries } = await data;
  const caesar = CARD_MAP.caesar;
  assert.equal(searchTimeline('凯撒')[0], caesar);
  assert.equal(caesar.yearStart, -100);
  assert.equal(caesar.yearEnd, -44);
  assert.ok(getContemporaries(caesar.yearsAgo).byTrack.china.some(e => e.name === '西汉'));
});

const html = read(path.join(root, 'index.html'));
const mapText = html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1];
test('严格限制脚本来源，importmap 哈希匹配，所有资源均在本地', () => {
  const scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)];
  const hashes = scripts.map(([, code]) => "'sha256-" + createHash('sha256').update(code).digest('base64') + "'");
  const csp = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
  const directives = csp.split(';').map(s => s.trim());
  for (const rule of ["default-src 'self'", "script-src 'self' " + hashes.join(" ") + " 'wasm-unsafe-eval'", "object-src 'none'", "base-uri 'none'"]) {
    assert.ok(directives.includes(rule), rule);
  }
  // Attribution links navigate away from the page without loading remote assets.
  const credits = read(path.join(root, 'assets/CREDITS.md'));
  const models = [...credits.matchAll(/ — \[(.*?)\]\((https:\/\/sketchfab\.com\/.*?)\) by (.*?) — \[(.*?)\]\((.*?)\)/g)];
  assert.equal(models.length, 12);
  const link = (text, url) => `<a href="${url}" target="_blank" rel="noopener">${text}</a>`;
  const items = models.map(([, title, source, author, license, url]) =>
    `<li>${link(title, source)} — by ${author} — ${link(license, url)}</li>`);
  const list = html.match(/<ul id="sketchfab-credits">([\s\S]*?)<\/ul>/);
  assert.deepEqual(list[1].trim().split(/\s*\n\s*/), items);
  for (const file of [...files, path.join(shared, 'disciplines.js')]) {
    if (!/\.(html|js|css)$/.test(file)) continue;
    let code = file === path.join(root, 'index.html') ? html.replace(list[0], '') : read(file);
    if (file === path.join(root, 'data/dynasty-pages.js')) {
      code = code.replace(/"pageUrl": "https:\/\/commons\.wikimedia\.org\/wiki\/File:[^"]+"/g, '');
    }
    assert.doesNotMatch(code, /https?:\/\/|["'`(][ \t]*\/\//i, file);
  }
});

test('静态导入、动态导入和展厅模块均可解析', async () => {
  const { imports } = JSON.parse(mapText);
  function check(file, name) {
    const spec = imports[name] ?? name;
    assert.match(spec, /^(?:\.{1,2})?\//);
    const target = spec.startsWith('/') ? path.resolve(root, '..', '.' + spec) : path.resolve(path.dirname(file), spec);
    assert.ok([root, shared].some(dir => target.startsWith(dir + path.sep)), target);
    assert.ok(fs.statSync(target).isFile(), target);
  }
  for (const file of files.filter(f => f.endsWith('.js'))) {
    for (const [, name] of read(file).matchAll(/\b(?:from\s*|import\s*(?:\(\s*)?)['"]([^'"]+)['"]/g)) check(file, name);
  }
  for (const hall of (await data).HALLS) check(path.join(root, 'index.html'), hall.modulePath);
});

test('all scans are lazy hall assets with distinct source credits', async () => {
  const halls = new Set((await data).HALLS.map(h => path.resolve(root, h.modulePath)));
  const credits = read(path.join(root, 'assets/CREDITS.md'));
  const models = files.filter(file => file.endsWith('.glb'));
  assert.equal(models.length, 24);
  const referenced = new Set();
  for (const file of files.filter(f => /\.(html|js|css)$/.test(f))) {
    const code = read(file);
    if (!halls.has(file)) assert.doesNotMatch(code, /\.glb\b/, file);
    for (const [, name] of code.matchAll(/loadGLB\(\s*['"](\.\/assets\/models\/[^'"]+\.glb)['"]\s*\)/g)) {
      referenced.add(path.resolve(root, name));
    }
  }
  assert.deepEqual(referenced, new Set(models));
  const sketchfab = {
    'terracotta.glb': ['ca4082fc248641daa1c2b039e18ab8a3', 'CC BY 4.0'],
    'bo_bell.glb': ['fc83df984c3848d98138fd52fc368bc7', 'CC BY 4.0'],
    'ding.glb': ['af15e7980f9b4f718094fc2e16205d89', 'CC0'],
    'great_wall.glb': ['405928f2624742d18408896d26fc0d28', 'CC BY 4.0'],
    'giza_pyramid.glb': ['4a251113722f4d969b6cf2ca5f35c502', 'CC BY 4.0'],
    'parthenon.glb': ['d5cc54ccd57a4bdeb3c164a96c677b59', 'CC BY 4.0'],
    'colosseum.glb': ['4577eb4b21ac48ecba43e7944b4e1baf', 'CC BY 4.0'],
    'steam_engine.glb': ['36e57c231b6546b7bdd19bf4dba8063d', 'CC BY 4.0'],
    'stegosaurus.glb': ['dc6e1c748484449587b81426d41da6cb', 'CC BY 4.0'],
    'eye_cup.glb': ['495e835bbb214120958dbcd730f48fb5', 'CC BY 4.0'],
    'king_list.glb': ['c6265f2f00df486385e557c290ee60c2', 'CC BY 4.0'],
    'shabti.glb': ['37128a12fc4d4c5e842a872f4085664d', 'CC BY 4.0'],
  };
  const ids = new Set();
  for (const file of models) {
    const name = path.basename(file);
    const line = credits.split('\n').find(row => row.includes('`models/' + name + '`'));
    assert.ok(line, name);
    if (sketchfab[name]) {
      const [uid, license] = sketchfab[name];
      assert.ok(line.includes('https://sketchfab.com/3d-models/' + uid), name);
      assert.ok(line.includes('[' + license + ']'), name);
      continue;
    }
    if (name === 'saturn_v.glb') {
      assert.match(line, /NASA/);
      continue;
    }
    const id = line.match(/3d_package:([a-f0-9-]{36})\b/i)?.[1];
    assert.ok(id && !ids.has(id), name);
    ids.add(id);
  }
  assert.equal(ids.size, 11);
  assert.equal(ids.size, [...credits.matchAll(/3d_package:/g)].length);
});

test('boot loader follows explicit language, shared storage and storage denial', () => {
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  function boot(search, stored) {
    const rows = [...html.matchAll(/data-en="([^"]+)">([^<]+)/g)]
      .map(([, en, textContent]) => ({ dataset: { en }, textContent }));
    assert.equal(rows.length, 9); // Home, title, subtitle, progress and five facts.
    const loader = { querySelectorAll: () => rows, querySelector: () => ({ setAttribute() {} }) };
    const document = { documentElement: {}, getElementById: () => loader };
    require('node:vm').runInNewContext(script, {
      URLSearchParams, document, location: { search },
      localStorage: { getItem(key) { if (stored === null) throw Error(); return key === 'lucca-lang' && stored; } },
    });
    return rows.map(r => r.textContent).join(' ');
  }
  for (const text of [boot('', 'en'), boot('?lang=en', 'zh'), boot('?lang=en', null)]) {
    assert.match(text, /Lucca's River of Time From the Big Bang to Today/);
    assert.doesNotMatch(text, /\p{Script=Han}/u);
  }
  assert.match(boot('?lang=zh', 'en'), /时间长河/);
});

test('history assets stay within the page and model budgets', () => {
  let modelBytes = 0;
  let pageBytes = 0;
  for (const file of files) {
    const size = fs.statSync(file).size;
    if (file.endsWith('.glb')) {
      modelBytes += size;
      assert.ok(size > 0 && size <= 2_500_000, file);
    }
    // Include English data and lazy hall modules as an upper bound on the initial page.
    if (/\.(html|js|css)$/.test(file)) pageBytes += size;
  }
  assert.ok(modelBytes <= 40_000_000, String(modelBytes));
  assert.ok(pageBytes <= 1_200_000, String(pageBytes));
});

test('首页发布包含时间长河', () => {
  assert.match(read(path.resolve(root, '../../scripts/publish_homepage.py')), /'history'\).rglob\('\*'\)/);
  assert.match(read(path.resolve(root, '../../.github/workflows/publish-www.yml')), /www\/history\/\*\*/);
});

test('museum credits, language support and 3D timeline are present', () => {
  for (const file of ['assets/CREDITS.md', 'i18n.js', 'scenes/timeline-3d.js']) {
    assert.ok(read(path.join(root, file)).trim(), file);
  }
  assert.match(html, /id="lang-toggle"/);
  assert.doesNotMatch(html, /data\/en\//);
});

test('English covers every catalogue entry, exhibit and game without changing source data', async t => {
  const d = await data;
  const i = await import('../www/history/i18n.js');
  assert.equal(i.getLang(), 'zh');
  assert.equal(await i.ensureEnData(), undefined);
  assert.equal(i.localizeCard(d.CARD_MAP.caesar), d.CARD_MAP.caesar);
  const changes = [];
  const unsubscribe = i.onLangChange(lang => changes.push(lang));
  t.after(async () => { unsubscribe(); await i.setLang('zh'); });
  await i.setLang('en');
  const en = await i.ensureEnData();
  assert.equal(await i.ensureEnData(), en);
  assert.deepEqual(changes, ['en']);
  assert.equal(i.t('今天', 'Today'), 'Today');
  const noCJK = /[\p{Script=Han}\u3000-\u303f\uff00-\uffef]/u;
  function verify(row, keys) {
    for (const key of keys.split(' ')) {
      assert.ok(typeof row[key] === 'string' && row[key].trim(), row.id + ' ' + key);
    }
    assert.doesNotMatch(JSON.stringify(row), noCJK, row.id);
  }
  assert.deepEqual([d.CHINA_ENTRIES.length, d.WORLD_MODERN_ENTRIES.length, d.COSMOS_LIFE_ENTRIES.length], [170, 149, 82]);
  assert.deepEqual(Object.keys(en.cards).sort(), d.ALL_CARDS.map(c => c.id).sort());
  for (const c of d.ALL_CARDS) {
    const card = i.localizeCard(c);
    verify(card, 'name years hook oneLiner kidStory parentDetail');
    assert.equal(card.bullets.length, c.bullets.length, c.id);
    assert.ok(card.bullets.every(b => b.trim()), c.id);
    assert.equal(card.yearsAgo, c.yearsAgo);
    if (c.statusNote) verify(card, 'statusNote');
  }
  for (const e of d.ALL_ERAS) {
    const era = i.localizeEra(e);
    verify(era, 'name years hook whoSummary parentNote');
    verify(era, e.capitals ? 'capital capitals founder ending' : 'region');
    assert.equal(era.highlights.length, e.highlights.length);
    for (const h of era.highlights) verify(h, 'year title kid parent');
  }
  const exhibits = d.HALLS.flatMap(h => h.exhibits);
  assert.deepEqual(Object.keys(en.exhibits).sort(), exhibits.map(e => e.id).sort());
  for (const row of [...d.ALL_ERAS, ...d.TURNING_POINTS]) {
    assert.ok(d.HALL_MAP[row.hallId]?.exhibits.some(e => e.id === row.exhibitId), row.id);
  }
  for (const h of d.HALLS) {
    const hall = i.localizeHall(h);
    verify(hall, 'name subtitle years');
    assert.equal(hall.exhibits.length, h.exhibits.length);
    for (const exhibit of h.exhibits) {
      const e = i.localizeExhibit(exhibit);
      verify(e, 'name years hook answer kidLine parentDetail');
      if (exhibit.easterEggLabel) verify(e, 'easterEggLabel');
    }
  }
  for (const [rows, translate, fields] of [
    [d.TRACKS, i.localizeTrack, 'name'],
    [d.DISCIPLINES, i.localizeDiscipline, 'name shortName grade1Map hook whatItStudies howItChangedHistory todayUse'],
    [d.TURNING_POINTS, i.localizeTurningPoint, 'title years hook summary parentNote'],
    [d.MOMENT_PRESETS, i.localizeMoment, 'title'],
    [d.COSMIC_CALENDAR_EVENTS, i.localizeCalendarEvent, 'title label'],
    [d.DINOSAUR_SPECS, i.localizeDinosaur, 'name measure'],
    [d.SIZE_REFS, i.localizeSizeRef, 'name measure'],
    [d.MIGRATION_SITES, i.localizeMigrationSite, 'name note'],
  ]) for (const row of rows) verify(translate(row), fields);
  for (const [type, rounds, fields] of [
    ['pair', d.WHICH_FIRST_PAIRS, 'a b yearsA yearsB explain'],
    ['sort', d.SORT_CHALLENGES, 'title'],
    ['quiz', d.QUIZ_QUESTIONS, 'question explain'],
  ]) for (const row of rounds) {
    const game = i.localizeGameItem(type, row);
    verify(game, fields);
    assert.equal(game.answer, row.answer);
    if (row.items) {
      assert.deepEqual(game.items.map(x => x.yearsAgo), row.items.map(x => x.yearsAgo));
      for (const item of game.items) verify(item, 'label years');
    }
    if (row.options) {
      assert.equal(game.options.length, row.options.length);
      assert.ok(game.options.every(x => x.trim()));
    }
  }
  for (const [query, id] of [['凯撒', 'caesar'], ['Julius Caesar', 'caesar'], ['clay guards', 'terracotta'],
    ['Tang dynasty', 'tang'], ['Houmuwu Ding', 'bronze_ding']]) {
    assert.equal(d.searchTimeline(query)[0]?.id, id, query);
  }
  await i.setLang('zh');
  assert.equal(i.localizeCard(d.CARD_MAP.caesar).name, '凯撒');
  assert.equal(d.searchTimeline('clay guards')[0].id, 'terracotta');
});

test('six river bands partition the archive and contain 56 distinct highlights', async () => {
  const { bands, bandFor } = await import('../www/history/data/highlights.js');
  const { CARD_MAP, ALL_CARDS } = await data;
  assert.deepEqual(bands.map(b => b.ids.length), [4, 9, 9, 11, 10, 13]);
  const ids = new Set(bands.flatMap(b => b.ids));
  assert.equal(ids.size, 56);
  bands.forEach((band, i) => {
    for (const id of band.ids) assert.equal(bandFor(CARD_MAP[id].yearsAgo), i, id);
  });
  assert.ok(ALL_CARDS.every(c => bandFor(c.yearsAgo) >= 0));
  assert.equal(ALL_CARDS.filter(c => !ids.has(c.id)).length, 345);
  assert.equal(bands[0].ids[0], 'bigbang');
  assert.equal(bands.at(-1).ids.at(-1), 'ai');
});

const scale = import('../www/history/views/river-scale.js');

test('continuous river is monotone across linear and logarithmic boundaries', async () => {
  const { SEGMENTS, ageToU, yearToU, ERA_PRESETS } = await scale;
  assert.equal(SEGMENTS.length, 6);
  assert.equal(ageToU(14e9), 0);
  assert.equal(yearToU(2027), 1);
  let previous = 0;
  for (const { older, younger, u0, u1, log } of SEGMENTS) {
    assert.equal(previous, u0);
    assert.equal(ageToU(older), u0);
    for (let i = 1; i <= 1000; i++) {
      const u = ageToU(older - (older - younger) * i / 1000);
      assert.ok(previous < u && u <= 1);
      previous = u;
    }
    assert.equal(previous, u1);
    const mid = log ? Math.sqrt(older * younger) : (older + younger) / 2;
    assert.ok(Math.abs(ageToU(mid) - (u0 + u1) / 2) < 1e-12);
  }
  assert.deepEqual([-2070, -221, 1368, 2026].map(yearToU), [.38, .56, .82, 1]);
  const { bands } = await import('../www/history/data/highlights.js');
  const { CARD_MAP } = await data;
  bands.forEach(({ ids }, i) => {
    const { u0, u1 } = ERA_PRESETS[i];
    for (const id of ids) {
      const u = ageToU(CARD_MAP[id].yearsAgo);
      assert.ok(u0 <= u && u <= u1, id);
    }
  });
});

test('dynasty and world lanes are disjoint and both contain Caesar', async () => {
  const { packLanes, ageToU, ERA_PRESETS } = await scale;
  const { CHINA_DYNASTIES, WORLD_ERAS, CARD_MAP } = await data;
  const u = ageToU(CARD_MAP.caesar.yearsAgo);
  for (const [items, count, id] of [[CHINA_DYNASTIES, 24, 'han_w'], [WORLD_ERAS, 13, 'rome']]) {
    const rows = packLanes(items);
    assert.equal(rows.length, count);
    for (const a of rows) {
      assert.ok(a.u0 >= (id === 'han_w' ? ERA_PRESETS.dynasties.u0 : 0) && a.u0 < a.u1 && a.u1 <= 1);
      assert.ok(Number.isInteger(a.lane) && a.lane >= 0);
      if (id === 'han_w') assert.ok(a.lane < 2);
      for (const b of rows) {
        if (a !== b && a.lane === b.lane) assert.ok(a.u1 <= b.u0 || b.u1 <= a.u0, a.id + b.id);
      }
    }
    const span = rows.find(row => row.id === id);
    assert.ok(span.u0 < u && u < span.u1);
  }
});

test('all dynasty galleries have bilingual stories, portraits and valid exhibit links', async () => {
  const { CHINA_DYNASTIES, CARD_MAP, HALL_MAP } = await data;
  const { DYNASTY_PAGES: pages } = await import('../www/history/data/dynasty-pages.js');
  assert.deepEqual(Object.keys(pages), CHINA_DYNASTIES.map(d => d.id));
  function bilingual(row, keys) {
    for (const key of keys) {
      assert.ok(row[key]?.trim(), key);
      assert.ok(row[key+'En']?.trim(), key+'En');
      assert.doesNotMatch(row[key+'En'], /\p{Script=Han}/u);
    }
  }
  for (const { events, figures, artifacts } of Object.values(pages)) {
    assert.ok(events.length >= 4 && events.length <= 8);
    assert.ok(figures.length >= 3 && figures.length <= 6);
    assert.ok(artifacts.length >= 2 && artifacts.length <= 4);
    for (const event of events) {
      bilingual(event, ['year', 'title', 'summary']);
      if (event.cardId) assert.ok(CARD_MAP[event.cardId]);
    }
    for (const figure of figures) bilingual(figure, ['role', 'years']);
    for (const item of [...figures, ...artifacts]) {
      bilingual(item, ['name', 'blurb']);
      assert.ok(item.image || (item.illustrated === true && item.motif));
      if (item.hallId || item.exhibitId) {
        assert.ok(HALL_MAP[item.hallId]?.exhibits.some(e => e.id === item.exhibitId), item.name);
      }
    }
  }
  for (const file of ['views/dynasty-view.js', 'data/dynasty-pages.js']) {
    assert.doesNotMatch(read(path.join(root, file)), /\.glb/i);
  }
});

test('dynasty images, Commons metadata and published credits match exactly', async () => {
  const { DYNASTY_PAGES, DYNASTY_IMAGE_CREDITS: credits } = await import('../www/history/data/dynasty-pages.js');
  const used = new Set(Object.values(DYNASTY_PAGES).flatMap(p =>
    [...p.figures, ...p.artifacts].map(item => item.image).filter(Boolean)));
  const images = fs.readdirSync(path.join(root, 'assets/dynasties')).filter(f => f.endsWith('.webp'));
  assert.deepEqual([...used].map(k => k+'.webp').sort(), images.sort());
  assert.deepEqual([...used].sort(), Object.keys(credits).sort());
  const lines = read(path.join(root, 'assets/CREDITS.md')).split('\n');
  for (const key of used) {
    const line = lines.find(l => l.includes('dynasties/'+key+'.webp'));
    assert.match(credits[key].pageUrl, /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
    for (const field of ['title', 'artist', 'license', 'pageUrl']) {
      const value = credits[key][field];
      assert.ok(value?.trim() && line?.includes(value), key+' '+field);
    }
  }
});
