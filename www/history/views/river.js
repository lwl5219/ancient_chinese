import { t, isEn, localizeEntry, localizeTrack, localizeMoment, localizeDiscipline } from '../i18n.js'
import {
  ALL_CARDS,
  ALL_ERAS,
  CARD_MAP,
  ERA_MAP,
  TURNING_POINTS,
  TRACKS,
  MOMENT_PRESETS,
  DISCIPLINES,
  getContemporaries,
} from '../data/index.js'

const ages = [13.8e9, 4.54e9, 260e6, 66e6, 5526, 226, 0]
const stops = [0, 0.095, 0.21, 0.33, 0.48, 0.855, 1]
const clamp = (n, low, high) => Math.max(low, Math.min(high, n))
// Logarithmic deep time, then uniform years within each historical segment.
export function position(age) {
  age = clamp(age, 0, ages[0])
  const i = ages.slice(1).findIndex((end) => age >= end)
  const ratio =
    i < 4
      ? Math.log(ages[i] / age) / Math.log(ages[i] / ages[i + 1])
      : (ages[i] - age) / (ages[i] - ages[i + 1])
  return stops[i] + ratio * (stops[i + 1] - stops[i])
}
export function yearsAt(x) {
  x = clamp(x, 0, 1)
  const i = stops.slice(1).findIndex((end) => x <= end)
  const ratio = (x - stops[i]) / (stops[i + 1] - stops[i])
  return Math.round(
    i < 4 ? ages[i] * (ages[i + 1] / ages[i]) ** ratio : ages[i] + (ages[i + 1] - ages[i]) * ratio,
  )
}

