import {
  ALL_CARDS,
  ALL_ERAS,
  CARD_MAP,
  ERA_MAP,
  TURNING_POINTS,
  TRACKS,
  MOMENT_PRESETS,
  DISCIPLINES,
  DISCIPLINE_MAP,
  getContemporaries,
} from '../data/index.js'

const ages = [13.8e9, 540e6, 3.5e6, 5500, 276, 0]
const stops = [0, 0.18, 0.36, 0.5, 0.86, 1]
const clamp = (n, low, high) => Math.max(low, Math.min(high, n))
// Logarithmic deep time, then uniform years within each historical segment.
export function position(age) {
  age = clamp(age, 0, ages[0])
  const i = ages.slice(1).findIndex((end) => age >= end)
  const ratio =
    i < 3
      ? Math.log(ages[i] / age) / Math.log(ages[i] / ages[i + 1])
      : (ages[i] - age) / (ages[i] - ages[i + 1])
  return stops[i] + ratio * (stops[i + 1] - stops[i])
}
export function yearsAt(x) {
  x = clamp(x, 0, 1)
  const i = stops.slice(1).findIndex((end) => x <= end)
  const ratio = (x - stops[i]) / (stops[i + 1] - stops[i])
  return Math.round(
    i < 3 ? ages[i] * (ages[i + 1] / ages[i]) ** ratio : ages[i] + (ages[i + 1] - ages[i]) * ratio,
  )
}

const ageOf = (row) => row.yearsAgo ?? Math.round((row.yearsAgoStart + row.yearsAgoEnd) / 2)
const byAge = (a, b) => ageOf(b) - ageOf(a)
const all = [...ALL_CARDS, ...ALL_ERAS, ...TURNING_POINTS].sort(byAge)
const points = Object.fromEntries(TURNING_POINTS.map((p) => [p.id, p]))
const dateName = (age) => {
  if (age > 10000) {
    const unit = age >= 1e8 ? 1e8 : 1e4
    return Number((age / unit).toFixed(3)) + (unit === 1e8 ? '亿年前' : '万年前')
  }
  const year = 2026 - age
  return year < 0 ? '公元前 ' + -year + ' 年' : '公元 ' + (year || 1) + ' 年'
}
const abbreviations = {
  earth_moon_impact: '地球诞生',
  hydrothermal_life: '生命起源',
  cambrian: '寒武纪',
  sapiens: '智人',
  farming: '农业革命',
  neolithic: '仰韶与良渚',
  pyramids: '吉萨金字塔',
  cuneiform: '楔形文字',
  maya_calendar: '玛雅历法',
  apollo_space: '登月',
  internet_earth: '互联网',
  steam_engine: '蒸汽机',
  great_oxidation: '大氧化事件',
  lucy: '露西',
  newton: '牛顿',
  einstein: '爱因斯坦',
  changan: '长安城',
  dongfanghong: '东方红一号',
  li_du: '李白与杜甫',
  ai: '人工智能',
  han_yuandi: '汉元帝',
  zero: '数字 0',
  tp_earth: '地球诞生',
  tp_language: '认知革命',
  tp_cities: '文字与城市',
  tp_space: '太空时代',
  tp_ai: '人工智能',
}
const favorites = new Set(
  'bigbang earth_moon_impact solar_nebula milky_way hydrothermal_life cambrian trex diplodocus lucy sapiens farming neolithic oracle_bone confucius qin_emperor changan forbidden_city dongfanghong caesar newton steam_engine apollo_space socrates pyramids cuneiform maya_calendar zero'.split(
    ' ',
  ),
)
const ranges = {
  全景: [ages[0], 0],
  恐龙时代: [260e6, 60e6],
  五千年文明: [5600, 276],
  近现代: [276, 0],
}
const statusNames = {
  legend: '传说',
  debated: '尚有争议',
  hypothesis: '科学假说',
  confirmed: '史实有据',
  'not-dino': '不是恐龙',
}
const pointTopics = {
  tp_bang: 'bigbang',
  tp_stars: 'first_stars',
  tp_earth: 'earth_moon_impact',
  tp_life: 'hydrothermal_life',
  tp_cambrian: 'cambrian',
  tp_language: 'language_art',
  tp_farms: 'farming',
  tp_cities: 'cuneiform',
  tp_axial: 'confucius',
  tp_science: 'galileo',
  tp_industry: 'steam_engine',
  tp_space: 'apollo_space',
  tp_ai: 'ai',
}
const bandNames = {
  spring_autumn: '春秋',
  warring: '战国',
  jin_e: '东晋',
  prc: '新中国',
  india: '古印度河',
  persia: '波斯',
  maya: '玛雅',
  arab: '阿拉伯',
  greece: '希腊',
  rome: '古罗马',
  medieval: '中世纪',
  renaissance: '文艺复兴',
  enlightenment: '启蒙运动',
  industrial: '工业革命',
  modern: '现代',
}

