import { english, tr } from './i18n.js';
import {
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
  backTo,
  player,
  dataCard,
  dimensions,
} from './ui.js';
import { solar } from './solar.js';
import { modules, visit, sceneReady } from './loading.js';
import {
  bodies,
  moonByKey,
  oort,
  voyager,
  constellations,
  nebulae,
  planets,
  moons,
  dwarfs,
  belts,
  systems,
  scales,
  famousStars,
  blackHoles,
  regions,
  stars,
  tracks,
  galaxy,
  quiz,
  explorationScenes,
  lunarDays,
  moonPhase,
} from './data.js';
import { reset, zoom, rad, matchBody } from './view.js';
import { surface, colors, beginScene, endFrame } from './textures.js';

const steps = ['solar', 'stars', 'famous', 'galaxy', 'moon', 'quiz'];
let tab, mode, selected, selectedMoon, go;
const sim = {
  play: true,
  speed: 1,
  planets: true,
  dwarfs: false,
  comet: false,
  main: true,
  edge: false,
  oort: false,
  kuiper: true,
  orbits: true,
  labels: true,
};
const mw = { play: true, labels: true };
const moon = { play: false, mode: 'phase', angle: 90 };
let massive = false,
  stage = 2,
  ending = 10,
  selectedHole = blackHoles[0];