const ageOf = (row) => row.yearsAgo ?? Math.round((row.yearsAgoStart + row.yearsAgoEnd) / 2)
const byAge = (a, b) => ageOf(b) - ageOf(a)
const catalogue = [...ALL_CARDS, ...ALL_ERAS, ...TURNING_POINTS].sort(byAge)
const points = Object.fromEntries(TURNING_POINTS.map((p) => [p.id, p]))
const dateName = (age) => {
  if (isEn()) {
    const year = 2026 - age
    if (age <= 10000) return year < 0 ? -year + ' BCE' : (year || 1) + ' CE'
    const scale = age >= 1e9 ? 1e9 : age >= 1e6 ? 1e6 : 1
    return (age / scale).toLocaleString('en-US', { maximumFractionDigits: 3 }) +
      (scale === 1e9 ? ' billion' : scale === 1e6 ? ' million' : '') + ' years ago'
  }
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
const highlights =
  'bigbang earth_moon_impact cambrian trex sapiens pyramids oracle_bone caesar tang renaissance steam_engine apollo_space'.split(
    ' ',
  )
const ranges = {
  全景: [ages[0], 0],
  宇宙与生命: [ages[0], 260e6],
  恐龙时代: [260e6, 60e6],
  五千年文明: [5526, 226],
  中国朝代: [4200, 114],
  近现代: [226, 0],
}
const statusNames = () => ({
  legend: t("传说", "Legend"),
  debated: t("尚有争议", "Debated"),
  hypothesis: t("科学假说", "Hypothesis"),
  confirmed: t("史实有据", "Documented"),
  'not-dino': t("不是恐龙", "Not a dinosaur"),
})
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
function detail(item, ui) {
  const row = localizeEntry(item)
  const source = points[row.id] ? localizeEntry(CARD_MAP[pointTopics[row.id]]) : row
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
  return `<small>${localizeTrack(TRACKS.find((t) => t.id === row.track)).name} · ${points[row.id] ? t("大转折", "Turning Points") : t("时间档案", "Time file")}</small>
    <h2>${row.name ?? row.title}</h2>
    <div class="row"><strong>${row.years}</strong>${status ? `<span class="badge badge-${status}">${statusNames()[status]}</span>` : ''}</div>
    ${row.statusNote ? `<small>${row.statusNote}</small>` : ''}
    ${ui.hook(row.id, row.hook, answer)}
    <a class="primary" href="#hall/${row.hallId}/${row.exhibitId}">${t("进入 3D 展厅 →", "Visit the 3D hall →")}</a>
    ${row.capitals ? `<p>${t('都城','Capital')} · ${row.capitals}<br>${t('开创','Founder')} · ${row.founder}<br>${t('落幕','End')} · ${row.ending}</p>` : ''}
    ${row.region ? `<p>${t('地区','Region')} · ${row.region}</p>` : ''}
    <ul>${list.map((b) => `<li>${b}</li>`).join('')}</ul>
    <p>${source.kidStory ?? t(`想象你走进${row.name}。${row.whoSummary}你最想亲眼看看「${row.highlights[0].title}」，还是「${row.highlights.at(-1).title}」？`, `Imagine visiting this time. What would you explore first, “${row.highlights[0].title}” or “${row.highlights.at(-1).title}”?`)}</p>
    <details><summary>${t("给家长", "For grown-ups")}</summary>${row.parentDetail ?? row.parentNote}
      ${row.highlights?.map((h) => `<p>${h.title} · ${h.parent}</p>`).join('') ?? ''}</details>
    <h3>${t("同时期 · 年代相近", "Around the same time")}</h3>
    <div class="row">${[...eras, ...cards.slice(0, 4)].map(ui.chip).join('')}
      <button class="chip" data-moment="${ageOf(row)}">${t("对照五条时间线 →", "Compare all five timelines →")}</button>
    </div>
    <h3>${t("学科足迹", "Subjects")}</h3>${ui.subjects(row.disciplines)}
    ${chips(t("接着探索", "Keep exploring"), related)}`
}

const makeMilestones = all => all.map((row) => {
  const tier = highlights.includes(row.id) ? 1 : (row.tier ?? (points[row.id] ? 3 : 2))
  return {
    ...row,
    x: 100 * position(ageOf(row)),
    title: (isEn() ? undefined : abbreviations[row.id]) ?? row.name ?? row.title,
    tier,
    priority: (highlights.includes(row.id) ? 6 : 0) + (ERA_MAP[row.id] ? 1 : 0) - tier,
  }
})

export function mount(root, ui, hall, exhibit, restore) {
  const all = catalogue.map(localizeEntry)
  const milestones = makeMilestones(all)
  const rangeLabels = ['All time', 'Space and life', 'Dinosaurs', 'Civilizations', 'Chinese dynasties', 'Modern times']
  const $ = (s) => root.querySelector(s)
  root.innerHTML = `<section class="river-tools row" aria-label="${t("时间长河视图", "Timeline views")}">
    <div class="row modes"><button data-mode="3d">${t("3D 长河", "3D River")}</button><button data-mode="2d">${t("2D 目录", "2D Directory")}</button></div>
    <div class="row ranges">${Object.keys(ranges)
      .map((name, i) => `<button data-range="${name}">${t(name, rangeLabels[i])}</button>`)
      .join('')}</div>
    <div class="row zoom-bar"><button data-zoom="0.65" aria-label="${t("缩小", "Zoom out")}">−</button><button data-zoom="1.55" aria-label="${t("放大", "Zoom in")}">＋</button></div>
  </section>
  <div class="filters"><b>${t("学科足迹", "Subjects")}</b><div class="strip">
    <button data-filter="">${t("全部", "All")}</button>${DISCIPLINES.map(localizeDiscipline).map((s) => `<button data-filter="${s.id}" style="--tone:${s.color}">${s.name}</button>`).join('')}
  </div></div>
  <section class="river" aria-label="${t("三维时间长河", "3D River of Time")}">
    <div class="stage-window">
      <canvas aria-label="${t("拖动平移或转动视角，滚轮或双指缩放", "Drag to move or rotate. Scroll or pinch to zoom.")}"></canvas>
      <div class="milestones"></div>
    </div>
    <div class="time-bar">
      <div class="row"><small>${t("138 亿年前", "13.8 billion years ago")}</small><output></output><small>${t("今天", "Today")}</small></div>
      <input type="range" min="0" max="100" step="0.01" aria-label="${t("沿时间长河移动", "Move along the timeline")}">
    </div>
  </section>
  <section class="directory panel" hidden aria-label="${t("时间档案目录", "Timeline directory")}"></section>
  <section class="panel moment">
    <div class="row"><h2>${t("同一时间的世界", "Same Time Around the World")}</h2><strong class="date"></strong>
      <form class="row"><label>${t('定位年份','Jump to year')} <input type="number" required min="-13799997974" max="2026" value="-44" aria-label="${t("年份，公元前用负数", "Year, negative for BCE")}"></label>
        <button class="primary">${t("前往", "Go")}</button><small>${t("公元前用负数", "Use negative numbers for BCE")}</small></form></div>
    <div class="strip presets">${MOMENT_PRESETS.map(localizeMoment).map((m) => `<button data-age="${m.yearsAgo}">${m.title}</button>`).join('')}</div>
    <div class="world"></div>
  </section>
  <aside class="drawer panel" aria-label="${t("时间档案", "Time file")}" hidden>
    <button class="close" aria-label="${t("关闭", "Close")}">×</button><div class="entry"></div>
  </aside>`

  const drawer = $('.drawer'),
    host = $('.river'),
    directory = $('.directory')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  let timeline,
    disposed = false,
    mode,
    subject = '',
    preset = '全景',
    selected = '',
    moment = 2070
  let destination = [50, 1]
  let camera = restore?.camera

  function renderDirectory() {
    if (directory.hidden) return
    const [start, end] = ranges[preset] ?? ranges['全景']
    const list = all.filter(
      (row) =>
        ageOf(row) <= start &&
        ageOf(row) >= end &&
        (preset !== '中国朝代' || row.track === 'china') &&
        (!subject || row.disciplines.includes(subject)),
    )
    const opened = new Set([...directory.querySelectorAll('details[open]')].map((d) => d.dataset.track))
    if (!directory.children.length) restore?.opened?.forEach(id => opened.add(id))
    directory.innerHTML =
      [{ id: 'points', name: t("大转折", "Turning Points") }, ...TRACKS.map(localizeTrack)]
        .map((track) => {
          const entries = list.filter((r) => (points[r.id] ? track.id === 'points' : track.id === r.track))
          if (!entries.length) return ''
          return `<details data-track="${track.id}" ${opened.has(track.id) || entries.some((r) => r.id === selected) ? 'open' : ''}>
        <summary>${track.name} · ${entries.length}</summary>
        ${entries.map((r) => `<button class="catalog" data-card="${r.id}">${ui.discovered.has(r.id) ? '★ ' : ''}${r.name ?? r.title}<small>${r.years}</small></button>`).join('')}
      </details>`
        })
        .join('') || t('<p>这个时期暂无相关条目，试试全景。</p>', '<p>No entries here. Try All time.</p>')
  }
  function setMoment(age) {
    moment = age === 2026 ? 2025 : age
    $('.date').textContent = dateName(moment)
    $('form input').value = 2026 - moment
    $('.world').innerHTML = ui.contemporaryStrip(moment)
    for (const b of root.querySelectorAll('[data-age]'))
      b.classList.toggle('active', Number(b.dataset.age) === moment)
  }
  function markRange(name) {
    preset = name
    for (const b of root.querySelectorAll('[data-range]'))
      b.classList.toggle('active', b.dataset.range === name)
  }
  function travel(...args) {
    camera = null
    destination = args
    timeline?.fly(...args)
  }
  function range(name) {
    markRange(name)
    const [a, b] = ranges[name].map(position)
    const china = name === '中国朝代'
    if (name !== '全景') setMoment(yearsAt((a + b) / 2))
    const raised = name === '恐龙时代' || name === '近现代'
    travel(
      50 * (a + b),
      name === '全景' ? 1 : Math.min(0.96 / (b - a), china ? 3.4 : 4.15),
      china ? 'china' : null,
      china,
      raised ? 2.35 : 0,
    )
    renderDirectory()
  }
  function flyTo(age, track) {
    setMoment(age)
    markRange('')
    travel(position(age) * 100, 7, track)
    renderDirectory()
  }
  function close() {
    drawer.hidden = true
    selected = ''
    timeline?.choose('')
  }
  function showCard(id) {
    const row = CARD_MAP[id] ?? ERA_MAP[id] ?? points[id]
    if (!row) return
    selected = id
    $('.entry').innerHTML = detail(row, ui)
    drawer.hidden = false
    drawer.scrollTop = 0
    $('.close').focus({ preventScroll: true })
    timeline?.choose(id)
    if (mode === '3d') flyTo(ageOf(row), row.track)
    else {
      setMoment(ageOf(row))
      travel(position(moment) * 100, 7, row.track)
    }
  }
  function filter(id) {
    close()
    subject = id
    for (const b of root.querySelectorAll('[data-filter]')) {
      b.setAttribute('aria-pressed', String(b.dataset.filter === id))
      if (id && b.dataset.filter === id) b.scrollIntoView({ inline: 'nearest', block: 'nearest' })
    }
    timeline?.filter(id)
    if (id) range('全景')
    else renderDirectory()
  }
  function display(next) {
    mode = next
    host.hidden = $('.zoom-bar').hidden = mode === '2d'
    directory.hidden = !host.hidden
    for (const b of root.querySelectorAll('[data-mode]')) {
      b.classList.toggle('active', b.dataset.mode === mode)
      b.setAttribute('aria-pressed', String(b.dataset.mode === mode))
    }
    if (host.hidden) {
      timeline?.pause()
      renderDirectory()
    } else timeline?.resume()
  }
  function fallback() {
    display('2d')
    $('[data-mode="3d"]').disabled = true
    ui.toast(t("当前无法显示 3D 长河，已切换到时间目录。", "3D isn’t available here. Explore the directory instead."))
  }
  async function switchMode(next) {
    display(next)
    if (next === '2d' || timeline) return
    try {
      const { createTimeline } = await import('../scenes/timeline-3d.js')
      if (disposed || mode !== '3d' || timeline) return
      timeline = createTimeline(host, milestones, {
        reduced,
        discovered: ui.discovered,
        select: showCard,
        move: () => {
          if (preset) markRange('')
        },
        scrub: $('.time-bar input'),
        describe: (x) => dateName(yearsAt(x / 100)),
      })
      if (!timeline) return fallback()
      timeline.filter(subject)
      timeline.choose(selected)
      if (camera) timeline.restore(camera)
      else timeline.fly(...destination)
    } catch (error) {
      console.warn(error)
      fallback()
    }
  }
  $('canvas').onwebglcontextlost = fallback
  function keydown(e) {
    if (e.key === 'Escape' && !drawer.hidden) close()
  }
  document.addEventListener('keydown', keydown)
  root.addEventListener('click', (e) => {
    const button = e.target.closest('button')
    if (!button) return
    const { mode, zoom, range: name, filter: id, age, moment } = button.dataset
    if (mode || zoom || name || age || moment || button.matches('.close')) close()
    if (mode) switchMode(mode)
    if (zoom) timeline?.zoom(Number(zoom))
    if (name) range(name)
    if (id !== undefined) filter(id === subject ? '' : id)
    if (age) flyTo(Number(age))
    if (moment) {
      setMoment(Number(moment))
      $('.moment').scrollIntoView({ block: 'start' })
    }
  })
  $('form').onsubmit = (e) => {
    e.preventDefault()
    const year = Number($('form input').value)
    if (!year) return ui.toast(t("公元前 1 年之后是公元 1 年，请输入非零年份。", "1 BCE leads straight to 1 CE. Pick a year other than zero."))
    close()
    flyTo(2026 - year)
  }
  filter(restore?.subject ?? '')
  markRange(restore?.preset ?? preset)
  if (restore?.selected) showCard(restore.selected)
  setMoment(restore?.moment ?? moment)
  destination = restore?.destination ?? destination
  camera = restore?.camera
  return {
    ready: switchMode(restore?.mode ?? (reduced ? '2d' : '3d')),
    snapshot: () => ({
      mode, moment, selected, subject, preset, destination,
      camera: timeline?.snapshot() ?? camera,
      opened: [...directory.querySelectorAll('details[open]')].map(el => el.dataset.track),
    }),
    flyTo,
    showCard,
    filter,
    refreshStars() {
      timeline?.refreshStars()
      renderDirectory()
    },
    dispose() {
      disposed = true
      timeline?.dispose()
      document.removeEventListener('keydown', keydown)
    },
  }
}