function detail(row, ui) {
  const source = points[row.id] ? CARD_MAP[pointTopics[row.id]] : row
  const status = row.exhibitId === 'dino_not_dinos' ? 'not-dino' : row.status
  const { eras, cards } = getContemporaries(ageOf(row), row.id)
  if (!eras.length && !cards.length) {
    cards.push(...getContemporaries(ageOf(row)).cards.filter((c) => c.id !== row.id))
  }
  const related = (source.related ?? []).map((id) => CARD_MAP[id] ?? ERA_MAP[id]).filter(Boolean)
  if (row.highlights)
    related.push(
      ...ALL_CARDS.filter(
        (c) => c.track === row.track && c.yearsAgo <= row.yearsAgoStart && c.yearsAgo >= row.yearsAgoEnd,
      ).sort(byAge),
    )
  if (!related.length)
    related.push(...ALL_CARDS.filter((c) => c.hallId === row.hallId && c.id !== row.id).slice(0, 3))
  const list = row.highlights?.map((h) => `<b>${h.year} · ${h.title}</b> ${h.kid}`) ?? source.bullets
  const answer = row.oneLiner ?? row.whoSummary ?? row.summary
  const chips = (title, items) =>
    items.length ? `<h3>${title}</h3><div class="row">${items.map(ui.chip).join('')}</div>` : ''
  return `<small>${TRACKS.find((t) => t.id === row.track).name} · ${points[row.id] ? '大转折' : '时间档案'}</small>
    <h2>${row.name ?? row.title}</h2>
    <div class="row"><strong>${row.years}</strong>${status ? `<span class="badge badge-${status}">${statusNames[status]}</span>` : ''}</div>
    ${row.statusNote ? `<small>${row.statusNote}</small>` : ''}
    ${ui.hook(row.id, row.hook, answer)}
    <a class="primary" href="#hall/${row.hallId}/${row.exhibitId}">进入 3D 展厅 →</a>
    ${row.capitals ? `<p>都城 · ${row.capitals}<br>开创 · ${row.founder}<br>落幕 · ${row.ending}</p>` : ''}
    ${row.region ? `<p>地区 · ${row.region}</p>` : ''}
    <ul>${list.map((b) => `<li>${b}</li>`).join('')}</ul>
    <p>${source.kidStory ?? `想象你走进${row.name}。${row.whoSummary}你最想亲眼看看「${row.highlights[0].title}」，还是「${row.highlights.at(-1).title}」？`}</p>
    <details><summary>给家长</summary>${row.parentDetail ?? row.parentNote}
      ${row.highlights?.map((h) => `<p>${h.title} · ${h.parent}</p>`).join('') ?? ''}</details>
    <h3>同时期 · 年代相近</h3>
    <div class="row">${[...eras, ...cards.slice(0, 4)].map(ui.chip).join('')}
      <button class="chip" data-moment="${ageOf(row)}">对照五条时间线 →</button>
    </div>
    <h3>学科足迹</h3>${ui.subjects(row.disciplines)}
    ${chips('接着探索', related)}`
}

// Each row owns disjoint horizontal intervals. Slide a label within reach of its pin,
// otherwise leave the pin in place and keep the item in the track's full catalogue.
function pack(rows, x, width, limit, reach) {
  let best
  rows.forEach((intervals, index) => {
    let left = 4
    for (const [start, end] of [...intervals, [limit, limit]]) {
      if (start - left >= width + 4) {
        const l = clamp(x - width / 2, left, start - width - 4)
        const distance = Math.abs(l + width / 2 - x)
        if (distance <= reach && (!best || distance < best.distance)) best = { l, distance, index }
      }
      left = end + 5
    }
  })
  if (best) {
    rows[best.index].push([best.l, best.l + width])
    rows[best.index].sort((a, b) => a[0] - b[0])
  }
  return best
}

