import { english, tr } from './i18n.js';
import {
  backTo,
  aside,
  controls,
  modes,
  layout,
  button,
  row,
  fmt,
  stamp,
  dataCard,
} from './ui.js';
import { world, vec, setup, label, focus, line, globe, glow, reset } from './view.js';
import { mount, ring, rod, gold, silver, white, graphite, antenna } from './parts.js';
import {
  telescopes,
  stations,
  missions,
  locations,
  lightSeconds,
  rockets,
  samples,
  personHeight,
} from './data.js';
import { spacecraft } from './spacecraft.js';

const categories = {
  telescopes: [
    tr('空间望远镜'),
    'M3 10L17 3L21 11L7 15ZM5 11L2 13L3 16L7 14M11 14L6 22M12 14L17 22M14 5L17 12',
  ],
  stations: [
    tr('空间站'),
    'M2 4H7V20H2ZM17 4H22V20H17ZM7 12H17M10 9H14V16H10ZM12 4V9M2 9H7M17 9H22M2 15H7M17 15H22',
  ],
  'moon-mars': [
    tr('月球与火星'),
    'M14 3A9 9 0 1 0 21 14A8 8 0 0 1 14 3ZM6 14L8 15M17 7H22M19.5 4.5V9.5',
  ],
  deepspace: [
    tr('深空探测器'),
    'M4 6Q-1 21 18 20ZM10 12L18 5M15 3Q22 2 21 9M16 6Q19 5 18 8M4 17L2 22H12L10 19',
  ],
  rockets: [
    tr('火箭对比'),
    'M9 17Q7 7 12 2Q17 7 15 17ZM9 10L5 14V19L9 16M15 10L19 14V19L15 16M11 21V19M13 21V19M11 9H13',
  ],
  where: [
    tr('它们现在在哪'),
    'M3 18L10 8L16 13L21 4M5 18A2 2 0 1 1 1 18A2 2 0 1 1 5 18M18 13A2 2 0 1 1 14 13A2 2 0 1 1 18 13',
  ],
};
const sections = {
  telescopes: {
    hubble: tr('哈勃'),
    jwst: tr('韦布'),
    csst: tr('巡天'),
    fast: tr('中国天眼'),
    compare: tr('波段与口径对比'),
  },
  stations: { tiangong: tr('天宫空间站'), iss: tr('国际空间站'), compare: tr('同比例对比') },
  'moon-mars': {
    apollo11: tr('阿波罗 11 号'),
    change4: tr('嫦娥四号与玉兔二号'),
    tianwen1: tr('天问一号与祝融号'),
    perseverance: tr('毅力号与机智号'),
  },
  deepspace: {
    newhorizons: tr('新视野号'),
    cassini: tr('卡西尼号'),
    parker: tr('帕克太阳探测器'),
    voyager: tr('旅行者 1 号'),
  },
};
function highlight(parent, selected) {
  for (const b of parent.children) {
    b.classList.toggle('active', b === selected);
    b.setAttribute('aria-pressed', String(b === selected));
  }
}
function sampleInfo(open) {
  const card = row(aside, 'samples');
  card.innerHTML = tr('<h3>带月壤回家</h3>');
  for (const [id, s] of Object.entries(samples)) {
    button(card, s.name + ' · ' + s.year + tr(' 年 ↗'), () => open(id), false, 'sample-' + id);
    row(card, 'note').textContent =
      (id === 'change6' ? tr('人类首次从') : tr('从')) + s.site + tr('采样返回 ') + fmt(s.grams) + tr(' g。');
  }
}
function describe(key, open) {
  const scope = telescopes[key],
    station = stations[key],
    sample = samples[key];
  const obj = scope || station || sample || missions[key];
  stamp(obj.name + (obj.code && key !== 'jwst' && !obj.name.includes(obj.code) ? ' · ' + obj.code : ''));
  if (scope) {
    const facts = [];
    if (scope.status) facts.push([tr('状态'), scope.status]);
    else if (scope.completed) facts.push([tr('建成'), scope.completed + tr(' 年 · 中国贵州')]);
    else facts.push([tr('发射'), scope.launch + (english ? '' : tr(' 年'))]);
    if (scope.altitude)
      facts.push([scope.status ? tr('计划轨道') : tr('近地轨道'), tr('约 ') + scope.altitude + ' km']);
    if (scope.length)
      facts.push([
        scope.width ? tr('长度 × 直径') : tr('全长'),
        scope.width ? scope.length + ' m × ' + scope.width + ' m' : tr('约 ') + scope.length + ' m',
      ]);
    facts.push(
      [key === 'fast' ? tr('反射面直径') : tr('主镜口径'), fmt(scope.diameter) + ' m'],
      [tr('观测波段'), scope.bands.join(' · ')],
    );
    if (scope.fieldRatio) facts.push([tr('视场面积'), tr('约为哈勃的 {n} 倍').replace('{n}', scope.fieldRatio)]);
    if (scope.illuminated) facts.push([tr('有效照明口径'), scope.illuminated + ' m']);
    if (scope.layers)
      facts.push(
        [tr('轨道'), tr('日地 L2 · 距地约 ') + (english ? fmt(scope.distance) + ' km' : scope.distance / 10000 + tr(' 万 km'))],
        [tr('遮阳板'), scope.layers + tr(' 层 · ') + scope.shield],
      );
    dataCard(aside, scope.name, facts, [scope.note]);
  } else if (station) {
    dataCard(
      aside,
      obj.name,
      [
        [key === 'iss' ? tr('首舱发射') : tr('天和发射'), obj.launch + (english ? '' : tr(' 年'))],
        [tr('轨道高度'), tr('约 ') + obj.altitude + ' km'],
        [tr('每天绕地球'), tr('约 ') + obj.orbits + tr(' 圈')],
        [tr('乘员'), obj.crew],
        [tr('全长 / 翼展'), obj.length + ' m / ' + obj.span + ' m'],
      ],
      [obj.note],
    );
  } else if (sample) {
    dataCard(
      aside,
      obj.name,
      [
        [tr('任务年份'), obj.year + (english ? '' : tr(' 年'))],
        [tr('采样区'), obj.site],
        [tr('月球样品'), fmt(obj.grams) + ' g'],
      ],
      [tr('着陆器收集样品，再由上升器带着样品飞离月面。画面展示采样阶段。')],
    );
  } else {
    const pairs = [[tr('发射'), obj.launch]];
    if (obj.landing) pairs.push([tr('着陆'), obj.landing], [tr('着陆区'), obj.site]);
    if (obj.dish) pairs.push([tr('高增益天线'), obj.dish + ' m']);
    if (obj.shield)
      pairs.push(
        [tr('防护盾宽度'), obj.shield + ' m'],
        [tr('2024 年 12 月'), tr('距太阳表面约 ') + (english ? fmt(obj.perihelion) + ' km' : obj.perihelion / 10000 + tr(' 万 km'))],
        [tr('最高速度'), tr('约 ') + fmt(obj.speed) + ' km/h'],
      );
    dataCard(aside, obj.name, [...pairs, ...(obj.facts || [])], [obj.note]);
  }
  if (key === 'change4' || sample) sampleInfo(open);
  spacecraft(key);
}
function comparison(title, items, properties, notes) {
  stamp(title + tr(' · 同比例'));
  const [first, second] = Object.values(items);
  aside.innerHTML =
    '<h2>' +
    title +
    tr('</h2><table><thead><tr><th>项目</th><th>') +
    (first.short || first.name) +
    '</th><th>' +
    (second.short || second.name) +
    '</th></tr></thead><tbody>' +
    properties
      .map(
        ([key, title, unit = '']) =>
          '<tr><th>' +
          title +
          '</th>' +
          [first, second]
            .map(
              (o) => '<td>' + (typeof o[key] === 'number' ? fmt(o[key]) : o[key]) + unit + '</td>',
            )
            .join('') +
          '</tr>',
      )
      .join('') +
    '</tbody></table><p>' +
    notes +
    '</p>';
}
function apertures() {
  stamp(tr('口径对比 · 对数示意'));
  aside.innerHTML = tr('<h2>波段与口径对比</h2><small>选一个波段，看哪些望远镜能接收它。</small>');
  const filters = row(aside, 'row choices'),
    result = row(aside, 'bands');
  result.setAttribute('aria-live', 'polite');
  row(aside, 'note').textContent =
    tr('射电波长比可见光长得多。要分清相同的细节，波长越长，口径就要越大。圆盘按对数缩放，请看标注的实际直径。');
  setup((a) => vec(0, 0, Math.max(16, 18 / a)));
  const discs = Object.entries(telescopes)
    .sort((a, b) => a[1].diameter - b[1].diameter)
    .map(([key, t], i) => {
      const r = 0.8 + 0.51 * Math.log10(t.diameter),
        g = mount(world, i % 2 ? 2.45 : -2.45, i < 2 ? 1.92 : -1.63, 0, key);
      const disc = rod(g, key === 'jwst' ? gold : silver, r, [0, 0, -0.17], [0, 0, 0], 80);
      ring(g, white, r, 0.033, 0, 0, 0);
      const name =
        sections.telescopes[key] + ' · ' + (t.diameter === 2 ? '2.0' : t.diameter) + ' m';
      g.radius = r;
      label(g, name, () => focus(g, r * 4.4), i < 2 ? -55 : 73);
      return { disc, t, name };
    });
  function filter(b, band) {
    highlight(filters, b);
    result.replaceChildren();
    for (const { disc, t, name } of discs) {
      const match = band === tr('全部') || t.bands.some((value) => value.toLowerCase().includes(band.toLowerCase()));
      disc.material.color.set(match ? (t.segments ? gold : silver) : graphite);
      if (match) row(result, 'band').innerHTML = '<b>' + name + '</b><br>' + t.bands.join(' · ');
    }
  }
  for (const band of [tr('全部'), tr('可见光'), tr('紫外'), tr('红外'), tr('射电')]) {
    button(filters, band, (e) => filter(e.currentTarget, band), false, 'band-' + band);
  }
  filter(filters.firstChild, tr('全部'));
}

