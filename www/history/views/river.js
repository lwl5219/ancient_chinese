import { SEGMENTS, ERA_PRESETS, ageToU, yearToU, packLanes } from './river-scale.js'
import { camera } from './river-camera.js'
import { localizeEntry, localizeHall, localizeTrack, riverText, milestoneName, milestoneDate, rulerDate, t } from '../i18n.js'
import { CHINA_DYNASTIES, WORLD_ERAS, ALL_CARDS, CARD_MAP, ERA_MAP, HALL_MAP, TURNING_POINTS, TRACKS, getContemporaries } from '../data/index.js'
import { bands, bandFor } from '../data/highlights.js'

const ageOf = row => row.yearsAgo ?? Math.round((row.yearsAgoStart + row.yearsAgoEnd) / 2)
const byAge = (a, b) => ageOf(b) - ageOf(a)
const highlights = bands.map(band => band.ids.map(id => CARD_MAP[id]).sort(byAge))
const sequence = highlights.flat()
const archive = ALL_CARDS.filter(row => !sequence.includes(row)).sort(byAge)
const points = Object.fromEntries(TURNING_POINTS.map(row => [row.id, row]))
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

/* Layered washes stay behind the HTML grid, independent of label widths. */
const current = `<svg class="water" viewBox="0 0 1200 120" preserveAspectRatio="none" aria-hidden="true">
  <defs>
    <linearGradient id="wash" x2="0" y2="1">
      <stop stop-color="#93b5af"/><stop offset=".48" stop-color="#d7e6dc"/><stop offset="1" stop-color="#82aba8"/>
    </linearGradient>
    <path id="bend" d="M-20 51 C180 9 280 105 505 57 S775 31 928 57 S1100 84 1220 48"/>
  </defs>
  <path fill="url(#wash)" d="M-20 23 C170 -16 291 75 487 31 S735 3 927 29 S1090 53 1220 19
    L1220 91 C1090 137 986 111 900 91 S681 52 513 91 S166 48 -20 93Z"/>
  <g fill="none" stroke="#fffdf8">
    <use href="#bend" y="-32" stroke="#bb9347" opacity=".65"/>
    <use href="#bend" y="39" stroke="#bb9347" opacity=".55"/>
    <use href="#bend" y="-18" opacity=".72"/>
    <use href="#bend" y="23" opacity=".65"/>
    <use href="#bend" y="16" stroke="#44817d" opacity=".35"/>
    <use href="#bend" class="drift" stroke-width="2" stroke-dasharray="52 12 4 72"/>
    <use href="#bend" class="drift" y="9" stroke-dasharray="10 50 30 50"/>
  </g>
</svg>`

const emblems = {
  bigbang: `<circle r="8" fill="currentColor"/><circle r="14" stroke-dasharray="1 3"/>
    ${Array.from({length: 24}, (_, i) => `<path transform="rotate(${15*i})" d="M0 18V${i%3 ? 23 : 31}"/>`).join('')}`,
  supernova: '<circle r="23" stroke-dasharray="1 4"/><path d="M0 -32Q3 -3 29 0Q3 3 0 32Q-3 3 -29 0Q-3 -3 0 -32Z" fill="#f5e1b3"/><path d="M-15 -15L15 15M15 -15L-15 15"/>',
  solar_nebula: '<g transform="rotate(-24)"><ellipse rx="32" ry="16"/><ellipse rx="22" ry="10"/><circle r="6" fill="#d8a347"/><circle cx="22" r="3" fill="currentColor"/><circle cx="-26" cy="-9" r="4" fill="#fffdf8"/></g>',
  earth_moon_impact: '<circle cx="-4" cy="3" r="20" fill="#cee0d9"/><path d="M-20 -8l9 5 8 -3 5 7 -9 9 -2 9 -6 -11 2 -6 -9 -6M1 -16l-2 6 8 3 7 11"/><circle cx="20" cy="-20" r="6" fill="#efd7a4"/><path d="M-30 6A31 31 0 0 1 11 -25M30 -5A31 31 0 0 1 -10 30" stroke-dasharray="2 4"/>',
}

