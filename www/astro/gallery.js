import {
  aside,
  extra,
  controls,
  button,
  row,
  slider,
  fmt,
  stamp,
  player,
  dataCard,
  dimensions,
} from './ui.js';
import { constellations, ladder, trappist, nebulae, observatories, timeline } from './data.js';
import { constellation } from './famous.js';
import { cosmicWeb, epoch, nebula, exoplanets } from './universe.js';
import { spacecraft } from './spacecraft.js';
import { reset } from './view.js';
export function ladderChart(initial = 5) {
  const card = row(extra, 'panel');
  card.innerHTML =
    '<h2>宇宙尺度阶梯</h2><small>对数标尺 · 每格增大 10 倍，点击各行查看换算。</small>';
  const r = row(card, 'ladder'),
    info = row(card, 'note');
  const set = (i) => {
    const { name, radius, diameter, au, note } = ladder[i];
    const edge = i === 2 || i === 3 ? '外' : '';
    const size =
      edge +
      '半径约 ' +
      radius +
      ' · ' +
      edge +
      '直径约 ' +
      diameter +
      (note ? ' · ' + note : '') +
      (i === 4 ? ' · 距离' : ' · 直径');
    info.textContent =
      name +
      '　' +
      size +
      ' ≈ ' +
      fmt(au) +
      ' AU ≈ ' +
      (au > 1e5 ? (au * 149600000).toExponential(3).replace('e+', ' × 10^') : fmt(au * 149600000)) +
      ' 公里';
    Array.from(r.children).forEach((b, k) => b.classList.toggle('active', k === i));
  };
  ladder.forEach(({ name, au }, i) => {
    const step = button(r, '<span>' + name + '</span><i></i>', () => set(i));
    step.style.setProperty('--distance', ((Math.log10(au) + 5) * 100) / 21 + '%');
  });
  set(initial);
}