function travelTime(km) {
  const seconds = lightSeconds(km);
  const [unit, n] =
    seconds < 1
      ? [tr('毫秒'), seconds * 1000]
      : seconds < 60
        ? [tr('秒'), seconds]
        : seconds < 3600
          ? [tr('分钟'), seconds / 60]
          : [tr('小时'), seconds / 3600];
  return +n.toPrecision(3) + ' ' + unit;
}
function where(open) {
  stamp(tr('它们现在在哪 · 对数距离'));
  setup((a) => vec(0, 0.08, 1).setLength(Math.max(22, 46 / a)));
  const choices = row(controls, 'row choices'),
    points = [];
  const x = (km) => 3.3 * (Math.log10(km) - 6.5);
  line(world, [vec(-14, 0, 0), vec(14, 0, 0)], 0xffdfa2, 0.9);
  for (let i = 3; i <= 10; i++) {
    const p = x(10 ** i);
    line(world, [vec(p, -0.23, 0), vec(p, 0.23, 0)], silver);
    if (i % 3 === 0)
      label(mount(world, p, 0, 0), [tr('千公里'), tr('百万公里'), tr('十亿公里')][i / 3 - 1], null, 19);
  }
  function show(i, fly = true) {
    const loc = locations[i],
      { node, b } = points[i];
    highlight(choices, b);
    for (const p of points) p.el.className = p.node === node ? 'belt' : 'arm';
    if (fly) focus(node, loc.key === 'saturn' ? 8 : 6, vec(0, 0.17, 1));
    const time = loc.maxKm
      ? travelTime(loc.km) + ' – ' + travelTime(loc.maxKm)
      : (loc.distance.includes(tr('超过')) ? tr('超过 ') : tr('约 ')) + travelTime(loc.km);
    dataCard(
      aside,
      loc.name,
      [
        [tr('参考距离'), loc.distance],
        [tr('光走这段路'), time],
      ],
      [loc.note],
    );
    const links = row(aside, 'destinations');
    for (const id of loc.targets) {
      const name =
        (missions[id] || telescopes[id] || stations[id] || samples[id]).name +
        (id === 'csst' ? tr('（待发射）') : '');
      button(links, name + ' ↗', () => open(id), false, 'jump-' + id);
    }
    row(aside, 'note').textContent =
      tr('沿横轴每格距离变为 10 倍。图中用轨道或任务里程作参考，光时按所标距离计算。天体已放大，位置为示意。1 AU 约为 1.5 亿公里。');
  }
  locations.forEach((loc, i) => {
    const dx = x(loc.km),
      dy = [2.2, -3.8, 4.3, -2.2, 2.3, -3.9, 4.4, -2.1][i];
    const node = mount(world, dx, dy, Math.sin(i * 4) * 1.3, loc.key);
    line(world, [vec(dx, 0, 0), node.position], 0x85c9ff, 0.66);
    const id = [3, 10, null, 0, 4, 6, 9, null][i];
    node.radius = [1.48, 0.8, 0.88, 0.99, 1.03, 1.02, 0.72, 0.72][i];
    if (id !== null) globe(node, id, node.radius, true);
    else if (i === 2) {
      for (let q = -2; q <= 2; q++)
        for (let r = -2; r <= 2; r++) {
          if (Math.abs(q + r) > 2 || (!q && !r)) continue;
          const p = [0.34 * (q + r / 2), 0.295 * r, 0];
          rod(node, gold, 0.19, p, [p[0], p[1], 0.1], 6);
        }
    } else {
      antenna(node, 1.44, 0, 0, 0).rotation.y = -0.54;
      rod(node, silver, 0.046, [-1.45, 0.7, -0.2], [0.94, -0.55, -0.2]);
      glow(node, 0x5aa9ff, 3, 0.23);
    }
    const click = () => show(i);
    const el = label(node, loc.name, click, dy > 0 ? -51 : 51);
    const b = button(choices, loc.name, click, false, 'where-' + loc.key);
    points.push({ node, b, el });
  });
  show(0, false);
  button(controls, tr('← 返回全图'), () => reset(), false, 'where-reset');
}