function parallels(row, text) {
  const age = ageOf(row)
  const { byTrack, cards } = getContemporaries(age, row.id)
  const nearby = getContemporaries(age).cards.filter(c => c.id !== row.id)
  const distance = c => Math.abs(c.yearsAgo - age)
  const neighbors = nearby.length ? nearby : ALL_CARDS.filter(c => c.id !== row.id)
    .sort((a, b) => distance(a) - distance(b))
  const links = items => items.map(localizeEntry).map(item =>
    `<button data-card="${item.id}"><b>${item.name}</b><small>${item.years}</small></button>`).join('')
  const group = (label, items) => items.length ? `<div><small>${label}</small>${links(items)}</div>` : ''
  const region = china => {
    const match = c => (c.track === 'china') === china
    const era = china ? byTrack.china : [...byTrack.west, ...byTrack.other]
    const card = cards.find(match) ?? nearby.find(match)
    return group(china ? text.china : text.world, [...era.slice(0, 1), ...(card ? [card] : [])])
  }
  const comparisons = age <= 5526 ? region(true) + region(false) : ''
  return `<section class="parallel"><h3>${text.parallel}</h3>${!nearby.length && !comparisons ? `<small>${text.nearest}</small>` : ''}${comparisons || links(neighbors.slice(0, 2))}</section>`
}

function detail(item, ui, text, era) {
  const row = localizeEntry(item)
  const source = points[row.id] ? localizeEntry(CARD_MAP[pointTopics[row.id]]) : row
  const related = row.highlights
    ? ALL_CARDS.filter(c => c.track === row.track && c.yearsAgo <= row.yearsAgoStart && c.yearsAgo >= row.yearsAgoEnd).sort(byAge)
    : source.related.map(id => CARD_MAP[id] ?? ERA_MAP[id]).filter(Boolean)
  const list = row.highlights?.map(h => `<b>${h.year} · ${h.title}</b> ${h.kid}`) ?? source.bullets
  const hall = localizeHall(HALL_MAP[row.hallId])
  const status = text.status[row.status]
  const track = localizeTrack(TRACKS.find(track => track.id === row.track)).name
  const label = era === 0 ? text.eras[era][0] : track + ' · ' + text.eras[era][0]
  return `<div>
    <small class="kicker">${label}</small>
    <h2>${row.name ?? row.title}</h2>
    <div class="row"><strong>${row.years}</strong>${status ? `<span class="badge badge-${row.status}">${status}</span>` : ''}</div>
    ${row.statusNote ? `<small>${row.statusNote}</small>` : ''}
    ${ui.hook(row.id, row.hook, row.oneLiner ?? row.whoSummary ?? row.summary)}
    ${row.capitals ? `<p>${t('都城','Capital')} · ${row.capitals}<br>${t('开创','Founder')} · ${row.founder}<br>${t('落幕','End')} · ${row.ending}</p>` : ''}
    ${row.region ? `<p>${t('地区','Region')} · ${row.region}</p>` : ''}
    ${source.kidStory ? `<p>${source.kidStory}</p>` : ''}
    <ul>${list.map(b => `<li>${b}</li>`).join('')}</ul>
    <details><summary>${text.parent}</summary>${row.parentDetail ?? row.parentNote}
      ${row.highlights?.map(h => `<p>${h.title} · ${h.parent}</p>`).join('') ?? ''}</details>
  </div><aside>
    ${row.highlights && row.track === 'china' ? `<a class="primary explore" href="#dynasty/${row.id}">${t('进入本朝专馆 →','Explore This Dynasty →')}</a>` : ''}
    ${parallels(row, text)}
    <a class="visit" href="#hall/${row.hallId}/${row.exhibitId}">
      <svg viewBox="0 0 48 48" width="46" height="46" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6">
        <path d="M3 17L24 5 45 17ZM6 20H42M6 38H42M3 42H45M10 22V36M19 22V36M29 22V36M38 22V36"/>
      </svg><span>${hall.name}<b>${text.hall}</b></span>
    </a>
    ${related.length ? `<h3>${text.related}</h3><div class="row">${related.slice(0, 4).map(ui.chip).join('')}</div>` : ''}
  </aside>`
}