function clear() {
  for (const el of [aside, modes, extra, controls, $('#trail')]) el.replaceChildren();
  if (tab !== 'solar') backTo(tr('太阳系'), () => setTab('solar'));
  layout.hidden = false;
  layout.className = '';
  $('#inset').hidden = true;
  $('#stamp').innerHTML = '';
}
function revealScene() {
  if (innerWidth <= 800 || layout.getBoundingClientRect().top < 0)
    layout.scrollIntoView({ block: 'start' });
}
function structure(id) {
  const layers = !id
    ? [tr('光球'), tr('对流区'), tr('辐射区'), tr('核心')]
    : [5, 6].includes(id)
      ? [tr('云层与大气'), tr('分子氢和氦'), tr('金属氢层'), tr('岩冰混合核')]
      : [7, 8].includes(id)
        ? [tr('氢氦大气'), tr('富水、氨和甲烷的深层'), tr('岩质核')]
        : dwarfs.includes(id)
          ? [tr('冰与岩石外壳'), tr('富冰层'), tr('岩质内核')]
          : id === 3
            ? [tr('地壳'), tr('地幔'), tr('液态外核'), tr('固态内核')]
            : [tr('岩石外壳'), tr('地幔'), tr('金属核')];
  const palette = [7, 8, ...dwarfs].includes(id)
    ? ['#417c92', '#83beca', '#895942']
    : [colors[id], '#b2623d', '#ed9e4c', '#ffe198'];
  return `<section class="structure"><h3>${tr('内部结构')} <small>${tr('由外向内 · 示意')}</small></h3>
    <div><svg viewBox="0 0 110 110" aria-hidden="true">
    <defs><radialGradient id="shade" cx=".35" cy=".24" r=".8"><stop stop-color="white" stop-opacity=".42"/><stop offset=".55" stop-color="white" stop-opacity="0"/><stop offset="1" stop-color="#311a12" stop-opacity=".56"/></radialGradient></defs>
    ${layers.map((_, i) => `<circle cx="55" cy="55" r="${[52, 44, 27, 13][i]}" fill="${palette[i]}" stroke="#fff7e6" stroke-width=".8"/>`).join('')}
    <path d="M55 3A52 52 0 1 0 107 55H55Z" fill="${colors[id]}"/>
    <circle cx="55" cy="55" r="52" fill="url(#shade)"/></svg>
    <ol>${layers.map((name, i) => `<li style="--tone:${palette[i]}">${name}</li>`).join('')}</ol></div></section>`;
}
function sizeSummary(parent, objects) {
  for (const obj of objects) dataCard(row(parent, 'summary'), obj.name, dimensions(obj), []);
}
function distanceKm(au, digits) {
  const n = +(au * 1.496).toPrecision(digits);
  return english ? largeNumber(n * 1e8) + ' km' : n + tr(' 亿公里');
}
function bodyCard(id) {
  const b = bodies[id],
    t = Math.round(b.au * 499);
  const time =
    (t >= 3600 ? Math.floor(t / 3600) + tr(' 小时 ') : '') +
    Math.floor((t % 3600) / 60) +
    tr(' 分 ') +
    (t % 60) +
    tr(' 秒');
  const pairs = dimensions(b, id === 16 ? tr('彗核平均') : tr('平均'));
  if (b.equator) pairs.push([tr('赤道直径'), fmt(b.equator) + ' km']);
  if (b.mass != null) {
    const [mass, power] = b.mass.toExponential().split('e');
    pairs.push([tr('质量'), mass + ' × 10<sup>' + (+power + 24) + '</sup> kg']);
  }
  if (b.density != null) pairs.push([tr('平均密度'), b.density.toFixed(3) + ' g/cm³']);
  if (id === 16)
    pairs.push(
      [tr('近日点'), b.perihelion + ' AU'],
      [tr('远日点'), b.aphelion + ' AU'],
      [tr('彗尾长度'), tr('可达数千万公里')],
    );
  if (id)
    pairs.push(
      [tr('平均距日'), b.au + ' AU · ' + distanceKm(b.au, 4)],
      [tr('光行时间'), time],
      [
        id === 10 ? tr('绕地周期') : tr('绕日周期'),
        id === 10
          ? tr('27.3 天')
          : id === 16
            ? tr('约 75–76 年')
            : b.period < 1
              ? Math.round(b.period * 365.25) + tr(' 天')
              : (english && b.period === 1 ? '1 year' : b.period + tr(' 年')),
      ],
    );
  else pairs.push([tr('平均距日'), tr('0 AU · 光的起点')], [tr('绕银心周期'), tr('约 2.3 亿年')]);
  if (id)
    pairs.push(
      [id === 10 ? tr('绕地偏心率') : tr('轨道偏心率'), b.eccentricity.toFixed(id === 11 ? 4 : 3)],
      [tr('轨道倾角'), b.inclination + '°'],
    );
  pairs.push(
    [tr('自转周期'), b.spin],
    [tr('轴倾角'), b.tilt == null ? tr('尚未确定') : b.tilt + '°'],
    [id ? tr('已知卫星') : tr('行星'), id ? b.moons + (english || id === 6 ? '' : tr(' 颗')) : b.moons],
    [tr('温度'), id === 16 ? b.temp : b.temp + tr(' ℃')],
  );
  dataCard(aside, b.name + (dwarfs.includes(id) ? tr(' · 矮行星') : ''), pairs, b.facts);
  if (id !== 16) aside.querySelector('dl').insertAdjacentHTML('afterend', structure(id));
  if (moons[id] && mode !== 'compare') {
    const chips = row(aside, 'row moon-chips');
    for (const m of moons[id])
      button(chips, m.name.split('（')[0] + ' ↗', () => moonPage(m), false, 'moon-' + m.key);
    aside.querySelector('h2').after(chips);
  }
}
function moonPage(m) {
  return visit(['moons'], () => showMoon(m));
}
function showMoon(m) {
  clear();
  selected = m.host;
  mode = 'satellite';
  selectedMoon = m.key;
  backTo(bodies[m.host].name, () => solarPage('detail'), 'back-host');
  button($('#trail'), tr('← 返回太阳系'), () => solarPage(), false, 'back');
  resetButton();
  stamp(m.name.split('（')[0] + tr(' · 卫星近景'));
  const ratio = (ref) => +(m.radius / bodies[ref].radius).toPrecision(4) + tr(' 倍');
  dataCard(
    aside,
    m.name,
    [
      ...dimensions(m).slice(0, 2),
      [tr('地球大小比'), ratio(3)],
      [tr('月球大小比'), ratio(10)],
      [tr('距母星距离'), fmt(m.distance) + ' km'],
      [tr('公转周期'), m.period + tr(' 天')],
    ],
    m.facts,
  );
  const strip = row(controls);
  for (const sibling of moons[m.host])
    button(
      strip,
      sibling.name.split('（')[0],
      () => moonPage(sibling),
      m === sibling,
      'moon-' + sibling.key,
    );
  row(controls, 'note').textContent =
    tr('距离从母星中心量起。大小比按平均直径计算，地形与喷流为示意。');
  const polarView = modules.moons.moonCloseup(m);
  if (polarView) {
    let lakes = false;
    const toggle = button(
      strip,
      tr('穿过烟霾看甲烷湖'),
      () => {
        lakes = !lakes;
        polarView(lakes);
        stamp(lakes ? tr('土卫六 · 极区湖泊示意') : tr('土卫六 · 卫星近景'));
        toggle.textContent = lakes ? tr('← 返回大气层') : tr('穿过烟霾看甲烷湖');
        toggle.setAttribute('aria-pressed', lakes);
      },
      false,
      'titan-lakes',
    );
  }
  revealScene();
}
function showRegion(data) {
  aside.innerHTML =
    '<h2>' + data[0] + '</h2><strong>' + data[1] + '</strong><p>' + data[2] + '</p>';
}
function thumbnail(id) {
  return `<i class="planet p${id}" style="--tone:${colors[id]};--tile:${(id * 100) / (bodies.length - 1)}%"></i>`;
}
function solarMenu() {
  aside.innerHTML = '<h2>' + icon('list') + tr('结构导航</h2>');
  const items = [
    [tr('中心恒星与彗星'), 0, 16],
    [tr('内太阳系 · 岩质行星与月球'), 1, 2, 3, 10, 4],
    [tr('主小行星带'), 'main', ...belts.main.members],
    [tr('外太阳系 · 巨行星'), 5, 6, 7, 8],
    [tr('柯伊伯带与矮行星'), 'kuiper', ...belts.kuiper.members],
    [tr('太阳系边界'), 'edge', 'cloud'],
  ];
  for (const [heading, ...ids] of items) {
    const group = row(aside, 'navgroup');
    group.innerHTML = '<h3>' + heading + '</h3>';
    const r = row(group);
    ids.forEach((id) => {
      const b = bodies[id];
      const thumb = b ? thumbnail(id) : `<i class="planet ${id}"></i>`;
      button(r, thumb + (b ? b.name : regions[id][0]), () => inspect(id), false, 'body-' + id);
    });
  }
}
function inspect(id) {
  return visit([], () => showBody(id));
}
function showBody(id) {
  selected = id;
  if (belts[id]) return beltPage(id);
  if (id === 'edge') return frontier(id);
  if (id === 'cloud') return frontier('oort');
  if (mode === 'overview' && typeof id === 'number' && id !== 0 && id !== 10) {
    const layer = id === 16 ? 'comet' : id > 8 ? 'dwarfs' : 'planets';
    if (!sim[layer]) {
      sim[layer] = true;
      if (layer === 'comet') solarPage();
      else {
        $('[data-testid="layer-' + layer + '"]').checked = true;
        go('layers');
      }
    }
  }
  if (mode === 'overview' && id === 10) return moonPage(moonByKey.moon);
  if (mode === 'compare') {
    if (id > 8 && id !== 10) sim[id === 16 ? 'comet' : 'dwarfs'] = true;
    go(id);
    bodyCard(id);
    backTo(tr('全部天体'), () => solarPage('compare'));
  } else {
    go(id);
    bodyCard(id);
    backTo(tr('结构导航'), () =>
      visit([], () => {
        reset();
        solarMenu();
        $('#trail').replaceChildren();
      }),
    );
    aside.querySelector('h2').after(
      button(aside, tr('3D 观察台 →'), () => solarPage('detail'), true, 'detail'),
    );
  }
  revealScene();
}
function frontier(id) {
  return visit([id === 'voyager' ? 'spacecraft' : 'models'], () => showFrontier(id));
}
function showFrontier(id) {
  clear();
  mode = id;
  backTo(tr('太阳系'), () => solarPage());
  resetButton();
  if (id === 'oort') {
    modules.models.outer('cloud');
    stamp(tr('奥尔特云 · Oort Cloud'));
    dataCard(
      aside,
      tr('奥尔特云'),
      [
        [tr('内半径'), tr('约 ') + fmt(oort.inner) + ' AU'],
        [tr('外半径'), tr('约 ') + fmt(oort.outer) + ' AU'],
        [tr('外直径'), tr('约 ') + fmt(oort.diameter) + ' AU'],
        [tr('外直径换算'), tr('约 3.16 光年')],
      ],
      [
        tr('长周期彗星从天空各个方向飞来。天文学家推测，太阳系外面可能包着一层巨大的冰天体球壳。'),
        tr('附近恒星的引力偶尔会改变冰天体的轨道，让它落向太阳。'),
      ],
    );
    controls.textContent = tr('转动球壳，找找中央扁平的柯伊伯带。内太阳系已放大，距离大幅压缩。');
  } else if (id === 'edge') {
    modules.models.outer(id);
    stamp(regions[id][0] + tr(' · 概念图'));
    controls.textContent = tr('边界位置和厚度为示意。拖动观察三维形状。');
    showRegion(regions[id]);
  } else {
    modules.spacecraft.spacecraft('voyager');
    stamp(tr('旅行者 1 号 · Voyager 1'));
    dataCard(
      aside,
      voyager.name,
      [
        [tr('天线直径'), voyager.dish + ' m'],
        [tr('磁强计伸杆'), voyager.boom + ' m'],
        [tr('穿越太阳风层顶'), tr('约 ') + voyager.heliopause + ' AU'],
        [tr('距太阳'), tr('超过 ') + voyager.minimumAU + ' AU'],
        [tr('单程光行时间'), tr('超过 23 小时')],
      ],
      [
        tr('1977 年出发，飞越木星和土星后，旅行者 1 号在 2012 年进入星际空间。它是离地球最远的人造物体。'),
        tr('核电池把放射性衰变产生的热量转成电。金唱片里还保存着来自地球的问候。'),
      ],
    );
    controls.textContent =
      tr('点选部件名称拉近镜头。转到天线背面，找一找金唱片。部件大小与朝向为示意。');
  }
  revealScene();
}
function beltPage(id) {
  return visit(['models'], () => showBelt(id));
}
function showBelt(id) {
  clear();
  mode = id;
  const belt = belts[id],
    state = { play: true };
  backTo(tr('太阳系'), () => solarPage());
  player(modes, state);
  resetButton();
  stamp(belt.name + tr(' · 近景漫游'));
  const distance = (au) => au + tr(' AU · 约 ') + distanceKm(au, 2);
  dataCard(
    aside,
    belt.name,
    [
      [tr('内半径'), distance(belt.inner)],
      [tr('外半径'), distance(belt.outer)],
      [tr('带宽'), distance(belt.width)],
      [tr('外直径'), distance(2 * belt.outer)],
    ],
    belt.facts,
  );
  const visitBody = (key) => {
    selected = key;
    sim.dwarfs = true;
    solarPage('detail', id);
  };
  const fly = modules.models.observatory(id, state, visitBody);
  const r = row(controls);
  button(r, tr('进入带内漫游'), () => fly('ride'), false, 'ride').className = 'primary';
  button(r, tr('全景'), reset);
  for (const key of belt.members) {
    button(r, bodies[key].name, () => fly(key), false, 'follow-' + key);
    button(
      aside,
      bodies[key].name + tr(' · 3D 观察台 →'),
      () => visitBody(key),
      false,
      'detail-' + key,
    );
  }
  row(controls, 'note').textContent = tr('点选名称进入观察台。天体已放大，带宽、轨道和间距为示意。');
  revealScene();
}
function solarPage(page = 'overview', fromBelt) {
  const keys = ['compare', 'detail'].includes(page) ? ['models'] : [];
  return visit(keys, () => showSolar(page, fromBelt));
}
function showSolar(page, fromBelt) {
  const transition =
    page === 'detail' || (mode === 'detail' && page === 'overview') ? matchBody(selected) : null;
  clear();
  mode = page;
  if (mode === 'detail') {
    backTo(tr('太阳系'), () => solarPage());
    if (fromBelt) {
      backTo(belts[fromBelt].name, () => beltPage(fromBelt), 'back-belt');
      button($('#trail'), tr('← 返回太阳系'), () => solarPage(), false, 'back');
    }
    stamp(bodies[selected].name + tr(' · 3D 观察台'));
    const toggleDetail = modules.models.detail(selected, moonPage);
    transition?.();
    bodyCard(selected);
    controls.textContent =
      tr('拖动可从两极观察。') +
      (bodies[selected].tilt == null ? '' : tr(' 自转轴倾角约 ') + bodies[selected].tilt + tr('°。'));
    if (moons[selected]) {
      let show = true;
      const toggle = button(
        modes,
        tr('隐藏卫星'),
        () => {
          show = !show;
          toggleDetail(show);
          toggle.textContent = show ? tr('隐藏卫星') : tr('显示卫星');
          toggle.setAttribute('aria-pressed', show);
        },
        false,
        'toggle-moons',
      );
      toggle.setAttribute('aria-pressed', 'true');
      controls.textContent =
        (selected === 5 ? tr('四大伽利略卫星 · ') : '') +
        tr('点选卫星名称进入近景。卫星大小、间距和时间已缩放。');
    }
    if (selected === 16)
      controls.textContent =
        tr('初始视角下太阳在左下方。蓝色离子尾沿太阳风伸展，金色尘埃尾逐渐弯曲。点选彗核近观，彗尾已大幅缩短。');
    if (selected === 2) {
      let clouds = true;
      const toggle = button(
        controls,
        tr('穿过云层看地表'),
        () => {
          clouds = !clouds;
          toggleDetail(clouds);
          toggle.textContent = clouds ? tr('穿过云层看地表') : tr('← 返回云顶');
          stamp(clouds ? tr('金星 · 3D 观察台') : tr('金星 · 地表示意'));
        },
        false,
        'venus-surface',
      );
    }
    resetButton();
    revealScene();
    return;
  }
  for (const [key, title, svg] of [
    ['overview', tr('太阳系全景'), 'solar'],
    ['compare', tr('3D 大小比一比'), 'size'],
    ['ruler', tr('距日距离标尺'), 'ruler'],
  ])
    button(modes, icon(svg) + title, () => solarPage(key), page === key, key);
  if (page !== 'overview') backTo(tr('太阳系全景'), () => solarPage());
  if (page === 'ruler') {
    ruler();
    return;
  }
  if (page === 'compare') {
    resetButton();
    layout.className = 'compare';
    stamp(tr('平均直径 · 等比例'));
    go = modules.models.compare(inspect);
    const list = () => {
      aside.innerHTML = tr('<h2>平均半径 / 直径 <small>km</small></h2>');
      for (const { id, name, radius, diameter } of [...bodies].sort(
        (a, b) => b.diameter - a.diameter,
      ))
        button(
          aside,
          `${thumbnail(id)}${name}<small>${fmt(radius)} / ${fmt(diameter)}</small>`,
          () => inspect(id),
        ).className = 'diameter';
    };
    list();
    const presets = row(controls);
    button(presets, tr('全部天体'), () => {
      reset();
      list();
    });
    button(presets, tr('四颗巨行星'), () => go(6, true), false, 'giants');
    button(presets, tr('四颗岩质行星'), () => go(2, true), false, 'rocky');
    button(presets, tr('月球与矮行星'), () => go(10, true), false, 'dwarfs');
    button(presets, tr('鸟神星与小天体'), () => go(15, true), false, 'small');
    row(controls, 'note').textContent =
      tr('球体按真实直径排列，间隔已拉开，小圆圈标记过小的天体。点选名称放大。太阳直径约为地球的 109 倍。');
    return;
  }
  solarMenu();
  stamp(sim.comet ? tr('轨道等距 · 天体已放大') : tr('距离与大小不成比例'));
  button(modes, tr('奥尔特云'), () => frontier('oort'), false, 'belt-oort');
  button(modes, tr('旅行者 1 号'), () => frontier('voyager'), false, 'voyager');
  resetButton();
  go = solar(sim, inspect);
  transition?.();
  const r = row(controls);
  const paintPlay = player(r, sim);
  if (sim.comet)
    for (const [key, title] of [
      ['perihelion', tr('近日点')],
      ['aphelion', tr('远日点')],
    ])
      button(
        r,
        title,
        () => {
          go(key);
          paintPlay();
        },
        false,
        key,
      );
  const speed = slider(
    r,
    'speed',
    tr('速度'),
    0.25,
    8,
    sim.speed,
    (v) => {
      sim.speed = v;
      out.textContent = v + '×';
    },
    0.25,
  );
  const out = document.createElement('output');
  speed.after(out);
  out.textContent = sim.speed + '×';
  const checks = row(controls, 'row layers');
  for (const [k, title] of Object.entries({
    planets: tr('八大行星'),
    dwarfs: tr('矮行星与小天体'),
    comet: tr('哈雷彗星'),
    orbits: tr('轨道线'),
    main: tr('小行星带'),
    kuiper: tr('柯伊伯带'),
    edge: tr('太阳风层顶'),
    oort: tr('奥尔特云'),
    labels: tr('名称标签'),
  })) {
    const l = document.createElement('label');
    l.innerHTML =
      '<input type="checkbox" data-testid="' +
      (['planets', 'dwarfs', 'comet'].includes(k) ? 'layer-' + k : k) +
      '">' +
      title;
    checks.append(l);
    l.firstChild.checked = sim[k];
    l.firstChild.onchange = (e) => {
      sim[k] = e.target.checked;
      if (k === 'comet') return solarPage();
      if (k === 'dwarfs' && sim[k]) go('layers');
      if (!sim[k] && ['planets', 'dwarfs'].includes(k)) reset();
      if (k === 'edge') go(k);
      if (k === 'oort') {
        go(k);
        scaleNote.hidden = !sim.oort;
      }
    };
  }
  if (sim.comet)
    row(controls, 'note').textContent =
      tr('哈雷彗星沿青色轨道逆行，倾角 162.3°。近日点 0.586 AU，在金星轨道内，远日点 35.1 AU，超过海王星。行星轨道按平均距离画成圆形。');
  const scaleNote = row(controls, 'note');
  scaleNote.textContent =
    tr('奥尔特云是推测中的冰天体球壳，约 2,000 至 100,000 AU。图中距离大幅压缩。');
  scaleNote.hidden = !sim.oort;
  if (sim.oort || sim.edge) go('oort');
}
function hideStage() {
  layout.hidden = true;
  beginScene();
  requestAnimationFrame(() => {
    if (layout.hidden) endFrame();
  });
}
function ruler() {
  hideStage();
  const card = row(extra, 'panel ruler');
  card.innerHTML =
    tr('<h2>距日距离标尺 (AU)</h2><p>1 天文单位（AU）约为 1.496 亿公里。对数标尺每大格扩大 10 倍。</p>');
  const switches = row(card),
    plot = row(card, 'plot');
  const points = [
    ...planets.map((b) => [b.name, b.au]),
    ...Object.values(belts).map((b) => [b.name, b.inner, b.outer]),
    [tr('太阳风层顶'), 120],
    [tr('奥尔特云'), 2000, 100000],
    [tr('比邻星'), 268000],
  ].sort((a, b) => a[1] - b[1]);
  function draw(log) {
    switches.replaceChildren();
    plot.replaceChildren();
    for (const [v, t] of [
      [true, tr('对数')],
      [false, tr('线性')],
    ])
      button(switches, t, () => draw(v), v === log, v ? 'log' : 'linear');
    const scale = (x) => (log ? ((Math.log10(x) + 1) / 7) * 100 : x / 3000);
    const ticks = log ? [0.1, 1, 10, 100, 1000, 10000, 100000, 1e6] : [0, 1e5, 2e5, 3e5];
    const axis = row(plot, 'axis');
    for (const x of ticks) {
      let tick = x;
      if (x >= 1e4) {
        if (!english) tick = x / 1e4 + tr('万');
        else tick = x === 1e6 ? '1M' : x / 1000 + 'k';
      }
      axis.innerHTML += '<small style="left:' + scale(x) + '%">' + tick + '</small>';
    }
    for (const [name, x, y] of points) {
      const r = row(plot, 'measure');
      const body = planets.find((b) => b.name === name);
      r.innerHTML =
        '<b>' +
        (body ? thumbnail(body.id) : '') +
        name +
        '</b><div><i style="left:' +
        scale(x) +
        '%;width:' +
        (y ? scale(y) - scale(x) : 0) +
        '%"></i></div><span>' +
        (english ? fmt(x) : x) +
        (y ? '–' + (english ? fmt(y) : y) : '') +
        ' AU</span>';
    }
  }
  draw(true);
  row(card, 'note').textContent =
    tr('比邻星距太阳约 4.24 光年。试试线性标尺，看看八大行星挤在多小的范围内。');
}
function largeNumber(n) {
  if (english) {
    if (n >= 1e9) return fmt(n / 1e9) + ' billion';
    if (n >= 1e6) return fmt(n / 1e6) + ' million';
    return fmt(n);
  }
  return n >= 1e8 ? fmt(n / 1e8) + tr(' 亿') : n >= 1e4 ? fmt(n / 1e4) + tr(' 万') : fmt(n);
}
function blackHolePanel(parent, state) {
  const selector = row(parent, 'selector');
  selector.setAttribute('role', 'group');
  selector.setAttribute('aria-label', tr('黑洞三尺度对比'));
  const toggle = button(
    parent,
    tr('海王星轨道对比'),
    () => {
      state.guide = !state.guide;
      paint();
    },
    false,
    'neptune-guide',
  );
  const legend = row(parent, 'note');
  function paint() {
    const hole = state.hole;
    const km = (value, au) => tr('约 ') + largeNumber(value) + ' km' + (au ? ' ≈ ' + au + ' AU' : '');
    const diameter = km(hole.diameter, hole.diameterAU);
    stamp(
      hole.name.replace(tr(' 超大质量黑洞'), '') +
        tr(' · 视界直径 ') +
        largeNumber(hole.diameter) +
        ' km',
    );
    dataCard(
      aside,
      hole.name,
      [
        [tr('质量'), (hole.distance ? tr('约 ') : '') + largeNumber(hole.mass) + tr(' 倍太阳质量')],
        [tr('视界半径'), km(hole.radius, hole.radiusAU)],
        [tr('视界直径'), diameter],
        [
          tr('距地球'),
          hole.distance ? tr('约 ') + largeNumber(hole.distance) + tr(' 光年') : tr('示例模型，无固定距离'),
        ],
      ],
      [
        hole.comparison,
        stars[11].note,
        tr('按无自转黑洞的史瓦西半径估算。引力使黑洞的影子看起来比视界大。三个模型分别缩放，喷流与盘的颜色为示意。'),
      ],
    );
    Array.from(selector.children).forEach((el, i) => {
      el.classList.toggle('active', blackHoles[i] === hole);
      el.setAttribute('aria-pressed', blackHoles[i] === hole);
    });
    toggle.hidden = !hole.jets;
    toggle.classList.toggle('active', state.guide);
    toggle.setAttribute('aria-pressed', state.guide);
    legend.hidden = !hole.jets || !state.guide;
    legend.textContent =
      tr('正面比例尺 · 蓝圈为海王星轨道（30 AU），金圈为视界（128 AU）。两圈只表示大小。');
  }
  blackHoles.forEach((hole, i) =>
    button(
      selector,
      [tr('恒星级黑洞'), tr('人马座 A*'), 'M87*'][i],
      () => {
        selectedHole = state.hole = hole;
        paint();
      },
      false,
      'bh-' + hole.id,
    ),
  );
  paint();
}
function famousPage(mode = 'alpha', level = 0) {
  return visit(mode === 'constellations' ? ['gallery'] : [], () => showFamous(mode, level));
}
function showFamous(mode, level) {
  clear();
  if (mode !== 'alpha') backTo(tr('半人马座 α'), () => famousPage());
  const comparing = mode === 'compare';
  const state = { play: true, level, guides: false };
  const system = systems[mode];
  for (const [key, name] of [
    ...Object.entries(systems).map(([k, v]) => [k, v.name]),
    ['constellations', tr('经典星座 3D 星空')],
    ['compare', tr('恒星大小比一比')],
  ])
    button(modes, name, () => famousPage(key), mode === key, 'famous-' + key);
  resetButton();
  if (mode === 'constellations') return modules.gallery.skyPage();
  const members = comparing ? scales[level] : system.members;
  const select = (key) => {
    if (innerWidth <= 800) $('#frame').scrollIntoView({ block: 'nearest' });
    for (const card of aside.querySelectorAll('.member'))
      card.classList.toggle('selected', card.dataset.key === key);
  };
  const scene = modules.famous.famous(mode, state, select);
  const r = row(controls);
  if (comparing) {
    stamp(tr('恒星大小比一比 · 同级等比例'));
    const selector = row(r, 'selector');
    const levelName = (i) => tr('第{n}级').replace('{n}', tr('一二三四')[i]);
    scales.forEach((_, i) =>
      button(selector, levelName(i), () => famousPage(mode, i), level === i, 'level-' + i),
    );
    const first = famousStars[members[0]],
      last = famousStars[members.at(-1)];
    const ratio = fmt(+(last.radius / first.radius).toPrecision(3));
    const comparison = tr('{a} 约为 {b} 的 {n} 倍')
      .replace('{a}', last.name)
      .replace('{b}', first.name)
      .replace('{n}', ratio);
    aside.innerHTML = '<h2>' + levelName(level) + ' · ' + tr('直径对比') + '</h2><strong>' + comparison + '</strong>';
    if (level === 3)
      row(aside, 'note').textContent =
        tr('史蒂文森 2-18 是已知最大的恒星候选者之一。按这一估算，半径约 15 亿 km，直径约 30 亿 km。若放在太阳中心，表面会越过土星的平均轨道！距离和大小仍有不确定性。');
    button(r, tr('并排对比'), reset);
    row(controls, 'note').textContent =
      tr('各级使用不同的比例尺，间距已拉开。小圆圈标出极小的天体。点选名称可以近看。');
  } else {
    stamp(system.name + (mode === 'alpha' ? tr(' · 三合星') : ''));
    player(r, state);
    if (mode === 'betelgeuse') {
      const toggle = button(
        r,
        tr('叠加太阳系轨道参考'),
        () => {
          state.guides = !state.guides;
          toggle.setAttribute('aria-pressed', state.guides);
          toggle.classList.toggle('active', state.guides);
          scene.guides();
        },
        false,
        'orbit-guide',
      );
      toggle.setAttribute('aria-pressed', 'false');
    } else {
      button(r, tr('全景'), reset);
      row(controls, 'note').textContent =
        tr('点选名称跟随。轨道简化为圆形，星体大小、间距和时间分别缩放。');
    }
    aside.innerHTML = '<h2>' + system.name + '</h2><p>' + system.note + '</p>';
    const card = row(aside, 'constellation');
    card.innerHTML =
      '<h3>' + icon('famous') + system.constellation[0] + '</h3>' + system.constellation[1];
  }
  for (const key of members) {
    const obj = famousStars[key];
    const card = row(aside, 'member');
    card.dataset.key = key;
    const units = dimensions(obj, '');
    units.push([tr('距地球'), fmt(obj.distance) + tr(' 光年')]);
    dataCard(card, '', units, []);
    const heading = card.querySelector('h2');
    button(heading, obj.name + ' ↗', () => scene.aim(key), false, 'visit-' + key);
    heading.insertAdjacentHTML('afterend', '<small>' + obj.type + '</small>');
  }
}
function openBlackHole(hole) {
  massive = true;
  stage = ending = 11;
  selectedHole = hole;
  const fromGalaxy = tab === 'galaxy';
  visit(sections.stars, () => {
    showTab('stars');
    if (fromGalaxy) backTo(tr('银河系全景'), () => setTab('galaxy'));
    revealScene();
  });
}
function starPage() {
  clear();
  if (massive)
    backTo(tr('太阳质量级恒星'), () => {
      massive = false;
      stage = 2;
      starPage();
    });
  for (const [flag, t] of [
    [false, tr('太阳质量级恒星')],
    [true, tr('大质量恒星 · 约 8 倍太阳质量以上')],
  ])
    button(
      modes,
      t,
      () => {
        massive = flag;
        stage = flag ? 7 : 2;
        starPage();
      },
      massive === flag,
      flag ? 'massive' : 'sun-track',
    );
  if (!massive)
    button(modes, tr('黑洞三尺度'), () => openBlackHole(blackHoles[0]), false, 'blackhole-scales');
  resetButton();
  const ids = massive ? [...tracks[1].slice(0, -1), ending] : tracks[0];
  const holeControls = row(controls, 'hole-controls');
  const chips = row(controls);
  const show = (id) => {
    stage = id;
    const { name, mass, radius, diameter, temp, time, density, note } = stars[id];
    const state = { hole: selectedHole, guide: false };
    holeControls.replaceChildren();
    holeControls.hidden = id !== 11;
    if (id === 11) blackHolePanel(holeControls, state);
    else {
      dataCard(
        aside,
        name,
        [
          [tr('质量'), mass + ' M☉'],
          [tr('半径'), radius],
          [tr('直径'), diameter],
          [tr('温度'), temp + ' K'],
          [tr('持续时间'), time],
        ],
        [density, note],
      );
      stamp(name);
    }
    modules.stars.stellar(
      id,
      () =>
        aside.scrollIntoView({
          block: 'nearest',
          behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        }),
      state,
    );
    timebar.value = ids.indexOf(id);
    chips.replaceChildren();
    ids.forEach((i) =>
      button(
        chips,
        i === 11 ? tr('黑洞') : stars[i].name.split(' ·')[0],
        () => show(i),
        stage === i,
        'star-' + i,
      ),
    );
  };
  const timebar = slider(controls, 'timeline', tr('演化顺序'), 0, ids.length - 1, 0, (n) =>
    show(ids[n]),
  );
  if (massive) {
    const r = row(controls);
    r.textContent = tr('选择结局');
    for (const id of [10, 11])
      button(
        r,
        id === 10 ? tr('中子星') : tr('黑洞'),
        () => {
          selectedHole = blackHoles[0];
          ending = stage = id;
          starPage();
          $('#frame').scrollIntoView({ block: 'nearest' });
        },
        ending === id,
        id === 10 ? 'pulsar' : 'blackhole',
      );
  }
  show(stage);
  row(extra, 'note').textContent =
    tr('M☉ 表示太阳质量。K 是开尔文。各阶段用典型数值，大小与时间分别缩放。');
}
function galaxyPage(page = 'milky') {
  return visit(page === 'observatories' ? ['explore'] : [], () => showGalaxy(page));
}
function showGalaxy(page) {
  clear();
  if (page !== 'milky') backTo(tr('银河系全景'), () => galaxyPage());
  for (const [key, title] of Object.entries({
    milky: tr('银河系全景'),
    ladder: tr('宇宙尺度与纤维网'),
    trappist: tr('TRAPPIST-1 系外行星'),
    nebulae: tr('经典深空星云'),
    timeline: tr('宇宙 138 亿年时间轴'),
    observatories: tr('人类探索'),
  }))
    button(modes, title, () => galaxyPage(key), page === key, 'galaxy-' + key);
  resetButton();
  if (page === 'observatories') return modules.explore.explore(() => galaxyPage());
  if (page !== 'milky') return modules.gallery.exhibit(page);
  layout.className = 'galaxy';
  const show = (i) => {
    const { name, title, radius, diameter, note } = galaxy[i];
    const prefix = [tr('视界'), tr('核球'), tr('行星区'), tr('银盘'), tr('银盘')][i];
    dataCard(
      aside,
      name,
      [
        [prefix + (english ? ' radius' : tr('半径')), radius],
        [prefix + (english ? ' diameter' : tr('直径')), diameter],
      ],
      [title, note],
    );
    if (i === 0)
      button(
        aside,
        tr('人马座 A* · 黑洞三尺度 →'),
        () => openBlackHole(blackHoles[1]),
        true,
        'galaxy-bh',
      );
  };
  const select = (i) => {
    show(i);
    go(i);
    Array.from(chips.children).forEach((b, k) => b.classList.toggle('active', k === i));
  };
  const panorama = row(controls);
  player(panorama, mw, tr('暂停慢转'), tr('开始慢转'));
  button(panorama, tr('俯视（正面）'), () => go('top'), false, 'galaxy-top');
  button(panorama, tr('侧视（侧面）'), () => go('side'), false, 'galaxy-side');
  const toggle = document.createElement('label');
  toggle.innerHTML = tr('<input type="checkbox" data-testid="galaxy-labels">名称标签');
  toggle.firstChild.checked = mw.labels;
  toggle.firstChild.onchange = (e) => (mw.labels = e.target.checked);
  panorama.append(toggle);
  const chips = row(controls);
  galaxy.forEach(({ name }, i) =>
    button(chips, name.split(' ·')[0], () => select(i), i === 2, 'spot-' + i),
  );
  go = modules.models.milky(mw, select);
  show(2);
  stamp(tr('银河系 · 棒旋星系'));
  modules.gallery.ladderChart();
}
// Orthographic projection of a lit sphere as seen looking up from Earth.
let moonPixels;
function inset(angle, lunar = false) {
  const c = $('#inset canvas').getContext('2d', { willReadFrequently: true }),
    img = c.createImageData(180, 180);
  const image = surface(10).image;
  if (!moonPixels && image) {
    const map = document.createElement('canvas');
    map.width = 1024;
    map.height = 512;
    const ctx = map.getContext('2d');
    ctx.drawImage(image, 0, 0, 1024, 512);
    moonPixels = ctx.getImageData(0, 0, 1024, 512).data;
  }
  for (let y = 0; y < 180; y++)
    for (let x = 0; x < 180; x++) {
      const u = (x - 90) / 88,
        v = (y - 90) / 88,
        z = Math.sqrt(1 - u * u - v * v);
      if (!Number.isFinite(z)) continue;
      const light = lunar ? z : u * Math.sin(angle) - z * Math.cos(angle);
      const i = 4 * (y * 180 + x);
      const lon = Math.atan2(u, z),
        lat = Math.asin(v);
      const val =
        moonPixels?.[
          4 *
            (Math.floor(256 + (lat * 512) / Math.PI) * 1024 +
              Math.floor(512 + (lon * 512) / Math.PI))
        ] ?? 174;
      const f = light > 0 ? 0.65 + 0.8 * Math.sqrt(light) : 0.12;
      const d = lunar ? Math.hypot(0.48 * u + 3.45 * Math.sin(angle), 0.48 * v) : 2;
      const dark = Math.max(0, Math.min(1, (1.52 - d) / 0.7));
      img.data.set(
        [
          val * f * (1 - dark * 0.18),
          val * f * (1 - dark * 0.78) + 3,
          val * f * (1 - dark * 0.94) + 10,
          255,
        ],
        i,
      );
    }
  c.putImageData(img, 0, 0);
}
function earthPage(page = 'phase', annular = false) {
  moon.annular = annular;
  $('#inset small').textContent = page === 'phase' ? tr('北半球视角') : tr('地球视角预览');
  clear();
  if (page !== 'phase') backTo(tr('月相'), () => earthPage());
  moon.mode = page;
  moon.play = false;
  const season = page === 'season',
    phase = page === 'phase';
  moon.angle = phase ? 90 : page === 'lunar' ? 180 : season ? 90 : 0;
  for (const [key, t] of [
    ['phase', tr('月相')],
    ['solar', tr('日食')],
    ['lunar', tr('月食')],
    ['season', tr('四季')],
  ])
    button(modes, t, () => earthPage(key), page === key, 'earth-' + key);
  resetButton();
  const r = row(controls);
  const paint = player(r, moon);
  const names = [tr('春分'), tr('夏至'), tr('秋分'), tr('冬至')];
  let range,
    readout,
    last = -1;
  if (phase) {
    $('#inset').hidden = false;
    stamp(tr('日光 →'));
    range = slider(r, 'day', tr('农历'), 1, 30, 8, (v) => {
      moon.angle = { 8: 90, 15: 180, 23: 270 }[v] ?? ((v - 1) * 360) / 29.53;
      moon.play = false;
      paint();
      tick(0);
    });
    readout = row(r, 'reading');
    aside.innerHTML =
      tr('<h2>月相</h2><strong></strong><p>太阳总能照亮半个月球。月球绕地球转，我们能看到的亮面有时大，有时小。</p><p>从新月到满月，亮面从右边变大。满月以后，亮面留在左边。</p><p>朔望月约 29.53 天。农历日期是近似值。</p>');
  } else if (season) {
    stamp(tr('北半球 · 地轴倾斜 23.5°'));
    aside.innerHTML =
      tr('<h2>北纬 40°</h2><strong></strong><div class="daylight"><i></i></div><p id="seasonText"></p><p>地轴始终指向同一方向。太阳直射点随公转南北移动，形成四季。</p><p>昼夜来自地球自转。亮暗交界线叫晨昏线。</p><div class="key">金色为赤道，白色为南北回归线，蓝色为南北极圈。虚线垂直于公转轨道面。</div>');
    names.forEach((s, i) =>
      button(
        r,
        s,
        () => {
          moon.angle = i * 90;
          moon.play = false;
          paint();
          tick(0);
        },
        i === 1,
        'season-' + i,
      ),
    );
  } else {
    stamp(tr('食象小剧场 · 日光 →'));
    const solar = page === 'solar';
    $('#inset').hidden = false;
    if (solar)
      for (const [flag, title] of [
        [false, tr('日全食')],
        [true, tr('日环食')],
      ])
        button(
          r,
          title,
          () => earthPage('solar', flag),
          annular === flag,
          flag ? 'eclipse-annular' : 'eclipse-total',
        );
    showRegion(
      solar
        ? [
            annular ? tr('日环食 · 新月') : tr('日全食 · 新月'),
            tr('太阳 → 月球 → 地球'),
            annular
              ? tr('月球靠近远地点，看起来略小。本影锥尖端够不到地球，站在伪本影里，会看到太阳露出金环。')
              : tr('月球完全遮住太阳，地球上的本影区能看到银白色的日冕。半影区只能看到日偏食。'),
          ]
        : [
            tr('月全食 · 红月亮'),
            tr('太阳 → 地球 → 月球'),
            tr('月球走进地球的影子。地球大气折射的红光能照到月面。'),
          ],
    );
    range = slider(
      r,
      'eclipse',
      tr('食象进度'),
      -30,
      30,
      0,
      (v) => {
        moon.angle = (solar ? 0 : 180) + v;
        tick(0);
        moon.play = false;
        paint();
      },
      0.1,
    );
    row(controls, 'note').textContent =
      tr('大小和距离为示意。为什么每月没有食？月球轨道与地球公转轨道约有 5.1° 夹角。只有新月或满月靠近两个轨道面的交线时，三者才可能排齐。');
  }
  sizeSummary(
    aside,
    (season ? [3, 0] : [10, 3, 0]).map((id) => bodies[id]),
  );
  function tick(dt) {
    if (!season && !phase) {
      const center = page === 'solar' ? 0 : 180;
      // Slow down near maximum so the brief solar totality is visible.
      const speed = page === 'solar' ? Math.min(7, 0.42 + Math.abs(moon.angle - center) * 1.38) : 4;
      moon.angle += dt * speed;
      if (moon.angle > center + 30) moon.angle = center - 30;
      range.value = moon.angle - center;
      if (page === 'solar')
        $('#inset b').textContent = modules.eclipses.solarPreview(
          $('#inset canvas').getContext('2d'),
          moon.angle,
          annular,
        );
      else {
        inset(moon.angle * rad, true);
        const shift = Math.abs(3.45 * Math.sin(moon.angle * rad));
        $('#inset b').textContent =
          shift < 0.34 ? tr('月全食 · 红月亮') : shift < 1.3 ? tr('月偏食') : tr('半影月食');
      }
      return;
    }
    moon.angle = (moon.angle + dt * (season ? 14 : 18)) % 360;
    const a = moon.angle * rad;
    if (phase) {
      const day = dt ? Math.min(30, Math.round((moon.angle / 360) * 29.53) + 1) : +range.value;
      if (last === Math.round(moon.angle) && dt) return;
      last = Math.round(moon.angle);
      range.value = day;
      readout.textContent = lunarDays[day - 1];
      $('#inset b').textContent = lunarDays[day - 1] + ' · ' + moonPhase(day);
      $('aside strong').textContent =
        moonPhase(day) + tr(' · 亮面约 ') + Math.round(50 * (1 - Math.cos(a))) + '%';
      inset(a);
    } else if (season) {
      const dec = Math.asin(Math.sin(23.5 * rad) * Math.sin(a));
      const hours = (24 / Math.PI) * Math.acos(-Math.tan(40 * rad) * Math.tan(dec));
      $('.daylight i').style.width = (hours / 24) * 100 + '%';
      const idx = Math.round(moon.angle / 90) % 4;
      const exact = Math.abs(moon.angle - Math.round(moon.angle / 90) * 90) < 0.1;
      Array.from(r.children)
        .slice(1)
        .forEach((b, i) => b.classList.toggle('active', exact && i === idx));
      $('aside strong').innerHTML =
        tr('正午太阳高度 ') + (50 + dec / rad).toFixed(1) + tr('°<br>白天约 ') + hours.toFixed(1) + tr(' 小时');
      $('#seasonText').textContent = exact
        ? [
            tr('春分，太阳直射赤道。昼夜大致等长。'),
            tr('夏至，太阳直射北回归线。北半球太阳高，白天长。'),
            tr('秋分，太阳直射赤道。昼夜大致等长。'),
            tr('冬至，太阳直射南回归线。北半球太阳低，白天短。'),
          ][idx]
        : tr('此时太阳直射') + (dec >= 0 ? tr('北纬') : tr('南纬')) + Math.abs(dec / rad).toFixed(1) + tr('°。');
    }
  }
  modules.models.earthSystem(moon, tick, (id) => {
    extra.replaceChildren();
    dataCard(row(extra, 'panel'), bodies[id].name, dimensions(bodies[id]), bodies[id].facts);
  });
  tick(0);
  // The first slider event can precede the LRO image on a cold connection.
  if (phase || page === 'lunar') {
    const map = surface(10);
    if (!map.image) {
      const redraw = () => {
        if ($('#inset').hidden || moon.mode !== page) return;
        if (map.image) inset(moon.angle * rad, !phase);
        else if (!sceneReady()) requestAnimationFrame(redraw);
      };
      requestAnimationFrame(redraw);
    }
  }
}