export function explore(back) {
  layout.className = 'exploration';
  aside.dataset.hall = tr('人类探索宇宙');
  const strip = row(modes, 'hall');
  strip.setAttribute('role', 'group');
  strip.setAttribute('aria-label', tr('人类探索宇宙'));
  const buttons = {};
  let current;
  function open(id) {
    const previous = current;
    const previousName = buttons[previous].textContent;
    const category =
      Object.keys(sections).find((k) => Object.hasOwn(sections[k], id)) || 'moon-mars';
    select(category, id);
    backTo(previousName, () => select(previous));
    if (layout.getBoundingClientRect().top < 0) layout.scrollIntoView({ block: 'start' });
  }
  function select(category, initial) {
    current = category;
    backTo(tr('银河系全景'), back);
    highlight(strip, buttons[category]);
    controls.replaceChildren();
    if (category === 'where') return where(open);
    if (category === 'rockets') {
      comparison(
        tr('火箭高度对比'),
        rockets,
        [
          ['height', tr('高度'), ' m'],
          ['diameter', tr('芯级直径'), ' m'],
          ['mass', tr('起飞质量'), ' t'],
          ['leo', tr('近地运力'), ' t'],
        ],
        tr('长征五号有四个直径 3.35 m 的助推器，发射过嫦娥五号、六号和天问一号。长征五号 B 把天宫的三个舱送入轨道。土星五号靠第一级的五台 F-1 发动机起飞，送阿波罗飞船奔向月球。'),
      );
      row(controls, 'note').textContent =
        tr('两枚火箭共用一把尺。点击「人 · ') + personHeight + tr(' m」标签，到发射台旁看看。数据为约数。');
      return spacecraft('rockets');
    }
    const prefix =
      category === 'telescopes' ? 'obs-' : category === 'stations' ? 'station-' : 'craft-';
    const group = row(controls, 'row choices');
    function view(key, b) {
      highlight(group, b);
      if (key !== 'compare') describe(key, open);
      else if (category === 'telescopes') apertures();
      else {
        comparison(
          tr('空间站对比'),
          stations,
          [
            ['altitude', tr('轨道高度'), ' km'],
            ['crew', tr('乘员')],
            ['orbits', tr('每天绕地'), tr(' 圈')],
            ['length', tr('全长'), ' m'],
            ['span', tr('翼展'), ' m'],
          ],
          tr('两站使用同一比例尺。国际空间站的翼展约是天宫的两倍。数据为约数，停靠的飞船会改变组合体的大小。'),
        );
        spacecraft('stations');
      }
    }
    const items = { ...sections[category] };
    if (samples[initial]) items[initial] = samples[initial].name;
    const selected = initial || Object.keys(items)[0];
    let active;
    for (const [key, name] of Object.entries(items)) {
      const b = button(group, name, () => view(key, b), false, prefix + key);
      if (key === selected) active = b;
    }
    view(selected, active);
  }
  for (const [key, [name, path]] of Object.entries(categories)) {
    const svg =
      '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="' +
      path +
      '"/></svg>';
    const content =
      key === 'stations' ? '<span data-testid="obs-stations">' + name + '</span>' : name;
    buttons[key] = button(strip, svg + content, () => select(key), false, 'explore-' + key);
  }
  select('telescopes');
}