const china = packLanes(CHINA_DYNASTIES)
const world = packLanes(WORLD_ERAS)
const priority = ['bigbang', 'earth_moon_impact', 'hydrothermal_life', 'cambrian', 'dino_impact',
  'lucy', 'sapiens', 'farming', 'cuneiform', 'qin_emperor', 'caesar', 'li_shimin', 'ai',
  'land_colonization', 'confucius', 'bi_sheng', 'zhenghe_ship', 'steam_engine', 'founding_prc']
const stories = [...new Set([...priority.map(id => CARD_MAP[id]), ...sequence])]
const pins = ['caesar', 'pyramids', 'western_rome', 'athens', 'alexander', 'gutenberg', 'columbus',
  'steam_engine', 'einstein', 'apollo_space', 'islam', 'newton'].map(id => CARD_MAP[id])
const clamp = (n, lo, hi) => Math.max(lo, Math.min(n, hi))

// Measure once per localized string, never during layout of individual DOM nodes.
function metrics() {
  const ctx = document.createElement('canvas').getContext('2d')
  const widths = new Map()
  return (label, size = 14) => {
    const key = size + ':' + label
    if (!widths.has(key)) {
      ctx.font = 'bold ' + size + 'px sans-serif'
      widths.set(key, Math.ceil(ctx.measureText(label).width) + 4)
    }
    return widths.get(key)
  }
}

function place(lanes, x, width, limit) {
  const left = clamp(x - width / 2, 2, limit - width - 2)
  const lane = lanes.findIndex(ranges => ranges.every(([a, b]) => left + width + 4 <= a || left >= b + 4))
  if (lane < 0) return
  lanes[lane].push([left, left + width])
  return { left, lane }
}

function ruler({ x, width, text, measure }) {
  const occupied = [[]]
  const major = [13.8e9, 0, 4096, 2247, 658, 66e6, 300000, 4.5e9, 540e6, 2025, 1408, 77]
  const minor = []
  let html = ''
  SEGMENTS.forEach(({ u0, u1, older, younger }, i) => {
    const start = x(u0), end = x(u1)
    if (end < 0 || start > width) return
    const base = [500e6, 0, 0, 200, 100, 50][i]
    const spacing = base * (end - start) / (older - younger)
    const step = spacing > 320 ? base / 10 : spacing > 160 ? base / 5 : spacing > 80 ? base / 2 : base
    const label = text.scale[i] ?? text.stepSize(step)
    const left = Math.max(4, start + 6)
    html += `<div class="scale-section" style="left:${start}px;width:${end-start}px"></div>`
    if (left + measure(label, 12) < Math.min(end, width)) {
      html += `<b style="left:${left}px">${label}</b>`
    }
    if (step) {
      for (let year = Math.ceil((2026 - older) / step) * step; year < 2026 - younger; year += step) {
        if (year) minor.push(2026 - year)
      }
    } else {
      for (let n = 1e3; n <= older; n *= 10) {
        for (let j = 1; j < 10; j++) if (j*n < older && j*n > younger) minor.push(j*n)
      }
    }
  })
  for (const age of new Set([...major, ...minor])) {
    const px = x(ageToU(age))
    if (px < -.01 || px > width + .01) continue
    const label = rulerDate(age)
    const slot = place(occupied, px, measure(label, 12), width)
    html += `<i style="left:${px}px"></i>`
    if (slot) html += `<span style="left:${slot.left}px">${label}</span>`
  }
  return html
}