// A small engraved diagram accompanies the interactive model in each question.
function quizPlate(image) {
  const galaxy =
    '<path d="M18 27C16 3 66 1 50 23C39 35 24 20 41 16C61 13 62 41 23 36"/><ellipse cx="38" cy="21" rx="8" ry="3" fill="#d1a05a"/>';
  const orbit =
    '<circle cx="37" cy="20" r="10" fill="#f3d29c"/><ellipse cx="37" cy="20" rx="32" ry="9" transform="rotate(-20 37 20)"/><circle cx="57" cy="7" r="4" fill="#b26447"/>';
  const earth =
    '<circle cx="37" cy="20" r="15" fill="#d8e2d4"/><g transform="rotate(23.5 37 20)"><path d="M37 0V40"/><ellipse cx="37" cy="20" rx="15" ry="5"/><ellipse cx="37" cy="20" rx="7" ry="15"/></g>';
  const moon =
    '<circle cx="37" cy="20" r="12" fill="#dbd3c2"/><path d="M37 8A12 12 0 0 0 37 32Z" fill="#71675a"/><circle cx="12" cy="20" r="5"/><circle cx="62" cy="20" r="5"/>';
  const star =
    '<path fill="#efc273" d="M37 1Q39 18 56 20Q39 22 37 39Q35 22 18 20Q35 18 37 1Z"/><circle cx="59" cy="8" r="3"/><circle cx="14" cy="32" r="2"/>';
  const [title, shape] = explorationScenes.includes(image)
    ? [tr('人类探索宇宙'), orbit]
    : nebulae[image] || ['g', 'laniakea', 'trappist', 'timeline'].includes(image)
      ? [tr('银河与宇宙'), galaxy]
      : moonByKey[image]
        ? [tr('卫星近景'), moon]
        : ['annular', 'lunar'].includes(image)
          ? [tr('日月食'), moon]
          : image === 3
            ? [tr('地球观测'), earth]
            : image === 10
              ? [tr('月相观测'), moon]
              : systems[image] || constellations[image] || image === 'stephenson218'
                ? [tr('名星与星座'), star]
                : belts[image] || image === 'oort'
                  ? [tr('太阳系巡游'), orbit]
                  : typeof image === 'string'
                    ? [tr('恒星演化'), star]
                    : [tr('太阳系巡游'), orbit];
  return `<div class="plate"><svg viewBox="0 0 74 40" width="74" height="40" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.4">${shape}</svg>${title}</div>`;
}
function quizPage() {
  clear();
  let total = 0,
    index = 0,
    answered = false;
  const bank = quiz.slice();
  for (let i = bank.length - 1; i > 0; i--) {
    const k = Math.floor(Math.random() * (i + 1));
    [bank[i], bank[k]] = [bank[k], bank[i]];
  }
  bank.length = 12;
  function next() {
    clear();
    if (index === 12) {
      hideStage();
      const result = row(extra, 'panel result');
      result.innerHTML =
        `<svg class="medal" viewBox="0 0 160 160" aria-hidden="true">
        <path d="M42 91L17 151L42 139L55 159L81 103L106 159L119 139L144 151L118 91" fill="#973725"/>
        <circle cx="80" cy="71" r="66" fill="#d2a055"/><circle cx="80" cy="71" r="60" fill="#fff5d6" stroke="#b87830" stroke-width="2"/>
        <circle cx="80" cy="71" r="53" fill="none" stroke="#bb853e" stroke-width="3" stroke-dasharray="1 5"/>
        <circle cx="80" cy="61" r="24" fill="#cb8341"/>
        <ellipse cx="80" cy="61" rx="40" ry="9" transform="rotate(-24 80 61)" fill="none" stroke="#fff5d6" stroke-width="7"/>
        <ellipse cx="80" cy="61" rx="40" ry="9" transform="rotate(-24 80 61)" fill="none" stroke="#9f3827" stroke-width="3"/>
        <text x="80" y="105" text-anchor="middle" font-size="20" fill="#a33a2b">${total >= 10 ? '★★★' : total >= 7 ? '★★' : '★'}</text></svg><h2>` +
        total +
        ' / 12 · ' +
        (total >= 10 ? tr('天文研究员') : total >= 7 ? tr('星空观测员') : tr('星图探索者')) +
        '</h2>';
      button(result, tr('再来一轮'), quizPage, true, 'restart');
      return;
    }
    answered = false;
    const [question, options, correct, note, image] = bank[index];
    layout.className = 'quiz';
    stamp(tr('天文进阶闯关 · ') + (index + 1) + ' / 12');
    modes.textContent = tr('已答对 ') + total + tr(' 题');
    modules.quiz.quizScene(image);
    resetButton();
    aside.innerHTML = `<div class="progress" aria-label="${tr('第 {n} 题').replace('{n}', index + 1)}">${bank.map((_, k) => '<i class="' + (k === index ? 'now' : k < index ? 'done' : '') + '"></i>').join('')}</div>${quizPlate(image)}<h2>${question}</h2>`;
    const answer = row(aside, 'answers');
    options.forEach((option, i) =>
      button(
        answer,
        'ABC'[i] + '　' + option,
        () => {
          if (answered) return;
          answered = true;
          if (i === correct) total++;
          modes.firstChild.textContent = tr('已答对 ') + total + tr(' 题');
          answer.children[correct].className = 'right';
          if (i !== correct) answer.children[i].className = 'wrong';
          const p = row(aside, 'feedback');
          p.role = 'status';
          p.textContent =
            (i === correct ? tr('答对了！') : tr('再看一下，正确答案是 ') + options[correct] + tr('。')) + note;
          index++;
          button(aside, index === 12 ? tr('查看星级') : tr('下一题 →'), next, true, 'next');
        },
        false,
        'answer-' + i,
      ),
    );
    controls.textContent = tr('拖动旋转，滚轮或双指缩放。每题只有一个正确答案。');
  }
  next();
}
const sections = {
  solar: [],
  stars: ['stars'],
  famous: ['famous'],
  galaxy: ['gallery', 'models'],
  moon: ['models', 'eclipses'],
  quiz: ['quiz'],
};
function setTab(id) {
  return visit(sections[id], () => showTab(id));
}
function showTab(id) {
  tab = id;
  mode = undefined;
  Array.from($('nav').children).forEach((b, i) => b.setAttribute('aria-pressed', steps[i] === id));
  ({
    solar: solarPage,
    stars: starPage,
    famous: famousPage,
    galaxy: galaxyPage,
    moon: earthPage,
    quiz: quizPage,
  })[id]();
}
steps.forEach((id, i) =>
  button(
    $('nav'),
    icon(id) + [tr('太阳系'), tr('恒星一生'), tr('名星与星座'), tr('银河与宇宙'), tr('月相与四季'), tr('闯关')][i],
    () => setTab(id),
    false,
    'tab-' + id,
  ),
);
$('#zoom button').onclick = () => zoom(0.76);
$('#zoom button:last-child').onclick = () => zoom(1 / 0.76);
// Carry the active hall and solar selection across a language reload only.
function saveScene(url) {
  url.searchParams.set('astroTab', tab);
  if (tab === 'solar') {
    url.searchParams.set('astroView', mode);
    if (mode === 'detail' || $('[data-testid="detail"]'))
      url.searchParams.set('astroBody', selected);
    if (mode === 'satellite') url.searchParams.set('astroMoon', selectedMoon);
  }
}
function start() {
  const url = new URL(location.href);
  const params = url.searchParams;
  const hall = params.get('astroTab');
  if (!steps.includes(hall)) return showTab('solar');
  const view = params.get('astroView');
  const body = params.get('astroBody');
  const satellite = params.get('astroMoon');
  for (const key of ['astroTab', 'astroView', 'astroBody', 'astroMoon']) params.delete(key);
  history.replaceState(history.state, '', url);
  if (hall !== 'solar') return setTab(hall);
  showTab('solar');
  if (satellite && Object.hasOwn(moonByKey, satellite)) return moonPage(moonByKey[satellite]);
  if (body && Number.isInteger(+body) && bodies[+body]) {
    inspect(+body);
    if (view === 'detail') solarPage(view);
  } else if (view === 'compare' || view === 'ruler') solarPage(view);
  else if (view === 'main' || view === 'kuiper') beltPage(view);
  else if (['edge', 'oort', 'voyager'].includes(view)) frontier(view);
}
window.__astro = { ready: sceneReady, tab: () => tab, setTab, moonPhase, saveScene };
start();
