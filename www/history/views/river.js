import { localizeEntry, localizeHall, localizeTrack, riverText, milestoneName, milestoneDate, t } from '../i18n.js'
import { ALL_CARDS, CARD_MAP, ERA_MAP, HALL_MAP, TURNING_POINTS, TRACKS, getContemporaries } from '../data/index.js'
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

function rail(rows, human, text) {
  const labels = human ? `<div class="bank-labels"><b>${text.china}</b><small>${text.dynasties}</small><b>${text.world}</b></div>` : ''
  return `${labels}<div class="rail"><div class="channel ${human ? 'banks' : 'deep'}" style="--count:${rows.length}">
    ${current}
    ${rows.map((row, i) => {
      const dynasty = human && getContemporaries(row.yearsAgo).byTrack.china[0]
      const bank = row.track === 'china' ? 'upper' : 'lower'
      const emblem = emblems[row.id]
      return `<button data-id="${row.id}" class="${bank}" style="grid-column:${i + 1}">
        ${emblem ? `<svg viewBox="-34 -34 68 68" aria-hidden="true">${emblem}</svg>` : ''}
        <i></i><span><b>${milestoneName(row)}</b><small>${milestoneDate(row.yearsAgo)}</small></span>
      </button>
      ${human ? `<span class="dynasty" style="grid-column:${i + 1}">${dynasty ? localizeEntry(dynasty).name : text.early}</span>` : ''}`
    }).join('')}
  </div></div>`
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
    ${parallels(row, text)}
    <a class="visit" href="#hall/${row.hallId}/${row.exhibitId}">
      <svg viewBox="0 0 48 48" width="46" height="46" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6">
        <path d="M3 17L24 5 45 17ZM6 20H42M6 38H42M3 42H45M10 22V36M19 22V36M29 22V36M38 22V36"/>
      </svg><span>${hall.name}<b>${text.hall}</b></span>
    </a>
    ${related.length ? `<h3>${text.related}</h3><div class="row">${related.slice(0, 4).map(ui.chip).join('')}</div>` : ''}
  </aside>`
}

export function mount(root, ui, hall, exhibit, restore) {
  const text = riverText()
  const $ = s => root.querySelector(s)
  let era, selected
  root.innerHTML = `<div class="eras">${text.eras.map(([name, span], i) =>
    `<button data-era="${i}"><b>${name}</b><small>${span}</small></button>`).join('')}</div>
    <section class="river panel">
      <div class="stage"></div>
      <div class="steps"><button data-step="-1">← ${text.prev}</button>
        <button data-step="1">${text.next} →</button></div>
    </section>
    <article class="entry panel" tabindex="-1" aria-live="polite"></article>
    <details class="more panel"></details>`
  $('.steps').insertBefore(ui.badge, $('[data-step="1"]'))

  function changeEra(index) {
    era = index
    for (const tab of root.querySelectorAll('[data-era]')) tab.setAttribute('aria-pressed', Number(tab.dataset.era) === era)
    $('.stage').innerHTML = rail(highlights[era], era >= 2, text)
    const more = archive.filter(c => bandFor(c.yearsAgo) === era)
    $('.more').open = false
    $('.more').innerHTML = `<summary>${text.more} (${more.length})</summary><div>${more.map(localizeEntry).map(c =>
      `<button data-card="${c.id}">${c.name}<small>${c.years}</small></button>`).join('')}</div>`
  }

  function center(container, target) {
    if (!target) return
    const box = target.getBoundingClientRect()
    container.scrollTo({ left: container.scrollLeft + box.left - container.getBoundingClientRect().left +
      (box.width - container.clientWidth) / 2 })
  }
  function neighbor(step) {
    const i = sequence.indexOf(selected)
    if (i >= 0) return sequence[i + step]
    return step > 0 ? sequence.find(c => c.yearsAgo <= ageOf(selected))
      : sequence.findLast(c => c.yearsAgo >= ageOf(selected))
  }
  function nearest(rows, age) {
    const distance = c => Math.abs(c.yearsAgo - age)
    return rows.reduce((a, b) => distance(a) <= distance(b) ? a : b)
  }
  function select(row) {
    selected = row
    const index = bandFor(ageOf(row))
    if (era !== index) changeEra(index)
    for (const node of root.querySelectorAll('[data-id]')) node.setAttribute('aria-pressed', node.dataset.id === row.id)
    for (const button of root.querySelectorAll('[data-step]')) button.disabled = !neighbor(Number(button.dataset.step))
    $('.entry').innerHTML = detail(row, ui, text, era)
    center($('.eras'), $('.eras [aria-pressed=true]'))
    const rail = $('.rail')
    const activeBtn = rail.querySelector('[data-id][aria-pressed=true]')
    if (activeBtn) center(rail, activeBtn)
    else center(rail, rail.querySelector(`[data-id="${nearest(highlights[era], ageOf(row)).id}"]`))
  }
  function showCard(id) {
    const row = CARD_MAP[id] ?? ERA_MAP[id] ?? points[id]
    if (!row) return
    select(row)
    $('.entry').focus({ preventScroll: true })
    $('.entry').scrollIntoView({ block: 'start' })
  }
  root.onclick = event => {
    const button = event.target.closest('button')
    if (!button) return
    const { id, era, step } = button.dataset
    if (id) select(CARD_MAP[id])
    if (era) select(highlights[era][0])
    if (step) select(neighbor(Number(step)))
  }
  select(restore?.selected ?? sequence[0])
  $('.more').open = !!restore?.more
  return {
    showCard,
    flyTo(age) {
      showCard(nearest(ALL_CARDS, age).id)
    },
    snapshot: () => ({ selected, more: $('.more').open }),
  }
}
