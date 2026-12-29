'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

test('首页恰有古文、英语、AI、天文、时间长河五张卡片', () => {
  const html = read('www/index.html');
  const cards = [...html.matchAll(/<a class="card [^"]+" href="([^"]+)".*?class="name">([^<]+)/g)];
  assert.deepEqual(
    cards.map((m) => [m[2], m[1]]),
    [
      ['古文', 'https://guwen.lucca.top/'],
      ['英语', 'https://en.lucca.top/'],
      ['AI', 'https://ai.lucca.top/'],
      ['天文', '/astro/index.html'],
      ['时间长河', '/history/index.html'],
    ],
  );
  assert.doesNotMatch(html, /href=["'][^"']*\/pinyin/);
});

test('天文馆的 3D 模块、样式与许可都在本地', () => {
  for (const file of [
    'index.html',
    'app.js',
    'boot.js',
    'loading.js',
    'solar.js',
    'ui.js',
    'gallery.js',
    'quiz.js',
    'moons.js',
    'orbit.js',
    'eclipses.js',
    'spacecraft.js',
    'explore.js',
    'landers.js',
    'parts.js',
    'observatories.js',
    'probes.js',
    'rockets.js',
    'universe.js',
    'assets.js',
    'materials.js',
    'atlas.css',
    'data.js',
    'models.js',
    'stellar.js',
    'famous.js',
    'view.js',
    'textures.js',
    'vendor/OrbitControls.js',
    'vendor/LICENSE',
  ]) {
    const src = read('www/astro/' + file);
    assert.ok(src.length > 100);
    assert.doesNotMatch(
      src,
      /(?:src=|href=|from\s*|import\s*\(?|url\s*\()\s*['"]?(?:https?:)?\/\//i,
    );
  }
  assert.match(read('www/astro/index.html'), /\/shared\/three\/three.module.js/);
  assert.match(read('scripts/publish_homepage.py'), /'astro'\).rglob\('\*'\)/);
  assert.match(read('.github/workflows/publish-www.yml'), /www\/astro\/\*\*/);
});

test('Three.js 组件的相对导入路径完整', () => {
  const root = path.join(__dirname, '..', 'www', 'astro');
  const modules = new Set([path.join(root, 'boot.js')]);
  for (const file of modules) {
    const source = fs.readFileSync(file, 'utf8');
    for (const match of source.matchAll(
      /(?:^(?:import|export)\s*(?:\{[^}]*\}|\* as \w+)\s*from\s*|\bimport\(\s*)['"]([^'"]+)['"]/gm,
    )) {
      if (match[1] === 'three') continue;
      assert.match(match[1], /^\.{1,2}\//);
      const target = path.resolve(path.dirname(file), match[1]);
      assert.ok(target.startsWith(root + path.sep));
      modules.add(target);
    }
  }
  assert.ok(modules.has(path.join(root, 'famous.js')));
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
  assert.ok(quiz.length >= 26);
  for (const [question, options, answer, note] of quiz) {
    assert.ok(question && note && Number.isInteger(answer) && options[answer]);
    assert.equal(new Set(options).size, 3);
  }
});

test('天文馆资源清单、大小和无内嵌图片的 glTF 2.0 网格', async () => {
  const { maps, models, modelFile, textureFile, surfaces, shapes } = await import(
    '../www/astro/assets.js'
  );
  const base = path.join(__dirname, '..', 'www/astro');
  const { bodies } = await import('../www/astro/data.js');
  assert.equal(surfaces.length, bodies.length);
  for (const key of surfaces) assert.ok(maps.includes(key), key);
  for (const [id, model] of [
    [11, 'ceres'],
    [13, 'vesta'],
    [14, 'haumea'],
    [16, 'halley'],
  ]) {
    assert.equal(shapes[id], model);
    assert.ok(models.includes(model));
  }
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
      const end =
        (a.byteOffset || 0) + (a.count - 1) * (view.byteStride || elementSize) + elementSize;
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
    if (/haumea|halley|vesta/.test(file)) {
      const pos = doc.accessors[attrs.POSITION];
      const [x, y, z] = pos.max.map((n, i) => n - pos.min[i]);
      assert.ok(pos.count > 1000 && bytes.length <= 180000, file);
      const ratios = file.includes('haumea')
        ? [0.5, 0.78]
        : file.includes('halley')
          ? [0.53, 0.53]
          : [0.85, 0.96];
      assert.ok(Math.abs(y / x - ratios[0]) < 0.04 && Math.abs(z / x - ratios[1]) < 0.04, file);
    }
    if (file.endsWith('nebula.glb')) assert.ok('COLOR_0' in attrs);
  }
  assert.ok(meshes < 4_000_000, meshes);
  assert.ok(total < 12_000_000, total);
});

test('小天体、卫星、矮行星与两座带区观察台', async () => {
  const { bodies, moons, dwarfs, belts } = await import('../www/astro/data.js');
  for (const b of [...bodies, ...Object.values(moons).flat()]) {
    assert.ok(b.radius > 0, b.name);
    assert.equal(b.diameter, 2 * b.radius, b.name);
  }
  assert.deepEqual(
    dwarfs.map((i) => bodies[i].name),
    ['冥王星', '谷神星', '阋神星', '妊神星', '鸟神星'],
  );
  assert.deepEqual(
    [11, 13, 14, 15, 16].map((i) => [bodies[i].name, bodies[i].radius, bodies[i].au]),
    [
      ['谷神星', 469.7, 2.77],
      ['灶神星', 262.7, 2.36],
      ['妊神星', 780, 43.1],
      ['鸟神星', 715, 45.8],
      ['哈雷彗星', 5.5, 17.85],
    ],
  );
  assert.match(bodies[11].facts.join(''), /奥卡托.*碳酸钠/);
  assert.match(bodies[13].facts.join(''), /Rheasilvia/);
  assert.equal(moons[14].length, 2);
  assert.match(bodies[14].spin, /3\.9/);
  assert.match(bodies[15].facts.join(''), /甲烷冰/);
  const comet = bodies[16];
  assert.deepEqual([comet.perihelion, comet.aphelion, comet.period], [0.586, 35.1, 75.5]);
  assert.match(comet.facts.join(''), /离子尾.*尘埃尾.*2061/);
  for (const [key, inner, outer, width, ids] of [
    ['main', 2.2, 3.2, 1, [11, 13]],
    ['kuiper', 30, 50, 20, [9, 14, 15, 12]],
  ]) {
    const belt = belts[key];
    assert.deepEqual(
      [belt.inner, belt.outer, belt.width, belt.members],
      [inner, outer, width, ids],
    );
  }
  for (const [au, ratio] of belts.main.gaps) {
    const [p, q] = ratio.split('∶').map(Number);
    assert.ok(Math.abs((bodies[5].au / au) ** 1.5 - p / q) < 0.02);
  }
  assert.match(belts.kuiper.facts.join(''), /3∶2/);
});

test('名星与星座的成员、轨道与四级等比例尺', async () => {
  const { famousStars: stars, systems, scales } = await import('../www/astro/data.js');
  for (const obj of Object.values(stars)) {
    assert.ok(obj.radius > 0 && obj.ratio && Number.isFinite(obj.distance), obj.name);
    assert.equal(obj.diameter, 2 * obj.radius);
  }
  for (const [key, period, radii] of [
    ['alpha', 79.9, [851000, 600000, 107000, 6500]],
    ['sirius', 50.1, [1190000, 5840]],
    ['betelgeuse', undefined, [530000000]],
  ]) {
    const sys = systems[key];
    assert.deepEqual(
      sys.members.map((k) => stars[k].radius),
      radii,
    );
    assert.equal(sys.period, period);
    assert.ok(sys.constellation[0] && sys.constellation[1]);
  }
  assert.deepEqual(
    [stars.proxima.distance, stars.siriusB.distance, stars.betelgeuse.distance],
    [4.24, 8.6, 548],
  );
  assert.deepEqual(scales, [
    ['earth', 'jupiter', 'proxima', 'sun'],
    ['sun', 'siriusA', 'arcturus'],
    ['arcturus', 'betelgeuse'],
    ['betelgeuse', 'stephenson218'],
  ]);
  for (const step of scales)
    for (const [i, k] of step.entries())
      if (i) assert.ok(stars[k].radius > stars[step[i - 1]].radius);
});

test('恒星一生、三种史瓦西视界与银河尺度一致', async () => {
  const { stars, tracks, blackHoles, galaxy, ladder } = await import('../www/astro/data.js');
  assert.equal(stars.length, 13);
  for (const id of [...tracks.flat(), 11]) {
    assert.match(stars[id].radius, /km|光年/);
    assert.match(stars[id].diameter, /km|光年/);
  }
  assert.deepEqual(
    blackHoles.map((b) => [b.id, b.mass, b.radius, b.diameter, b.distance]),
    [
      ['stellar', 10, 29.5, 59, null],
      ['sgr', 4300000, 12700000, 25400000, 26000],
      ['m87', 6500000000, 19200000000, 38400000000, 55000000],
    ],
  );
  for (const b of blackHoles) {
    assert.ok(b.comparison && Math.abs(b.radius / b.mass - 2.953) < 0.01);
  }
  assert.equal(blackHoles[2].radiusAU, 128);
  assert.equal(blackHoles[2].diameterAU, 256);
  assert.deepEqual(
    blackHoles.map((b) => !!b.jets),
    [false, false, true],
  );
  assert.match(galaxy[0].title, /430 万/);
  assert.match(galaxy[0].radius, /1,270 万/);
  assert.match(galaxy[0].diameter, /2,540 万/);
  for (const card of [...galaxy, ...ladder]) {
    assert.match(card.radius, /光年|km|AU/, card.name);
    assert.match(card.diameter, /光年|km|AU/, card.name);
  }
  for (const rung of ladder) assert.ok(rung.au > 0);
  assert.equal(ladder.at(-1).diameter, '930 亿光年');
});

test('进阶题的每个场景都有对应的观测对象', async () => {
  const {
    quiz,
    systems,
    bodies,
    belts,
    stars,
    moonByKey,
    nebulae,
    constellations,
    explorationScenes,
  } = await import('../www/astro/data.js');
  const scenes = new Set(quiz.map((q) => q[4]));
  for (const key of [
    'ganymede',
    'io',
    'europa',
    'enceladus',
    'oort',
    'voyager',
    'lunar',
    'annular',
    'dipper',
    'orion',
    'stephenson218',
    'trappist',
    'crab',
    'pillars',
    'laniakea',
    'timeline',
    'jwst',
  ])
    assert.ok(scenes.has(key), key);
  for (const key of ['alpha', 'sirius', 'main', 'kuiper', 'm87', 11, 13, 14, 16])
    assert.ok(scenes.has(key));
  for (const key of scenes)
    assert.ok(
      bodies[key] ||
        systems[key] ||
        explorationScenes.includes(key) ||
        belts[key] ||
        moonByKey[key] ||
        nebulae[key] ||
        constellations[key] ||
        [
          'g',
          'm87',
          'oort',
          'voyager',
          'lunar',
          'annular',
          'stephenson218',
          'trappist',
          'laniakea',
          'timeline',
          'jwst',
        ].includes(key) ||
        (/^s\d+$/.test(key) && stars[key.slice(1)]),
      String(key),
    );
  assert.equal(new Set(quiz.map((q) => q[0])).size, quiz.length);
});

test('人类探索宇宙的望远镜、空间站和火箭参数', async () => {
  const { telescopes, stations, rockets, personHeight } = await import('../www/astro/data.js');
  const { hubble, jwst, csst, fast } = telescopes;
  assert.deepEqual(
    [csst, hubble, jwst, fast].map((t) => t.diameter),
    [2, 2.4, 6.5, 500],
  );
  assert.deepEqual(
    [hubble.launch, hubble.length, hubble.width, hubble.altitude],
    [1990, 13.2, 4.2, 540],
  );
  assert.deepEqual(hubble.bands, ['可见光', '紫外', '近红外']);
  assert.match(hubble.note, /超深场.*创生之柱.*膨胀/);
  assert.deepEqual(
    [jwst.launch, jwst.segments, jwst.layers, jwst.shield, jwst.distance],
    [2021, 18, 5, '21 m × 14 m', 1500000],
  );
  assert.deepEqual(jwst.bands, ['红外']);
  assert.deepEqual(
    [csst.status, csst.launch, csst.altitude, csst.length, csst.fieldRatio],
    ['计划发射（待发射）', undefined, 400, 14, 300],
  );
  assert.match(csst.note, /计划.*共轨.*对接.*维护/);
  assert.doesNotMatch(JSON.stringify(csst), /已发射|已升空|已入轨/);
  assert.deepEqual([fast.completed, fast.illuminated, fast.bands], [2016, 300, ['射电']]);
  assert.match(fast.note, /贵州.*900/);
  assert.deepEqual(stations.tiangong.modules, ['天和核心舱', '问天实验舱', '梦天实验舱']);
  assert.deepEqual(stations.tiangong.ships, ['神舟载人飞船', '天舟货运飞船']);
  assert.deepEqual(
    Object.values(stations).map((s) => [s.launch, s.altitude, s.orbits, s.length, s.span]),
    [
      [2021, 400, 16, 37, 55],
      [1998, 400, 16, 73, 109],
    ],
  );
  assert.match(stations.tiangong.crew, /3.*6/);
  assert.match(stations.iss.crew, /6–7/);
  assert.deepEqual(
    Object.values(rockets).map((r) => [r.height, r.diameter, r.mass, r.leo]),
    [
      [57, 5, 867, 25],
      [110.6, 10.1, 2970, 140],
    ],
  );
  assert.deepEqual(
    [rockets.cz5.boosterDiameter, rockets.cz5.boosters, rockets.saturn5.engines, personHeight],
    [3.35, 4, 5, 1.75],
  );
});

test('月球、火星与深空任务的时间、样品和探索题', async () => {
  const { missions: m, samples, quiz } = await import('../www/astro/data.js');
  assert.deepEqual(
    ['apollo11', 'change4', 'tianwen1', 'perseverance'].map((k) => [
      m[k].launch,
      m[k].landing,
      m[k].site,
    ]),
    [
      ['1969 年 7 月', '1969 年 7 月', '月球 · 静海'],
      ['2018 年 12 月', '2019 年 1 月', '月背 · 冯·卡门撞击坑'],
      ['2020 年 7 月', '2021 年 5 月', '火星 · 乌托邦平原'],
      ['2020 年 7 月', '2021 年 2 月', '火星 · 耶泽罗陨石坑'],
    ],
  );
  assert.match(m.change4.note, /首次.*背面.*地月 L2.*鹊桥/);
  assert.deepEqual(
    Object.values(samples).map((s) => [s.year, s.site, s.grams]),
    [
      [2020, '月球正面', 1731],
      [2024, '月球背面南极-艾特肯盆地', 1935.3],
    ],
  );
  assert.equal(m.perseverance.flights, 72);
  assert.deepEqual(
    [m.newhorizons.launch, m.newhorizons.dish, m.newhorizons.minimumAU],
    ['2006 年', 2.1, 60],
  );
  assert.match(m.newhorizons.facts.flat().join(''), /冥王星2015.*Arrokoth2019/);
  assert.deepEqual([m.cassini.launch, m.cassini.dish], ['1997 年', 4]);
  assert.match(m.cassini.note, /土卫二.*土卫六.*惠更斯.*2017/);
  assert.deepEqual(
    [m.parker.launch, m.parker.shield, m.parker.perihelion, m.parker.speed],
    ['2018 年', 2.3, 6100000, 692000],
  );
  assert.deepEqual([m.voyager.launch, m.voyager.minimumAU], ['1977 年', 166]);
  const expected = {
    hubble: '2.4 米',
    fast: '无线电波',
    tiangong: '天和、问天、梦天',
    apollo11: '1969 年',
    change4: '鹊桥中继星',
    change6: '嫦娥六号',
    tianwen1: '祝融号',
    perseverance: '用旋翼飞行',
    parker: '热防护盾',
    newhorizons: '冥王星',
    cassini: '土星',
    rockets: '土星五号',
    csst: '巡天',
    iss: '把多余的热量送入太空',
  };
  for (const [key, answer] of Object.entries(expected))
    assert.ok(
      quiz.some(([, options, correct, , scene]) => key === scene && options[correct] === answer),
      key,
    );
});

test('距离阶梯的参考长度、光时与近景入口', async () => {
  const { locations, lightSeconds, AU, explorationScenes } = await import('../www/astro/data.js');
  assert.equal(AU, 149597870.7);
  assert.deepEqual(
    locations.map((s) => s.km),
    [400, 384400, 1500000, 6100000, 1.52 * AU, 9.58 * AU, 60 * AU, 166 * AU],
  );
  assert.equal(locations[0].maxKm, 540);
  assert.match(locations[0].note, /计划发射（待发射）/);
  assert.match(locations[3].distance, /太阳表面/);
  assert.match(locations[5].note, /2017.*坠入/);
  assert.deepEqual(
    locations.map((s) => +lightSeconds(s.km).toPrecision(3)),
    [0.00133, 1.28, 5, 20.3, 758, 4780, 29900, 82800],
  );
  assert.deepEqual(
    locations.map((s) => s.targets),
    [
      ['tiangong', 'iss', 'hubble', 'csst'],
      ['apollo11', 'change4', 'change5', 'change6'],
      ['jwst'],
      ['parker'],
      ['tianwen1', 'perseverance'],
      ['cassini'],
      ['newhorizons'],
      ['voyager'],
    ],
  );
  for (const id of locations.flatMap((s) => s.targets))
    assert.ok(explorationScenes.includes(id), id);
});

test('离线策略允许本地模块和指定的 import map', () => {
  const html = read('www/astro/index.html');
  const hash = require('node:crypto')
    .createHash('sha256')
    .update(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1])
    .digest('base64');
  assert.ok(html.includes("script-src 'self' 'sha256-" + hash + "'"));
  assert.match(html, /default-src 'self'/);
  assert.match(html, /object-src 'none'/);
  assert.match(html, /base-uri 'none'/);
  const policy = html.match(/Content-Security-Policy" content="([^"]+)"/)[1];
  for (const rule of policy.split(';'))
    for (const source of rule.trim().split(/\s+/).slice(1))
      assert.ok(
        ["'self'", "'none'", "'unsafe-inline'", "'sha256-" + hash + "'"].includes(source),
        source,
      );
  for (const f of fs.readdirSync(path.join(__dirname, '../www/astro'))) {
    if (/\.(html|css|js)$/.test(f)) assert.doesNotMatch(read('www/astro/' + f), /https?:\/\//, f);
  }
});
test('八个卫星系的平均半径、轨道和地貌', async () => {
  const { moons, bodies, moonByKey } = await import('../www/astro/data.js');
  const { models, maps } = await import('../www/astro/assets.js');
  assert.ok(models.includes('phobos'));
  for (const name of [
    'io',
    'europa',
    'ganymede',
    'callisto',
    'moon',
    'moon_normal',
    'charon',
    'titan',
  ])
    assert.ok(maps.includes(name));
  const systems = {
    3: { moon: 1737.5 },
    4: { phobos: 11.1, deimos: 6.2 },
    5: { io: 1821.6, europa: 1560.8, ganymede: 2634.1, callisto: 2410.3 },
    6: { titan: 2574.7, enceladus: 252.1 },
    7: { titania: 788.4, miranda: 235.8 },
    8: { triton: 1353.4 },
    9: { charon: 606 },
    14: { hiiaka: 160, namaka: 85 },
  };
  assert.equal(Object.keys(moonByKey).length, 15);
  for (const [host, list] of Object.entries(systems)) {
    assert.deepEqual(Object.fromEntries(moons[host].map((m) => [m.key, m.radius])), list);
    for (const m of moons[host]) {
      assert.equal(m.host, +host);
      assert.equal(moonByKey[m.key], m);
      assert.equal(m.diameter, 2 * m.radius);
      assert.ok(
        m.period > 0 && m.distance > bodies[host].radius + m.radius && m.facts[0].length > 15,
      );
    }
  }
  for (const [key, fact] of Object.entries({
    phobos: '斯蒂克尼',
    io: '潮汐',
    europa: '咸水',
    ganymede: '磁场',
    titan: '甲烷',
    enceladus: '水冰',
    miranda: '断崖',
    triton: '逆行',
    charon: '共同质心',
  }))
    assert.ok(moonByKey[key].facts.join('').includes(fact));
});

test('哈雷彗星轨道的焦点、轨道面、逆行与开普勒方程', async () => {
  const { halleyPosition, eccentricAnomaly } = await import('../www/astro/orbit.js');
  const { bodies } = await import('../www/astro/data.js');
  const { perihelion: q, aphelion: Q, inclination } = bodies[16];
  const e = (Q - q) / (Q + q);
  assert.equal(+e.toFixed(3), 0.967);
  assert.ok(q < bodies[2].au && Q > bodies[8].au);
  const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, a + ' ≠ ' + b);
  close(halleyPosition(0)[0], q);
  close(halleyPosition(Math.PI)[0], -Q);
  for (let i = -100; i <= 100; i++) {
    const M = (i * Math.PI) / 100,
      E = eccentricAnomaly(M);
    close(E - e * Math.sin(E), M);
    const [x, y, z] = halleyPosition(E);
    close(Math.hypot(x, y, z) + Math.hypot(x + Q - q, y, z), Q + q);
    close(
      y * Math.cos((inclination * Math.PI) / 180) + z * Math.sin((inclination * Math.PI) / 180),
      0,
    );
  }
  assert.ok(halleyPosition(0.001)[2] > 0);
});

test('边界、星座、深空与宇宙演化的尺度', async () => {
  const { oort, voyager, constellations, famousStars, nebulae, ladder, timeline, observatories } =
    await import('../www/astro/data.js');
  assert.deepEqual([oort.inner, oort.outer, oort.diameter], [2000, 100000, 200000]);
  assert.equal(+(oort.diameter / 63241).toFixed(2), 3.16);
  assert.deepEqual(
    [voyager.boom, voyager.dish, voyager.heliopause, voyager.minimumAU],
    [13, 3.7, 121, 166],
  );
  const { dipper, orion, summer } = constellations;
  const [dubhe, merak] = dipper.stars,
    polaris = dipper.stars[7];
  assert.equal(polaris.distance, 433);
  for (const axis of ['x', 'y'])
    assert.ok(Math.abs(polaris[axis] - dubhe[axis] - 5 * (dubhe[axis] - merak[axis])) < 1e-8);
  assert.deepEqual(
    summer.stars.map((s) => s.distance),
    [25, 16.7, 2600],
  );
  assert.equal(orion.stars.find((s) => s.name === 'M42').diameter, 24);
  for (const chart of Object.values(constellations)) {
    for (const index of chart.paths.flat()) assert.ok(chart.stars[index]);
    for (const s of chart.stars)
      assert.ok(s.distance > 0 && s.radius > 0 && s.radius * 2 === s.diameter);
  }
  assert.equal(famousStars.stephenson218.diameter, 3e9);
  assert.equal(nebulae.crab.diameter, 11);
  assert.match(nebulae.crab.note, /1054.*北宋.*30/);
  assert.match(nebulae.pillars.height, /4–5/);
  assert.deepEqual(
    ladder.slice(-4).map((r) => r.au / 63241),
    [1e7, 5.2e8, 2e9, 93e9],
  );
  assert.deepEqual(
    timeline.map((e) => e.time),
    ['0', '38 万年', '2 亿年', '约 130 亿年前', '约 46 亿年前', '138 亿年'],
  );
  assert.equal(observatories.jwst.distance, 1500000);
  assert.deepEqual(observatories.stations.craft, [
    ['天宫', 37, 55],
    ['国际空间站', 73, 109],
  ]);
});
test('TRAPPIST-1 的七颗类地行星按距离排列，半径与地球倍数相符', async () => {
  const { trappist, bodies } = await import('../www/astro/data.js');
  assert.equal(trappist.radius, 84180);
  assert.equal(trappist.diameter, 168360);
  assert.equal(trappist.planets.map((p) => p.key).join(''), 'bcdefgh');
  assert.equal(
    trappist.planets
      .filter((p) => p.habitable)
      .map((p) => p.key)
      .join(''),
    'efg',
  );
  for (const [i, p] of trappist.planets.entries()) {
    assert.equal(Math.round(bodies[3].radius * p.ratio), p.radius);
    assert.equal(p.diameter, 2 * p.radius);
    if (i)
      assert.ok(p.period > trappist.planets[i - 1].period && p.au > trappist.planets[i - 1].au);
  }
});

// Exercise the actual Three scene builders without a GPU. Only the browser
// canvas and image decoding are replaced. GLBs still go through GLTFLoader.
test('逐题创建 Three 场景，核对韦布分段镜、本影锥、火卫一网格与黑洞程序', async (t) => {
  const { registerHooks } = require('node:module');
  const { pathToFileURL } = require('node:url');
  const base = path.join(__dirname, '../www/astro');
  const three = pathToFileURL(path.join(base, '../shared/three/three.module.js')).href;
  const hooks = registerHooks({
    resolve(spec, context, next) {
      return spec === 'three' ? { url: three, shortCircuit: true } : next(spec, context);
    },
  });
  const ctx = {
    createRadialGradient: () => ({ addColorStop() {} }),
    fillRect() {},
    putImageData() {},
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
  };
  const el = {
    style: {},
    classList: { add() {} },
    addEventListener() {},
    append() {},
    replaceChildren() {},
    getContext: (id) => (id === '2d' ? ctx : null),
  };
  el.parentElement = el;
  const globals = {
    document: { querySelector: () => el, createElement: () => ({ ...el }) },
    location: { search: '' },
    ResizeObserver: class {
      observe() {}
    },
    matchMedia: () => ({ matches: true }),
  };
  for (const [key, value] of Object.entries(globals)) globalThis[key] = value;
  t.after(() => {
    hooks.deregister();
    for (const k of Object.keys(globals)) delete globalThis[k];
  });
  const T = await import(three);
  t.mock.method(T.TextureLoader.prototype, 'load', function (file, done) {
    const texture = new T.Texture();
    texture.image = {};
    done(texture);
    return texture;
  });
  const { GLTFLoader } = await import('../www/astro/vendor/loaders/GLTFLoader.js');
  t.mock.method(GLTFLoader.prototype, 'loadAsync', function (file) {
    const bytes = fs.readFileSync(path.join(base, file));
    return this.parseAsync(Uint8Array.from(bytes).buffer, '');
  });
  const view = await import('../www/astro/view.js');
  const { quizScene } = await import('../www/astro/quiz.js');
  const { quiz, moonByKey, moons, explorationScenes, stations } = await import(
    '../www/astro/data.js'
  );
  const { detail, earthSystem } = await import('../www/astro/models.js');
  const { moonCloseup } = await import('../www/astro/moons.js');
  const { solarPreview } = await import('../www/astro/eclipses.js');
  const objects = () => {
    const all = [];
    view.world.traverse((o) => all.push(o));
    return all;
  };
  const settle = async () => {
    await new Promise((resolve) => setImmediate(resolve));
  };
  const { spacecraft } = await import('../www/astro/spacecraft.js');
  const counts = {
    hubble: { 'primary-mirror': 1, 'aperture-door': 1, 'solar-panel': 2, 'high-gain-dish': 2 },
    jwst: { 'solar-panel': 1, 'primary-segment': 18, 'sunshield-layer': 5 },
    csst: { 'primary-mirror': 1, 'docking-ring': 1, 'solar-panel': 2 },
    fast: { 'feed-cabin': 1, 'support-tower': 6, reflector: 1 },
    tiangong: Object.fromEntries(
      [...stations.tiangong.modules, ...stations.tiangong.ships].map((key) => [key, 1]),
    ),
    iss: { 'array-pair': 8, radiator: 4 },
    apollo11: { 'landing-leg': 4, 'ascent-stage': 1 },
    change4: { 'landing-leg': 4, wheel: 6, queqiao: 1 },
    change5: { 'sample-ascent': 1 },
    change6: { 'sample-ascent': 1 },
    tianwen1: { wheel: 6, 'solar-panel': 4 },
    perseverance: { wheel: 6, ingenuity: 1, RTG: 1 },
    newhorizons: { LORRI: 1, RTG: 1 },
    cassini: { huygens: 1, RTG: 3, magnetometer: 1 },
    parker: { TPS: 1, 'solar-panel': 2 },
    rockets: { 'F-1': 5, booster: 4, human: 1, 'height-guide': 3 },
  };
  const size = (name) =>
    new T.Box3().setFromObject(view.world.getObjectByName(name), true).getSize(view.vec());
  for (const scene of new Set([...quiz.map((q) => q[4]), ...explorationScenes])) {
    const previous = view.world;
    quizScene(scene);
    await settle();
    assert.notEqual(view.world, previous, scene);
    assert.ok(
      objects().some((o) => o.geometry?.attributes.position?.count > 0),
      String(scene),
    );
    if (scene === 'jwst') {
      assert.equal(
        objects().filter(
          (o) => o.name === 'primary-segment' && o.geometry.parameters.radialSegments === 6,
        ).length,
        18,
      );
      assert.equal(objects().filter((o) => o.name === 'sunshield-layer').length, 5);
    }
    if (scene === 'm87') {
      const fragment = objects().find((o) => o.material?.uniforms?.plasma).material.fragmentShader;
      assert.match(fragment, /acceleration\(u\)/);
      assert.match(fragment, /skyLight\(cos\(angle\)/);
      assert.doesNotMatch(fragment, /abs\(impact-critical\)/);
    }
    if (!explorationScenes.includes(scene)) continue;
    const all = objects();
    assert.ok(
      all.some((o) => o.material?.isMeshStandardMaterial),
      scene,
    );
    for (const [name, n] of Object.entries(counts[scene] || {}))
      assert.equal(all.filter((o) => o.name === name).length, n, scene + ' / ' + name);
    if (scene === 'rockets') {
      for (const [name, height] of [
        ['cz5', 57],
        ['saturn5', 110.6],
        ['human', 1.75],
      ])
        assert.ok(Math.abs(size(name).y - height) < 0.05, name + ' ' + size(name).y);
    }
  }
  spacecraft('stations');
  const tg = view.world.getObjectByName('tiangong'),
    iss = view.world.getObjectByName('iss');
  assert.deepEqual(tg.scale.toArray(), [1, 1, 1]);
  assert.deepEqual(tg.scale, iss.scale);
  assert.equal(tg.position.z, iss.position.z);
  assert.ok(tg.position.x + 27.5 < iss.position.x - 54.5);
  for (const key of ['tiangong', 'iss'])
    assert.ok(Math.abs(size(key).x - stations[key].span) < 1, key + ' ' + size(key).x);
  for (const host of Object.keys(moons)) {
    const toggle = detail(+host);
    await settle();
    assert.ok(objects().filter((o) => o.isLine).length >= moons[host].length);
    toggle(false);
    toggle(true);
  }
  for (const m of Object.values(moonByKey)) {
    moonCloseup(m);
    await settle();
    assert.ok(
      objects().some((o) => o.isMesh && o.geometry.attributes.position?.count > 1000),
      m.key,
    );
  }
  const preview = {
    ...ctx,
    translate() {},
    save() {},
    restore() {},
    beginPath() {},
    arc() {},
    stroke() {},
    moveTo() {},
    lineTo() {},
    rotate() {},
    clearRect() {},
    fill() {},
  };
  for (const annular of [false, true]) {
    earthSystem({ mode: 'solar', angle: 0, annular }, null, () => {});
    const cones = objects().filter(
      (o) => o.geometry?.type === 'CylinderGeometry' && o.material.isShaderMaterial,
    );
    assert.equal(cones.length, annular ? 3 : 2);
    assert.ok(cones.every((c) => c.material.transparent));
    assert.match(solarPreview(preview, 0, annular), annular ? /金环/ : /日冕/);
    assert.equal(solarPreview(preview, 30, annular), '太阳');
  }
});