function choices(parent, prefix, options, show, initial) {
  const chips = row(parent, 'row choices');
  function select(key) {
    for (const child of chips.children) {
      const active = child.dataset.testid === prefix + key;
      child.classList.toggle('active', active);
      child.setAttribute('aria-pressed', active);
    }
    show(key);
  }
  for (const [key, title] of Object.entries(options))
    button(chips, title, () => select(key), false, prefix + key);
  select(initial ?? Object.keys(options)[0]);
  return select;
}
export function skyPage() {
  const state = { depth: false };
  const toggle = button(
    controls,
    '',
    () => {
      state.depth = !state.depth;
      paint();
      reset();
    },
    false,
    'constellation-depth',
  );
  function paint() {
    toggle.innerHTML = '<span>地球视角连线</span><span>3D 立体纵深视角</span>';
    toggle.setAttribute('aria-pressed', state.depth);
  }
  paint();
  choices(
    controls,
    'const-',
    { dipper: '北斗七星与北极星', orion: '猎户座与 M42', summer: '夏季大三角' },
    (key) => {
      const chart = constellations[key];
      stamp(chart.name);
      aside.innerHTML = '<h2>' + chart.name + '</h2><p>' + chart.note + '</p>';
      const card = row(aside, 'constellation');
      const select = (i) => {
        const s = chart.stars[i],
          unit = s.unit === '太阳' ? ' 倍太阳' : ' 光年';
        dataCard(
          card,
          s.name,
          [
            ['距地球', fmt(s.distance) + ' 光年'],
            ['半径', '约 ' + s.radius + unit],
            ['直径', '约 ' + s.diameter + unit],
          ],
          [],
        );
      };
      const highlight = choices(
        aside,
        'sky-star-',
        Object.fromEntries(chart.stars.map((s, i) => [i, s.name])),
        select,
        String(chart.stars.length - 1),
      );
      constellation(key, state, (i) => highlight(String(i)));
    },
  );
  row(controls, 'note').textContent =
    '点选星名查看数据。切换到纵深视角，拖动观察各星与地球的距离。星图角度为示意，亮点已放大。';
}
function planets() {
  const state = { play: true, selected: 'e' };
  stamp('TRAPPIST-1 · 水瓶座');
  dataCard(
    aside,
    trappist.name,
    [['距地球', '约 ' + trappist.distance + ' 光年'], ...dimensions(trappist)],
    ['这颗超冷红矮星只有木星那么大。七颗类地行星紧紧围着它，连最外面的 h 都比水星离太阳近得多。'],
  );
  const card = row(aside, 'constellation');
  const select = choices(
    controls,
    'planet-',
    Object.fromEntries(trappist.planets.map((p) => [p.key, p.key])),
    (key) => {
      const p = trappist.planets.find((b) => b.key === key);
      state.selected = p.key;
      dataCard(
        card,
        p.name,
        [
          ...dimensions({ ...p, ratio: '地球的 ' + p.ratio + ' 倍' }),
          ['距母星', p.au + ' AU'],
          ['公转周期', p.period + ' 天'],
        ],
        [p.habitable ? '在宜居带内，合适的大气条件下，地表可能有液态水。' : '在图示宜居带之外。'],
      );
    },
    'e',
  );
  player(row(controls), state);
  row(controls, 'note').textContent =
    '绿色环带标出宜居带，包含 e、f、g 三颗行星。点选字母查看参数。天体已放大。';
  exoplanets(state, (p) => select(p.key));
}
function telescopes() {
  const sub = row(controls);

  choices(controls, 'obs-', { jwst: '韦布空间望远镜', stations: '天宫 / 国际空间站' }, (key) => {
    sub.replaceChildren();
    const o = observatories[key];
    if (key === 'jwst') {
      stamp('JWST · 红外宇宙');
      dataCard(
        aside,
        o.name,
        [
          ['主镜半径', o.radius + ' m'],
          ['主镜直径', o.diameter + ' m'],
          ['主镜镜片', o.segments + ' 块'],
          ['遮阳板', o.layers + ' 层 · ' + o.shield],
          ['距地球', fmt(o.distance) + ' km'],
        ],
        [
          '韦布绕日地 L2 点运行。镀金的六边形镜片拼成主镜，把红外光送向三脚架上的次镜。',
          '五层遮阳板让仪器保持低温，帮助我们看到尘埃背后的恒星和遥远星系。',
        ],
      );
      spacecraft(key);
    } else {
      dataCard(
        aside,
        o.name,
        [
          ['轨道高度', '约 ' + o.altitude + ' km'],
          ['每天绕地球', '约 ' + o.orbits + ' 圈'],
          ...o.craft.flatMap(([name, length, width]) => [
            [name + '全长', length + ' m'],
            [name + '翼展', width + ' m'],
          ]),
        ],
        ['航天员和空间站一起不停地向地球自由下落，同时又飞得足够快，沿弯曲的轨道绕地球前进。'],
      );
      choices(sub, 'station-', { tiangong: '天宫空间站', iss: '国际空间站' }, (id) => {
        stamp(id === 'iss' ? '国际空间站 · ISS' : '天宫空间站');
        spacecraft(id);
      });
    }
  });
  controls.append(sub);
  row(controls, 'note').textContent = '拖动查看不同方向。部件布局、轨道和地球曲率为示意。';
}
export function exhibit(page) {
  if (page === 'trappist') return planets();
  if (page === 'observatories') return telescopes();
  if (page === 'nebulae') {
    choices(controls, 'nebula-', { crab: '蟹状星云 M1', pillars: '创生之柱 M16' }, (key) => {
      const n = nebulae[key];
      stamp(n.name);
      const size = n.radius
        ? [
            ['半径', n.radius + ' 光年'],
            ['直径', n.diameter + ' 光年'],
          ]
        : [
            ['柱高', n.height],
            ['跨度', n.span],
          ];
      dataCard(aside, n.name, [['距地球', '约 ' + fmt(n.distance) + ' 光年'], ...size], [n.note]);
      nebula(key);
    });
    row(controls, 'note').textContent =
      '拖动观察发光气体与尘埃的立体分布。星云结构、颜色和脉冲速度为示意。';
  } else if (page === 'timeline') {
    const range = slider(controls, 'cosmic-time', '宇宙演化', 0, 5, 0, (n) => select(String(n)));
    const select = choices(
      controls,
      'epoch-',
      Object.fromEntries(timeline.map((e, i) => [i, e.name])),
      (key) => {
        const e = timeline[key];
        range.value = key;
        stamp(e.name + ' · ' + e.time);
        dataCard(
          aside,
          e.name,
          [[key === '3' || key === '4' ? '回望时间' : '宇宙年龄', e.time]],
          [e.note],
        );
        epoch(+key);
      },
    );
    row(controls, 'note').textContent =
      '拖动时间轴或选择一个阶段。刻度间隔经过压缩，画面展示宇宙中一小片区域的演变。';
  } else {
    const names = ladder.slice(-4);
    choices(
      controls,
      'scale-',
      Object.fromEntries(names.map((n, i) => [i, n.name])),
      (key) => {
        const n = names[key];
        stamp(n.name);
        dataCard(
          aside,
          n.name,
          [
            ['半径', '约 ' + n.radius],
            ['直径', '约 ' + n.diameter],
          ],
          [
            n.note ||
              (+key === 0
                ? '银河系和仙女座星系都是本星系群的成员。'
                : '光在路上旅行时，空间也在膨胀。因此今天我们能观测的范围，半径远大于 138 亿光年。'),
            +key === 0
              ? '星系已放大。大麦哲伦星云距我们约 16 万光年，仙女座星系则远在约 254 万光年之外。'
              : +key === 3
                ? '球面表示从地球出发的观测范围。宇宙本身可能大得多。'
                : '亮点表示星系聚集的位置。拖动查看星系团如何沿纤维排列，围出巨大的空洞。',
          ],
        );
        cosmicWeb(['local', 'laniakea', 'web', 'observable'][key]);
        extra.replaceChildren();
        ladderChart(ladder.length - 4 + Number(key));
      },
      '1',
    );
    row(controls, 'note').textContent = '星系和纤维的分布为示意。下方阶梯可换算不同尺度。';
  }
}