function milestones(view, rows, lower = false) {
  const { width, x, selected, measure, zoom } = view
  const lanes = lower ? [[], []] : [[], [], [], []]
  const active = !selected.highlights && (!lower || rows.includes(selected))
  const ordered = active ? [selected, ...rows.filter(r => r !== selected)] : rows
  let html = ''
  for (const row of ordered) {
    const px = x(ageToU(ageOf(row)))
    if (px < -.01 || px > width + .01) continue
    const on = selected === row
    html += `<i class="pin" style="left:${px}px"></i>`
    if (!on && !lower && zoom < 1.8 && !priority.includes(row.id)) continue
    const name = milestoneName(row) ?? localizeEntry(row).title
    const w = Math.min(width - 4, Math.max(44, measure(name, lower ? 13 : 15) + 10))
    const slot = place(lanes, px, w, width)
    if (!slot) continue
    const top = (lower ? [0, 45] : [46, 108, 1, 153])[slot.lane]
    const axis = lower ? 44 : 99
    const edge = top < axis ? top + 40 : top + 4
    html += `<i class="stem" style="left:${px}px;top:${Math.min(axis, edge)}px;height:${Math.abs(edge-axis)}px"></i>
      <button data-id="${row.id}" aria-pressed="${on}" title="${milestoneDate(ageOf(row))}"
      style="left:${slot.left}px;top:${top}px;width:${w}px">${name}</button>`
  }
  return html
}

function periods(view, rows, hero) {
  const { x, width, selected, measure, text, zoom } = view
  const macro = hero && zoom < 1.45
  const visible = rows.filter(r => x(r.u1) > 0 && x(r.u0) < width)
  const lanes = [...new Set(visible.map(r => r.lane))].sort()
  const height = hero ? 55 : 45
  let html = ''
  for (const row of visible) {
    const { id, color } = row
    const { name, years } = localizeEntry(row)
    const left = x(row.u0), span = x(row.u1) - left
    const available = Math.min(width, left + span) - Math.max(left, 0)
    const full = hero && !rows.some(r => r !== row && r.u0 < row.u1 && row.u0 < r.u1)
    const top = lanes.indexOf(row.lane) * height
    const style = `left:${left}px;width:${span}px;top:${top}px;height:${full ? 110 : height}px;--color:${color}`
    const active = selected.id === id
    const compact = text.compact[id] ?? name
    const prefix = id === 'xia' ? '≈' : ''
    const size = hero && available >= 70 ? 17 : 14
    const label = [prefix + name, prefix + compact].find(s => measure(s, size) + 6 <= available)
    const dates = hero && measure(years, 12) + 8 <= available
    const caption = label && !macro ? `<span style="font-size:${size}px;left:${Math.max(0,-left)}px;width:${available}px">${label}${dates ? `<small>${years}</small>` : ''}</span>` : ''
    if (hero) {
      html += `<a class="period" data-span="${id}" data-id="${id}" href="#dynasty/${id}"
        aria-current="${active}" aria-label="${name} · ${years}" title="${name} · ${years}" style="${style}">${caption}</a>`
    } else if (span < 44) {
      html += `<div class="period" data-span="${id}" title="${name} · ${years}" style="${style}"></div>`
    } else {
      html += `<button class="period" data-id="${id}" aria-pressed="${active}" aria-label="${name} · ${years}"
        title="${name} · ${years}" style="${style}">${caption}</button>`
    }
  }
  if (macro) {
    const small = width * zoom < 1450
    const edges = (small ? [-2070, -221, 220, 907, 1368, 2026]
      : [-2070, -221, 220, 581, 907, 1368, 1912, 2026]).map(y => x(yearToU(y)))
    const groups = small ? text.shortGroups : text.groups
    groups.forEach((name, i) => {
      const span = edges[i+1] - edges[i]
      if (measure(name, 14) + 4 <= span) {
        html += `<strong style="left:${edges[i]+span/2}px">${name}</strong>`
      }
    })
  }
  return { html, height: hero ? 110 : lanes.length * height }
}