function bandsFor(track) {
  const ends = []
  return ALL_ERAS.filter((e) => e.track === track.id)
    .sort((a, b) => b.yearsAgoStart - a.yearsAgoStart)
    .map((era) => {
      const start = position(era.yearsAgoStart),
        end = position(era.yearsAgoEnd)
      let level = ends.findIndex((last) => last <= start)
      if (level < 0) level = ends.length
      ends[level] = end
      return { era, start, end, level }
    })
}

const trackIcons = [
  '<circle cx="16" cy="16" r="10"/><ellipse cx="16" cy="16" rx="16" ry="4" transform="rotate(-32 16 16)"/><path d="M26 2v6m-3-3h6"/>',
  '<path d="M5 29Q8 18 24 10M10 22Q3 3 29 4Q30 29 10 22M15 17v-5m1 5h6"/>',
  '<path d="M16 2v4M4 11Q11 11 16 6Q21 11 28 11L25 13H7ZM9 14v4m14-4v4M3 18h26l-3 3H6ZM8 22v6m16-6v6M14 28v-5h4v5M4 29h24"/>',
  '<path d="M2 11 16 3 30 11ZM4 14h24M7 16v9m6-9v9m6-9v9m6-9v9M4 26h24M2 29h28"/>',
  '<path d="M1 26 13 7 25 26ZM13 7l3 19M19 16l4-6 8 16h-6"/><circle cx="6" cy="7" r="3"/>',
]
const icon = (i) => `<svg viewBox="0 0 32 32" aria-hidden="true">${trackIcons[i]}</svg>`

