'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

test('首页恰有古文、英语、AI、天文四张卡片', () => {
  const html = read('www/index.html');
  const cards = [...html.matchAll(/<a class="card [^"]+" href="([^"]+)".*?class="name">([^<]+)/g)];
  assert.deepEqual(
    cards.map((m) => [m[2], m[1]]),
    [
      ['古文', 'https://guwen.lucca.top/'],
      ['英语', 'https://en.lucca.top/'],
      ['AI', 'https://ai.lucca.top/'],
      ['天文', '/astro/index.html'],
    ],
  );
  assert.doesNotMatch(html, /href=["'][^"']*\/pinyin/);
});

test('天文馆的 3D 模块、样式与许可都在本地', () => {
  for (const file of [
    'index.html',
    'app.js',
    'atlas.css',
    'data.js',
    'models.js',
    'stellar.js',
    'view.js',
    'textures.js',
    'vendor/OrbitControls.js',
    'vendor/LICENSE',
  ]) {
    const src = read('www/astro/' + file);
    assert.ok(src.length > 100);
    assert.doesNotMatch(src, /(?:src=|href=|from\s*|import\s*\(?|url\s*\()\s*['"]?(?:https?:)?\/\//i);
  }
  assert.match(read('www/astro/index.html'), /\/shared\/three\/three.module.js/);
  assert.match(read('scripts/publish_homepage.py'), /'astro'\).rglob\('\*'\)/);
  assert.match(read('.github/workflows/publish-www.yml'), /www\/astro\/\*\*/);
});

test('行星、月相和题库数据', async () => {
  const { bodies, planets, moonPhase, quiz } = await import('../www/astro/data.js');
  assert.deepEqual(
    planets.map((b) => b.name),
    ['水星', '金星', '地球', '火星', '木星', '土星', '天王星', '海王星'],
  );
  for (const [i, b] of planets.entries()) {
    assert.ok(b.au > bodies[i].au);
    assert.ok(b.mass > 0 && b.density > 0);
    assert.ok(b.eccentricity > 0 && b.eccentricity < 1);
    assert.ok(b.inclination >= 0 && b.inclination <= 7);
    assert.ok(Math.abs(b.period / b.au ** 1.5 - 1) < 0.01);
  }
  assert.equal(bodies[3].diameter, 12742);
  assert.equal(bodies[3].au, 1);
  assert.equal(bodies[7].tilt, 97.8);
  assert.equal(bodies[9].name, '冥王星');
  assert.equal(bodies[12].name, '阋神星');
  assert.equal(bodies[5].density, 1.326);
  assert.equal(bodies[3].mass, 5.97);
  assert.deepEqual([1, 4, 8, 12, 15, 19, 23, 27].map(moonPhase), [
    '新月',
    '蛾眉月',
    '上弦月',
    '盈凸月',
    '满月',
    '亏凸月',
    '下弦月',
    '残月',
  ]);
  assert.ok(quiz.length >= 12);
  for (const [question, options, answer, note] of quiz) {
    assert.ok(question && note && Number.isInteger(answer) && options[answer]);
    assert.equal(new Set(options).size, 3);
  }
});