export function mount(root, ui, routeId, exhibit, restore) {
  const text = riverText()
  const measure = metrics()
  const $ = s => root.querySelector(s)
  let era, selected
  root.innerHTML = `<div class="eras strip">
    <button data-preset="overview">${text.overview}</button>
    ${text.jumps.map((name, i) => `<button data-era="${i}" data-preset="${i}" title="${text.eras[i].join(' · ')}">${name}</button>`).join('')}
    <button data-preset="dynasties">${text.dynasties}</button>
    </div>
    <section class="river panel">
      <div class="steps">
        <button data-step="-1" aria-label="${text.prev}">← <span>${text.prev}</span></button>
        <button data-step="1" aria-label="${text.next}"><span>${text.next}</span> →</button>
        <div class="zoom">
          <button data-zoom="-1" aria-label="${text.zoomOut}">−</button>
          <output></output><input type="range" min="1" step=".01" aria-label="${text.zoom}">
          <button data-zoom="1" aria-label="${text.zoomIn}">+</button>
        </div>
      </div>
      <div class="stage">
        <div class="ruler"></div>
        <div class="flow">${current}<div class="events"></div></div>
        <div class="history-bands">
          <h3>${text.dynasties}</h3><div class="china-band"></div>
          <h3>${text.worldBand}</h3><div class="world-pins"></div><div class="world-band"></div>
          <div class="guide" aria-label="${text.guide}"></div>
        </div>
      </div>
    </section>
    <details class="dynasty-index">
      <summary>${t('全部朝代专馆','All dynasty galleries')}</summary>
      <div>${CHINA_DYNASTIES.map(localizeEntry).map(d => `<a href="#dynasty/${d.id}" style="--tone:${d.color}">${d.name}</a>`).join('')}</div>
    </details>
    <article class="entry panel" tabindex="-1" aria-live="polite"></article>
    <details class="more panel"></details>`
  $('.steps').insertBefore(ui.badge, $('.zoom'))
  const stage = $('.stage')
  const cam = camera(stage, paint, restore?.camera)
  function paint(zoom, center, max) {
    const width = stage.clientWidth
    if (!width || !selected) return
    const x = u => width * (.5 + (u - center) * zoom)
    const view = { width, x, zoom, selected, measure, text }
    $('.zoom output').textContent = +zoom.toFixed(1) + '×'
    $('.zoom input').max = max
    $('.zoom input').value = zoom
    $('[data-zoom="-1"]').disabled = zoom <= 1
    $('[data-zoom="1"]').disabled = zoom >= max
    $('.ruler').innerHTML = ruler(view)
    $('.events').innerHTML = milestones(view, stories)
    const ancient = x(ageToU(5526)) > width
    $('.history-bands').hidden = ancient
    if (ancient) return
    $('.guide').style.left = clamp(x(ageToU(ageOf(selected))), -10, width + 10) + 'px'
    const space = x(china[0].u0)
    const emblem = emblems[selected.id]
    const intro = space > 125 && emblem ? `<div class="origin" style="width:${space}px">
      <svg viewBox="-34 -34 68 68" aria-hidden="true">${emblem}</svg>
      ${space > 270 ? `<div>${milestoneName(selected)}<small>${milestoneDate(ageOf(selected))}</small></div>` : ''}
    </div>` : ''
    $('.china-band').innerHTML = intro + periods(view, china, true).html
    const lower = periods(view, world, false)
    $('.world-band').innerHTML = lower.html
    $('.world-band').style.height = lower.height + 'px'
    $('.world-pins').innerHTML = milestones(view, pins, true)
  }

  function changeEra(index) {
    era = index
    const more = archive.filter(c => bandFor(c.yearsAgo) === era)
    $('.more').open = false
    $('.more').innerHTML = `<summary>${text.more} (${more.length})</summary><div>${more.map(localizeEntry).map(c =>
      `<button data-card="${c.id}">${c.name}<small>${c.years}</small></button>`).join('')}</div>`
  }
  function neighbor(step) {
    const i = sequence.indexOf(selected)
    if (i >= 0) return sequence[i + step]
    return step > 0 ? sequence.find(c => c.yearsAgo <= ageOf(selected))
      : sequence.findLast(c => c.yearsAgo >= ageOf(selected))
  }
  function select(row, preset = String(bandFor(ageOf(row)))) {
    selected = row
    const index = bandFor(ageOf(row))
    if (era !== index) changeEra(index)
    for (const tab of root.querySelectorAll('[data-preset]')) {
      tab.setAttribute('aria-pressed', tab.dataset.preset === preset)
      if (tab.dataset.preset === preset) {
        const strip = $('.eras')
        strip.scrollLeft = tab.offsetLeft + (tab.offsetWidth - strip.clientWidth) / 2
      }
    }
    for (const button of root.querySelectorAll('[data-step]')) button.disabled = !neighbor(Number(button.dataset.step))
    $('.entry').innerHTML = detail(row, ui, text, era)
    cam.draw()
  }
  function locate(row) {
    select(row)
    const span = row.highlights && ageToU(row.yearsAgoEnd) - ageToU(row.yearsAgoStart)
    const zoom = span ? Math.min(180 / (stage.clientWidth * span), .8 / span) : 6
    cam.fly(Math.max(3, zoom), ageToU(ageOf(row)))
  }
  function showCard(id) {
    const row = CARD_MAP[id] ?? ERA_MAP[id] ?? points[id]
    if (!row?.id) return
    locate(row)
    $('.river').scrollIntoView({ block: 'start', behavior: 'smooth' })
  }
  $('.zoom input').oninput = e => cam.set(+e.target.value)
  // Stage children ignore pointer events (see style.css), so a tap on the stage is
  // resolved to the control under the finger by geometry, then handled as before.
  function controlAt(x, y) {
    let hit = null
    for (const el of stage.querySelectorAll('button,[data-span]')) {
      const r = el.getBoundingClientRect()
      if (!(x >= r.left && x <= r.right && y >= r.top && y <= r.bottom)) continue
      // Later siblings and descendants paint above earlier ones.
      if (!hit || hit.contains(el) || (hit.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)) hit = el
    }
    return hit
  }
  root.onclick = event => {
    let button = event.target.closest('button,div[data-span]')
    if (!button && stage.contains(event.target) && event.detail) {
      button = controlAt(event.clientX, event.clientY)
      if (button?.matches('a[href]')) {
        if (!cam.moved()) location.hash = button.getAttribute('href')
        return
      }
    }
    if (!button) return
    const { id, span, preset, step, zoom } = button.dataset
    if (span) locate(ERA_MAP[span])
    if (id) {
      if (ERA_MAP[id] && !button.textContent) locate(ERA_MAP[id])
      else select(CARD_MAP[id] ?? ERA_MAP[id] ?? points[id])
    }
    if (preset) {
      const row = preset === 'overview' ? sequence[0] : preset === 'dynasties' ? ERA_MAP.xia : highlights[preset][0]
      select(row, preset)
      cam.frame(ERA_PRESETS[preset])
    }
    if (zoom) cam.step(1.5 ** Number(zoom))
    if (step) {
      const row = neighbor(Number(step))
      select(row)
      cam.fly(cam.snapshot().zoom, ageToU(row.yearsAgo))
    }
  }
  select(restore?.selected ?? sequence[0], restore?.preset ?? 'overview')
  if (!restore && routeId) showCard(routeId)
  $('.more').open = !!restore?.more
  return {
    showCard,
    flyTo(age) {
      const distance = c => Math.abs(c.yearsAgo - age)
      showCard(ALL_CARDS.reduce((a, b) => distance(a) <= distance(b) ? a : b).id)
    },
    snapshot: () => ({ selected, more: $('.more').open, camera: cam.snapshot(),
      preset: $('.eras [aria-pressed=true]').dataset.preset }),
    dispose: cam.dispose,
  }
}
