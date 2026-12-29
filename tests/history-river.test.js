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
  const { CHINA_DYNASTIES: eras } = await data;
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
  }
});

test('五条时间线、展品、学科和小游戏齐全', async () => {
  const d = await data;
  assert.equal(d.TRACKS.length, 5);
  assert.equal(d.WORLD_ERAS.length, 13);
  assert.ok(d.ALL_CARDS.length >= 120);
  assert.equal(Object.keys(d.CARD_MAP).length, d.ALL_CARDS.length);
  assert.equal(d.TURNING_POINTS.length, 13);
  assert.equal(d.HALLS.length, 12);
  assert.equal(d.HALLS.flatMap(h => h.exhibits).length, 46);
  assert.equal(d.DISCIPLINES.length, 13);
  for (const rounds of [d.WHICH_FIRST_PAIRS, d.SORT_CHALLENGES, d.QUIZ_QUESTIONS]) {
    assert.ok(Array.isArray(rounds) && rounds.length);
  }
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
  const hash = createHash('sha256').update(mapText).digest('base64');
  const csp = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
  const directives = csp.split(';').map(s => s.trim());
  for (const rule of ["default-src 'self'", "script-src 'self' 'sha256-" + hash + "'", "object-src 'none'", "base-uri 'none'"]) {
    assert.ok(directives.includes(rule), rule);
  }
  for (const file of [...files, path.join(shared, 'disciplines.js')]) {
    if (/\.(html|js|css)$/.test(file)) assert.doesNotMatch(read(file), /https?:\/\/|["'`(][ \t]*\/\//i, file);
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

test('时间长河和单个模型符合体积预算', () => {
  let bytes = 0;
  for (const file of files) {
    const size = fs.statSync(file).size;
    bytes += size;
    if (file.endsWith('.glb')) assert.ok(size < 250000, file);
  }
  assert.ok(bytes < 3000000, String(bytes));
});

test('首页发布包含时间长河', () => {
  assert.match(read(path.resolve(root, '../../scripts/publish_homepage.py')), /'history'\).rglob\('\*'\)/);
  assert.match(read(path.resolve(root, '../../.github/workflows/publish-www.yml')), /www\/history\/\*\*/);
});