// Layered, monochrome landscape vignettes occupy the quieter end of each lane.
function panorama(id) {
  const hills = `<path opacity=".16" d="M0 80L39 56 49 58 87 38 102 41 119 29 166 57 213 42 246 57 275 54 334 35 345 37 361 22 420 55 448 49 520 74V100H0Z"/>
    <path opacity=".2" d="M0 96Q96 46 194 73T362 62T520 93V100H0Z"/>`
  const palm = `<path d="M0 0Q6-16 1-34Q-8-32-12-19Q-14-31-7-35Q-17-33-22-27Q-16-42-2-37Q-7-44-17-46Q-4-49 2-38Q5-50 18-49Q8-45 6-38Q19-44 26-33Q16-37 7-34Q20-33 18-21Q13-31 4-33Q10-17 5 0Z"/>`
  const grove = (x) =>
    `<g transform="translate(${x},94)">${palm}<g transform="translate(-22 3) scale(.68)">${palm}</g></g>`
  const temple = `<path d="M130 41L196 15 262 41ZM136 44H256V49H136ZM136 83H256V87H136ZM130 89H262V94H130Z"/>
    ${Array.from({ length: 9 }, (_, i) => `<path transform="translate(${140 + i * 13} 50)" d="M0 0h9v3H8l1 29H0L1 3H0Z"/>`).join('')}`
  const tower = `<path d="M-14 0h28l-3-22h-22ZM-10-23h20v-9h-20ZM-17-34Q-7-34 0-42Q7-34 17-34L11-31h-22Z"/>
    <path fill="#fff" opacity=".85" d="M-7-16h3v5h-3Zm6 0h3v5h-3Zm6 0h3v5H5Z"/>`
  const scene = {
    cosmos: `<g transform="rotate(-20 318 50)">
      <ellipse cx="318" cy="50" rx="68" ry="11" fill="none" stroke="currentColor" stroke-width="2"/>
      <circle cx="318" cy="50" r="32"/><path d="M256 54Q318 68 380 54" fill="none" stroke="white" stroke-width="3"/>
      <path d="M290 37Q320 42 345 35M291 64Q319 72 346 63" fill="none" stroke="white" opacity=".45" stroke-width="4"/></g>
      <g stroke="currentColor" stroke-width=".8" fill="none"><path d="M15 68L74 43 124 52 159 24 201 35 194 66 124 52M415 68L439 44 461 51 496 15"/></g>
      ${[
        [15, 68],
        [74, 43],
        [124, 52],
        [159, 24],
        [201, 35],
        [194, 66],
        [415, 68],
        [439, 44],
        [461, 51],
        [496, 15],
      ]
        .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3"/>`)
        .join('')}
      ${Array.from({ length: 40 }, (_, i) => `<circle cx="${(i * 83) % 520}" cy="${(i * i * 23) % 93}" r="1.3"/>`).join('')}
      <path d="M234 10l2 9 9 2-9 2-2 9-2-9-9-2 9-2ZM406 7l2 9 9 2-9 2-2 9-2-9-9-2 9-2Z"/>`,
    life: `${grove(415)}${grove(126)}
      <path d="M150 75Q190 81 234 55Q257 42 286 49C320 57 321 14 352 11Q363 8 368 15Q371 20 355 18C328 22 336 63 305 68L306 89H296L292 70L285 88H277L280 71Q267 76 253 69L247 89H237L241 70L226 88H216L232 63Q192 84 150 75Z"/>
      <path opacity=".5" d="M0 100Q200 79 296 87T520 80V100Z"/>`,
    china: `<circle cx="134" cy="34" r="21" fill="#d58d58" opacity=".65"/>
      <path d="M0 94L65 70 103 75 180 50 204 50 244 70 270 63 307 78 373 56 443 86 520 99V100H0Z" opacity=".42"/>
      <path fill="none" stroke="currentColor" stroke-width="9" d="M18 99L95 81 130 81 193 54 247 75 268 69 314 86 369 60 448 97"/>
      <g transform="translate(193 55)">${tower}</g><g transform="translate(95 82) scale(.7)">${tower}</g>
      <g transform="translate(313 85) scale(.8)">${tower}</g><g transform="translate(369 60) scale(.54)">${tower}</g>`,
    west: `${temple}${[89, 108, 277, 290, 318, 389].map((x, i) => `<ellipse cx="${x}" cy="${74 - (i % 2) * 6}" rx="5" ry="${20 + (i % 2) * 8}"/>`).join('')}
      <path d="M0 100Q194 80 520 99Z"/>`,
    other: `<circle cx="288" cy="37" r="21" opacity=".55"/>
      <path opacity=".65" d="M85 90 144 38 213 90ZM221 90 282 52 339 90Z"/>
      <path d="M118 91 208 15 303 91Z"/><path fill="white" opacity=".5" d="M118 91 208 15 228 91Z"/>
      ${grove(84)}${grove(352)}<path d="M0 94Q220 80 520 95V100H0Z" opacity=".6"/>`,
  }
  return `<svg class="vista" aria-hidden="true" viewBox="0 0 520 100" preserveAspectRatio="xMidYMax meet">${id === 'cosmos' ? '' : hills}${scene[id]}</svg>`
}

export function mount(root, ui) {
  const $ = (s) => root.querySelector(s)
  const tracks = TRACKS.map((track, i) => {
    const bands = bandsFor(track)
    const levels = Math.max(0, ...bands.map((b) => b.level + 1))
    const height = levels ? 86 + Math.max(40, levels * 17) : 86
    return {
      ...track,
      bands,
      height,
      cards: ALL_CARDS.filter((c) => c.track === track.id),
      style: `--tone:${track.color};--wash:${track.bg};--height:${height}px`,
      index: i,
    }
  })
  root.innerHTML = `<section class="river-tools row">
    <div class="row zoom-bar"><button data-zoom="1.8">＋ 放大</button><button data-zoom=".55">− 缩小</button></div>
    <div class="row ranges">${Object.keys(ranges)
      .map((key) => `<button data-range="${key}">${key}</button>`)
      .join('')}</div>
    <small>拖动平移 · 滚轮或双指缩放 · 点击探索</small>
  </section>
  <div class="filters"><b>学科足迹</b><div class="strip">
    <button data-filter="">全部</button>${DISCIPLINES.map((s) => `<button data-filter="${s.id}" style="--tone:${s.color}">${s.name}</button>`).join('')}
  </div></div>
  <section class="river panel" aria-label="五条历史时间线">
    <div class="labels"><button data-track="points"><span>◆</span> 大转折</button>
      ${tracks.map((t) => `<button data-track="${t.id}" style="${t.style}" title="浏览${t.name}全部条目">${icon(t.index)}${t.name}<i>›</i></button>`).join('')}
    </div>
    <div class="plot">
      <div class="axis"></div>
      ${tracks.map((t) => `<div class="lane" style="${t.style}">${panorama(t.id)}<div class="marks"></div></div>`).join('')}
      <svg class="trail" aria-hidden="true"></svg>
      <div class="cursor" role="slider" tabindex="0" aria-label="同一时刻" aria-valuemin="0" aria-valuemax="${ages[0]}"><span>↔</span></div>
    </div>
  </section>
  <section class="panel moment">
    <div class="row"><h2>同一时间的世界</h2><strong class="date"></strong>
      <form class="row"><label>定位年份 <input type="number" required min="-13799997974" max="2026" value="-44" aria-label="年份，公元前用负数"></label>
        <button class="primary">前往</button><small>公元前用负数</small></form></div>
    <div class="strip presets">${MOMENT_PRESETS.map((m) => `<button data-age="${m.yearsAgo}">${m.title}</button>`).join('')}</div>
    <div class="world"></div>
  </section>
  <aside class="drawer panel" aria-label="时间档案" hidden>
    <button class="close" aria-label="关闭">×</button><div class="entry"></div>
  </aside>`

  const plot = $('.plot'),
    cursor = $('.cursor'),
    drawer = $('.drawer')
  const lanes = [...root.querySelectorAll('.marks')]
  const smallScreen = matchMedia('(max-width:860px), (pointer:coarse)')
  const axisHeight = $('.axis').offsetHeight
  let width = plot.clientWidth,
    zoom = 1,
    left = 0,
    moment = 2070,
    subject = '',
    selected = ''
  let animation,
    redraw,
    preset = '全景'
  const px = (unit) => (unit - left) * zoom * width
  const at = (x) => left + x / (width * zoom)
  const matches = (row) => !!subject && row.disciplines.includes(subject)
  const dim = (row) => (subject && !matches(row) ? ' dim' : '')
  const visible = (x) => x >= -0.1 && x <= width + 0.1
  const focused = (item) => (item.id === selected ? ' chosen' : '')

  function renderAxis() {
    const ticks =
      zoom === 1
        ? [ages[0], 540e6, 3.5e6, 5526, 2526, 276, 0]
        : Array.from({ length: Math.max(2, Math.floor(width / 125) + 1) }, (_, i) => i)
    let html = '',
      edge = -1
    ticks.forEach((tick, i) => {
      const age = zoom === 1 ? tick : yearsAt(at((width * i) / (ticks.length - 1)))
      const x = zoom === 1 ? px(position(tick)) : (width * i) / (ticks.length - 1)
      const label = dateName(age).replaceAll(' ', '')
      const size = Math.min(116, label.length * 12 + 6)
      const l = clamp(x - size / 2, 0, width - size)
      if (l <= edge) return
      edge = l + size + 3
      html += `<small style="left:${l}px;width:${size}px">${label}</small><i style="left:${x}px"></i>`
    })
    const row = [[]]
    for (const p of TURNING_POINTS) {
      const x = px(position(p.yearsAgo))
      if (!visible(x)) continue
      const lit = ui.discovered.has(p.id)
      const name = abbreviations[p.id] ?? p.title,
        w = name.length * 13 + (lit ? 27 : 12)
      const box = pack(row, x, w, width, 58)
      html += `<i class="diamond" style="left:${x}px"></i>`
      if (box)
        html += `<button data-card="${p.id}" title="${p.title}" style="left:${box.l}px;width:${w}px" class="${focused(p)}${lit ? ' lit' : ''}">${lit ? '★ ' : ''}${name}</button>`
    }
    $('.axis').innerHTML = html
  }

  function renderTrack(t) {
    let html = '',
      pins = ''
    for (const { era, start, end, level } of t.bands) {
      const x1 = Math.max(0, px(start)),
        x2 = Math.min(width, px(end))
      if (x1 >= x2) continue
      const size = x2 - x1
      const lit = ui.discovered.has(era.id)
      const n = Math.floor((size - 4) / 12) - (lit ? 1 : 0)
      const short = bandNames[era.id] ?? ''
      const label = era.name.length <= n ? era.name : short.length <= n ? short : ''
      html += `<button class="band${dim(era)}${focused(era)}${lit ? ' lit' : ''}" data-card="${era.id}" aria-label="${era.name}" title="${era.name} · ${era.years}" style="left:${x1}px;width:${size}px;top:${85 + 17 * level}px;background:${era.color}">${lit && size > 15 ? '★' : ''}${label}</button>`
    }
    const rows = [[], []]
    const maxTier = zoom < 2.5 ? 1 : zoom < 7 ? 2 : 3
    const tier = (c) => c.tier ?? 3
    const priority = (c) =>
      (selected === c.id ? 16 : 0) + (matches(c) ? 8 : 0) + (favorites.has(c.id) ? 4 : 0) - tier(c)
    t.visibleCards = t.cards
      .filter((c) => tier(c) <= maxTier || selected === c.id || matches(c))
      .filter((c) => visible(px(position(c.yearsAgo))))
      .sort((a, b) => priority(b) - priority(a) || byAge(a, b))
    const pinXs = []
    for (const c of t.visibleCards) {
      const x = px(position(c.yearsAgo))
      const lit = ui.discovered.has(c.id)
      const name = zoom > 4 ? c.name : (abbreviations[c.id] ?? c.name)
      const w = Math.min(zoom < 4 ? 111 : 162, Math.max(50, name.length * 14 + (lit ? 36 : 20)))
      const reach = selected === c.id ? width : Math.min(width * 0.2, zoom < 3 ? 135 : 105)
      const box = pack(rows, x, w, width, reach)
      const cls = dim(c) + focused(c)
      // Nearby dates share a marker and remain individually selectable in the picker.
      if (!pinXs.some((p) => Math.abs(p - x) < 8)) {
        pinXs.push(x)
        pins += `<circle cx="${x}" cy="43" r="${box ? 4 : 2.4}" class="${cls}"/>`
      }
      if (!box) continue
      const y = box.index ? 64 : 22
      pins += `<path d="M${x} 43L${box.l + w / 2} ${y}" class="${cls}"/>`
      html += `<button class="event${cls}${lit ? ' lit' : ''}" data-card="${c.id}" title="${c.name} · ${c.years}" style="left:${box.l}px;top:${y - 20}px;width:${w}px"><span>${lit ? '★ ' : ''}${name}</span></button>`
    }
    // On touch screens a single 40px+ region collects very narrow or parallel
    // eras. Tapping it opens all nearby names at full size for precise selection.
    if (smallScreen.matches && t.bands.some((b) => px(b.start) < width && px(b.end) > 0)) {
      html += `<button class="pick-era" data-lane="${t.index}" aria-label="选择${t.name}的时代"></button>`
    }
    lanes[t.index].innerHTML =
      `<svg class="pins"><path d="M0 43H${width}" stroke-dasharray="3 4" opacity=".35"/>${pins}</svg>` + html
  }

  function renderTrail() {
    const svg = $('.trail')
    if (!subject) {
      svg.replaceChildren()
      return
    }
    const milestones = all.filter(matches).map((item) => {
      const t = tracks.find((t) => t.id === item.track)
      const band = t.bands.find((b) => b.era === item)
      const y = axisHeight + tracks.slice(0, t.index).reduce((n, t) => n + t.height, 0)
      return [px(position(ageOf(item))), points[item.id] ? 39 : y + (band ? 93 + 17 * band.level : 43)]
    })
    svg.style.color = DISCIPLINE_MAP[subject].color
    svg.innerHTML =
      `<polyline points="${milestones.map((p) => p.join(',')).join(' ')}"/>` +
      milestones
        .filter(([x]) => visible(x))
        .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4"/>`)
        .join('')
  }

  function moveCursor() {
    const x = px(position(moment))
    cursor.hidden = !visible(x)
    cursor.style.left = x + 'px'
    cursor.style.setProperty('--shift', clamp(x, 21, width - 21) - x + 'px')
    cursor.setAttribute('aria-valuenow', ages[0] - moment)
    cursor.setAttribute('aria-valuetext', dateName(moment))
  }

  function draw() {
    renderAxis()
    tracks.forEach(renderTrack)
    renderTrail()
    moveCursor()
    for (const b of root.querySelectorAll('[data-range]'))
      b.classList.toggle('active', preset === b.dataset.range)
    for (const b of root.querySelectorAll('[data-zoom]'))
      b.disabled = Number(b.dataset.zoom) > 1 ? zoom >= 500 : zoom <= 1
  }
  function setMoment(age) {
    moment = age === 2026 ? 2025 : age
    $('.date').textContent = dateName(moment)
    $('form input').value = 2026 - moment
    $('.world').innerHTML = ui.contemporaryStrip(moment)
    for (const b of root.querySelectorAll('[data-age]'))
      b.classList.toggle('active', Number(b.dataset.age) === moment)
    moveCursor()
  }
  function viewport(origin, scale) {
    zoom = clamp(scale, 1, 500)
    left = clamp(origin, 0, 1 - 1 / zoom)
    if (zoom === 1) preset = '全景'
    if (zoom > 1 && preset === '全景') preset = ''
    cancelAnimationFrame(redraw)
    redraw = requestAnimationFrame(draw)
  }
  function animate(target, scale, anchor = 0.5) {
    cancelAnimationFrame(animation)
    const start = performance.now(),
      from = at(width * anchor),
      z = zoom
    scale = clamp(scale, 1, 500)
    function step(now) {
      const t = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : clamp((now - start) / 500, 0, 1)
      const f = 1 - (1 - t) ** 3
      const level = z * (scale / z) ** f
      viewport(from + (target - from) * f - anchor / level, level)
      if (t < 1) animation = requestAnimationFrame(step)
    }
    animation = requestAnimationFrame(step)
  }
  function flyTo(age, level = age > 5500 ? 10 : age > 276 ? 16 : 24) {
    preset = ''
    setMoment(age)
    animate(position(age), level, drawer.hidden || width < 800 ? 0.5 : 0.31)
  }
  function range(name) {
    const [start, end] = ranges[name].map(position)
    preset = name
    if (name !== '全景') setMoment(yearsAt((start + end) / 2))
    animate((start + end) / 2, 1 / (end - start))
  }
  function filter(id) {
    close()
    subject = id
    for (const b of root.querySelectorAll('[data-filter]')) {
      b.setAttribute('aria-pressed', String(b.dataset.filter === id))
      if (id && b.dataset.filter === id) b.scrollIntoView({ inline: 'nearest', block: 'nearest' })
    }
    if (id) {
      range('全景')
      $('.river-tools').scrollIntoView({ block: 'nearest' })
    }
    draw()
  }
  function open(html) {
    $('.entry').innerHTML = html
    drawer.hidden = false
    drawer.scrollTop = 0
    $('.close').focus({ preventScroll: true })
  }
  function directory(title, list) {
    open(
      `<h2>${title}</h2>${list.map((c) => `<button class="catalog" data-card="${c.id}">${c.name ?? c.title}<small>${c.years}</small></button>`).join('')}`,
    )
  }
  function close() {
    drawer.hidden = true
    selected = ''
    draw()
  }
  function showCard(id) {
    const item = CARD_MAP[id] ?? ERA_MAP[id] ?? points[id]
    if (!item) return
    selected = id
    open(detail(item, ui))
    const span =
      item.yearsAgoStart === undefined ? 0 : position(item.yearsAgoEnd) - position(item.yearsAgoStart)
    flyTo(ageOf(item), span ? Math.min(125, 0.55 / span) : undefined)
    if (plot.getBoundingClientRect().top < 0) $('.river-tools').scrollIntoView()
  }
  function keydown(e) {
    if (e.key === 'Escape' && !drawer.hidden) close()
  }
  document.addEventListener('keydown', keydown)
  root.addEventListener('click', (e) => {
    const button = e.target.closest('button')
    if (!button) return
    const { zoom: factor, range: name, track, filter: id, age } = button.dataset
    if (factor || name) close()
    if (factor) {
      preset = ''
      const target = at(width / 2),
        scale = zoom * Number(factor)
      if (Math.abs(target - position(moment)) > 0.5 / scale) setMoment(yearsAt(target))
      animate(target, scale)
    }
    if (name) range(name)
    if (id !== undefined) filter(id === subject ? '' : id)
    if (age) {
      close()
      flyTo(Number(age))
    }
    if (button.dataset.moment) {
      close()
      setMoment(Number(button.dataset.moment))
      $('.moment').scrollIntoView({ block: 'start' })
    }
    if (button.matches('.close')) close()
    if (button.matches('.pick-era')) {
      const t = tracks[button.dataset.lane]
      directory(
        t.name,
        t.bands.map((b) => b.era),
      )
    }
    if (track) {
      const list = track === 'points' ? TURNING_POINTS : all.filter((c) => c.track === track && !points[c.id])
      directory(tracks.find((t) => t.id === track)?.name ?? '大转折', list)
    }
  })
  $('form').onsubmit = (e) => {
    e.preventDefault()
    const year = Number($('form input').value)
    if (!year) return ui.toast('公元前 1 年之后是公元 1 年，请输入非零年份。')
    close()
    flyTo(2026 - year)
  }

  plot.addEventListener(
    'wheel',
    (e) => {
      if ((zoom === 1 && e.deltaY > 0) || (zoom === 500 && e.deltaY < 0)) return
      e.preventDefault()
      cancelAnimationFrame(animation)
      preset = ''
      const x = e.clientX - plot.getBoundingClientRect().left
      const level = clamp(
        zoom * Math.exp(-clamp(e.deltaY * (e.deltaMode ? 16 : 1), -240, 240) * 0.003),
        1,
        500,
      )
      viewport(at(x) - x / (level * width), level)
    },
    { passive: false },
  )
  const fingers = new Map()
  let drag, moved
  function gesture() {
    const [a, b] = [...fingers.values()]
    const x = b ? (a.x + b.x) / 2 : a.x
    return {
      x,
      y: a.y,
      scroll: window.scrollY,
      distance: b ? Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) : 1,
      unit: at(x),
      zoom,
    }
  }
  const coords = (e) => ({ x: e.clientX - plot.getBoundingClientRect().left, y: e.clientY })
  plot.onpointerdown = (e) => {
    if (e.button !== 0) return
    cancelAnimationFrame(animation)
    fingers.set(e.pointerId, coords(e))
    moved = fingers.size > 1
    drag = { ...gesture(), cursor: fingers.size === 1 && !!e.target.closest('.cursor') }
    e.target.closest('button,.cursor')?.focus({ preventScroll: true })
    plot.setPointerCapture(e.pointerId)
  }
  plot.onpointermove = (e) => {
    if (!fingers.has(e.pointerId)) return
    fingers.set(e.pointerId, coords(e))
    const g = gesture()
    // Keep the page scrollable even when the plot fills the phone screen.
    const dx = Math.abs(g.x - drag.x),
      dy = Math.abs(g.y - drag.y)
    if (!moved && dx < 4 && dy < 4) return
    if (!moved && !drag.cursor && e.pointerType === 'touch' && dy > dx) drag.vertical = true
    if (drag.vertical) {
      moved = true
      window.scrollTo(0, drag.scroll + drag.y - g.y)
      return
    }
    moved = true
    if (drag.cursor) return setMoment(yearsAt(at(clamp(g.x, 0, width))))
    preset = ''
    const level = clamp((drag.zoom * g.distance) / drag.distance, 1, 500)
    viewport(drag.unit - g.x / (level * width), level)
  }
  function pickEra(lane, x) {
    const t = tracks[lane]
    const choices = t.bands.filter((b) => px(b.start) <= x + 20 && px(b.end) >= x - 20).map((b) => b.era)
    if (choices.length === 1) showCard(choices[0].id)
    else if (choices.length) directory(t.name + ' · 选择时代', choices)
    else setMoment(yearsAt(at(x)))
  }
  plot.onpointercancel = plot.onpointerup = (e) => {
    fingers.delete(e.pointerId)
    if (fingers.size) drag = gesture()
  }
  // Wait for click before opening the drawer. On touch devices the compatibility
  // click after pointerup would otherwise land on a newly inserted drawer item.
  plot.onclick = (e) => {
    if (!e.detail) return // Keyboard activation bubbles to the shared button handler.
    e.stopPropagation()
    if (moved || drag?.cursor) return
    const { x } = coords(e)
    const target = document.elementFromPoint(e.clientX, e.clientY)
    const button = target?.closest('button')
    if (button?.matches('.pick-era')) return pickEra(button.dataset.lane, x)
    if (button && plot.contains(button)) return showCard(button.dataset.card)
    const lane = target?.closest('.lane,.axis')
    if (lane) {
      const isAxis = lane.matches('.axis')
      const offset = e.clientY - lane.getBoundingClientRect().top
      if (Math.abs(offset - (isAxis ? 40 : 43)) < 7) {
        const rows = isAxis ? TURNING_POINTS : tracks[lanes.indexOf(lane.querySelector('.marks'))].visibleCards
        const nearby = rows.filter((c) => Math.abs(px(position(c.yearsAgo)) - x) < 8)
        if (nearby.length === 1) return showCard(nearby[0].id)
        if (nearby.length) return directory(isAxis ? '大转折' : '附近的时间档案', nearby)
      }
    }
    setMoment(yearsAt(at(x)))
  }
  cursor.onkeydown = (e) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return
    e.preventDefault()
    const next = yearsAt(position(moment) + (e.key === 'ArrowLeft' ? -1 : 1) / (zoom * width))
    if (visible(px(position(next)))) setMoment(next)
    else flyTo(next, zoom)
  }
  const observer = new ResizeObserver(() => {
    width = plot.clientWidth
    draw()
  })
  observer.observe(plot)
  smallScreen.addEventListener('change', draw)
  setMoment(moment)
  filter('')
  return {
    flyTo,
    showCard,
    filter,
    refreshStars: draw,
    dispose() {
      observer.disconnect()
      smallScreen.removeEventListener('change', draw)
      document.removeEventListener('keydown', keydown)
      cancelAnimationFrame(animation)
      cancelAnimationFrame(redraw)
    },
  }
}
