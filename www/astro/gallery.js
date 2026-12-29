import { tr } from './i18n.js';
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
import { constellations, ladder, trappist, nebulae, timeline } from './data.js';
import { constellation } from './famous.js';
import { cosmicWeb, epoch, nebula, exoplanets } from './universe.js';
import { reset } from './view.js';
export function ladderChart(initial = 5) {
  const card = row(extra, 'panel');
  card.innerHTML =
    tr('<h2>宇宙尺度阶梯</h2><small>对数标尺 · 每格增大 10 倍，点击各行查看换算。</small>');
  const r = row(card, 'ladder'),
    info = row(card, 'note');
  const set = (i) => {
    const { name, radius, diameter, au, note } = ladder[i];
    const edge = i === 2 || i === 3 ? tr('外') : '';
    const size =
      edge +
      tr('半径约 ') +
      radius +
      ' · ' +
      edge +
      tr('直径约 ') +
      diameter +
      (note ? ' · ' + note : '') +
      (i === 4 ? tr(' · 距离') : tr(' · 直径'));
    info.textContent =
      name +
      '　' +
      size +
      ' ≈ ' +
      fmt(au) +
      ' AU ≈ ' +
      (au > 1e5 ? (au * 149600000).toExponential(3).replace('e+', ' × 10^') : fmt(au * 149600000)) +
      tr(' 公里');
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
    toggle.innerHTML = tr('<span>地球视角连线</span><span>3D 立体纵深视角</span>');
    toggle.setAttribute('aria-pressed', state.depth);
  }
  paint();
  choices(
    controls,
    'const-',
    { dipper: tr('北斗七星与北极星'), orion: tr('猎户座与 M42'), summer: tr('夏季大三角') },
    (key) => {
      const chart = constellations[key];
      stamp(chart.name);
      aside.innerHTML = '<h2>' + chart.name + '</h2><p>' + chart.note + '</p>';
      const card = row(aside, 'constellation');
      const select = (i) => {
        const s = chart.stars[i],
          unit = s.unit === tr('太阳') ? tr(' 倍太阳') : tr(' 光年');
        dataCard(
          card,
          s.name,
          [
            [tr('距地球'), fmt(s.distance) + tr(' 光年')],
            [tr('半径'), tr('约 ') + s.radius + unit],
            [tr('直径'), tr('约 ') + s.diameter + unit],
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
    tr('点选星名查看数据。切换到纵深视角，拖动观察各星与地球的距离。星图角度为示意，亮点已放大。');
}
function planets() {
  const state = { play: true, selected: 'e' };
  stamp(tr('TRAPPIST-1 · 水瓶座'));
  dataCard(
    aside,
    trappist.name,
    [[tr('距地球'), tr('约 ') + trappist.distance + tr(' 光年')], ...dimensions(trappist)],
    [tr('这颗超冷红矮星只有木星那么大。七颗类地行星紧紧围着它，连最外面的 h 都比水星离太阳近得多。')],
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
          ...dimensions({ ...p, ratio: tr('地球的 {n} 倍').replace('{n}', p.ratio) }),
          [tr('距母星'), p.au + ' AU'],
          [tr('公转周期'), p.period + tr(' 天')],
        ],
        [p.habitable ? tr('在宜居带内，合适的大气条件下，地表可能有液态水。') : tr('在图示宜居带之外。')],
      );
    },
    'e',
  );
  player(row(controls), state);
  row(controls, 'note').textContent =
    tr('绿色环带标出宜居带，包含 e、f、g 三颗行星。点选字母查看参数。天体已放大。');
  exoplanets(state, (p) => select(p.key));
}
export function exhibit(page) {
  if (page === 'trappist') return planets();
  if (page === 'nebulae') {
    choices(controls, 'nebula-', { crab: tr('蟹状星云 M1'), pillars: tr('创生之柱 M16') }, (key) => {
      const n = nebulae[key];
      stamp(n.name);
      const size = n.radius
        ? [
            [tr('半径'), n.radius + tr(' 光年')],
            [tr('直径'), n.diameter + tr(' 光年')],
          ]
        : [
            [tr('柱高'), n.height],
            [tr('跨度'), n.span],
          ];
      dataCard(aside, n.name, [[tr('距地球'), tr('约 ') + fmt(n.distance) + tr(' 光年')], ...size], [n.note]);
      nebula(key);
    });
    row(controls, 'note').textContent =
      tr('拖动观察发光气体与尘埃的立体分布。星云结构、颜色和脉冲速度为示意。');
  } else if (page === 'timeline') {
    const range = slider(controls, 'cosmic-time', tr('宇宙演化'), 0, 5, 0, (n) => select(String(n)));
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
          [[key === '3' || key === '4' ? tr('回望时间') : tr('宇宙年龄'), e.time]],
          [e.note],
        );
        epoch(+key);
      },
    );
    row(controls, 'note').textContent =
      tr('拖动时间轴或选择一个阶段。刻度间隔经过压缩，画面展示宇宙中一小片区域的演变。');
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
            [tr('半径'), tr('约 ') + n.radius],
            [tr('直径'), tr('约 ') + n.diameter],
          ],
          [
            n.note ||
              (+key === 0
                ? tr('银河系和仙女座星系都是本星系群的成员。')
                : tr('光在路上旅行时，空间也在膨胀。因此今天我们能观测的范围，半径远大于 138 亿光年。')),
            +key === 0
              ? tr('星系已放大。大麦哲伦星云距我们约 16 万光年，仙女座星系则远在约 254 万光年之外。')
              : +key === 3
                ? tr('球面表示从地球出发的观测范围。宇宙本身可能大得多。')
                : tr('亮点表示星系聚集的位置。拖动查看星系团如何沿纤维排列，围出巨大的空洞。'),
          ],
        );
        cosmicWeb(['local', 'laniakea', 'web', 'observable'][key]);
        extra.replaceChildren();
        ladderChart(ladder.length - 4 + Number(key));
      },
      '1',
    );
    row(controls, 'note').textContent = tr('星系和纤维的分布为示意。下方阶梯可换算不同尺度。');
  }
}
