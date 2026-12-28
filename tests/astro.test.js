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
    'assets.js',
    'materials.js',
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
    const local =
      file === 'index.html'
        ? src
            .replace('<a href="https://www.solarsystemscope.com/textures/">Solar System Scope</a>', '')
            .replace('<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>', '')
        : src;
    assert.doesNotMatch(local, /(?:src=|href=|from\s*|import\s*\(?|url\s*\()\s*['"]?(?:https?:)?\/\//i);
  }
  assert.match(read('www/astro/index.html'), /\/shared\/three\/three.module.js/);
  assert.match(read('scripts/publish_homepage.py'), /'astro'\).rglob\('\*'\)/);
  assert.match(read('.github/workflows/publish-www.yml'), /www\/astro\/\*\*/);
});

test('Three.js 组件的相对导入路径完整', () => {
  const root = path.join(__dirname, '..', 'www', 'astro');
  const modules = new Set([path.join(root, 'app.js')]);
  for (const file of modules) {
    const source = fs.readFileSync(file, 'utf8');
    for (const match of source.matchAll(/^(?:import|export)\s*\{[^}]*\}\s*from\s*['"]([^'"]+)['"]/gm)) {
      if (match[1] === 'three') continue;
      assert.match(match[1], /^\.{1,2}\//);
      const target = path.resolve(path.dirname(file), match[1]);
      assert.ok(target.startsWith(root + path.sep));
      modules.add(target);
    }
  }
  for (const file of [
    'loaders/GLTFLoader',
    'postprocessing/UnrealBloomPass',
    'postprocessing/OutputPass',
  ]) {
    assert.ok(modules.has(path.join(root, 'vendor', file + '.js')), file);
  }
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

test('天文馆资源清单、大小和无内嵌图片的 glTF 2.0 网格', async () => {
  const { maps, models, modelFile, textureFile } = await import('../www/astro/assets.js');
  const base = path.join(__dirname, '..', 'www/astro');
  const files = [...maps.map(textureFile), ...models.map(modelFile)];
  for (const file of files) assert.ok(fs.statSync(path.join(base, file)).size, file);
  const root = path.join(base, 'assets');
  let total = 0,
    meshes = 0;
  for (const file of fs.readdirSync(root, { recursive: true })) {
    const absolute = path.join(root, file);
    const stat = fs.statSync(absolute);
    if (!stat.isFile()) continue;
    assert.ok(files.includes('./assets/' + file.split(path.sep).join('/')), file);
    total += stat.size;
    if (!file.endsWith('.glb')) continue;
    meshes += stat.size;
    const bytes = fs.readFileSync(absolute);
    assert.equal(bytes.toString('ascii', 0, 4), 'glTF', file);
    assert.equal(bytes.readUInt32LE(4), 2);
    assert.equal(bytes.readUInt32LE(8), bytes.length);
    assert.equal(bytes.toString('ascii', 16, 20), 'JSON');
    const end = 20 + bytes.readUInt32LE(12);
    const doc = JSON.parse(bytes.toString('utf8', 20, end));
    assert.equal(doc.asset.version, '2.0');
    assert.equal(bytes.toString('ascii', end + 4, end + 8), 'BIN\0');
    assert.equal(end + 8 + bytes.readUInt32LE(end), bytes.length);
    assert.equal(doc.buffers.length, 1);
    assert.equal(doc.buffers[0].uri, undefined);
    assert.ok(doc.buffers[0].byteLength <= bytes.length - end - 8);
    assert.ok(!doc.images?.length && !doc.textures?.length);
    assert.doesNotMatch(JSON.stringify(doc), /draco_mesh_compression|meshopt_compression/i);
    for (const v of doc.bufferViews) {
      assert.equal(v.buffer, 0);
      assert.ok((v.byteOffset || 0) + v.byteLength <= doc.buffers[0].byteLength);
    }
    // This loader binds one uncompressed, indexed triangle mesh per GLB.
    for (const a of doc.accessors) {
      const view = doc.bufferViews[a.bufferView];
      const componentSize = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
      const elementSize = componentSize * { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
      const end = (a.byteOffset || 0) + (a.count - 1) * (view.byteStride || elementSize) + elementSize;
      assert.ok(end <= view.byteLength, file);
    }
    assert.equal(doc.meshes.length, 1);
    assert.equal(doc.meshes[0].primitives.length, 1);
    const [primitive] = doc.meshes[0].primitives;
    assert.equal(primitive.mode ?? 4, 4);
    assert.equal(doc.accessors[primitive.indices].count % 3, 0);
    const attrs = primitive.attributes;
    for (const key of ['POSITION', 'NORMAL', 'TEXCOORD_0']) {
      assert.ok(doc.accessors[attrs[key]]?.count > 0, file + ' ' + key);
      assert.equal(doc.accessors[attrs[key]].count, doc.accessors[attrs.POSITION].count);
    }
    if (file.endsWith('nebula.glb')) assert.ok('COLOR_0' in attrs);
  }
  assert.ok(meshes < 4_000_000, meshes);
  assert.ok(total < 12_000_000, total);
});
