const $ = (selector) => document.querySelector(selector)
const main = $('main')
const loader = $('#boot-loader')
const meter = loader.querySelector('[role=progressbar]')
let percent = 0
function progress(value, status) {
  percent = Math.max(percent, value)
  loader.style.setProperty('--loaded', percent / 100)
  meter.setAttribute('aria-valuenow', percent)
  $('#loader-pct').textContent = percent + '%'
  $('#boot-status').textContent = status
}

progress(25, '正在整理年代与展品…')
const { searchTimeline, DISCIPLINE_MAP, TRACKS, getContemporaries } = await import('./data/index.js')
progress(60, '正在连接五条时间线…')
const pages = {
  river: () => import('./views/river.js'),
  halls: () => import('./views/hall-view.js'),
  calendar: () => import('./views/calendar.js'),
  disciplines: () => import('./views/disciplines-view.js'),
  games: () => import('./views/games-view.js'),
}
const key = 'lucca-history-discovered-v1'
let discovered = new Set()
try {
  const saved = JSON.parse(localStorage.getItem(key))
  if (Array.isArray(saved)) discovered = new Set(saved.filter((id) => typeof id === 'string'))
} catch {
  /* Discovery still works for this visit. */
}

const badge = $('#discovery-badge')
function countStars() {
  badge.textContent = `★ 已点亮 ${discovered.size} 颗时间星`
}
countStars()
function discover(id) {
  if (discovered.has(id)) return
  discovered.add(id)
  try {
    localStorage.setItem(key, JSON.stringify([...discovered]))
  } catch {
    /* Private browsing */
  }
  countStars()
  badge.classList.remove('pop')
  void badge.offsetWidth
  badge.classList.add('pop')
  view?.refreshStars?.()
}

let toastTimer
function toast(message) {
  clearTimeout(toastTimer)
  $('#toast').textContent = message
  toastTimer = setTimeout(() => {
    $('#toast').textContent = ''
  }, 3600)
}

// Only curated catalogue data is used to generate markup. The URL and search input stay out of it.
function hook(id, question, answer) {
  const lit = discovered.has(id)
  return `<div class="hook-box ${lit ? 'lit' : ''}">
    <button data-discover="${id}" aria-expanded="false">
      <b>${question}</b><span>${lit ? '★ 再看答案' : '☆ 揭晓答案，点亮时间星'}</span>
    </button><p hidden>${answer}</p></div>`
}

function subjects(ids) {
  return `<div class="row subjects">${ids
    .map((id) => {
      const s = DISCIPLINE_MAP[id]
      return `<button data-subject="${id}" style="--tone:${s.color}">${s.name}</button>`
    })
    .join('')}</div>`
}

function chip(item) {
  return `<button class="chip" data-card="${item.id}" title="${item.years}">${item.name ?? item.title}</button>`
}

function contemporaryStrip(age, compact = false) {
  const { byTrack, cards } = getContemporaries(age)
  const tracks = compact && age <= 5526 ? TRACKS.slice(2) : TRACKS
  return `<div class="contemporaries ${compact ? 'compact' : ''}">${tracks
    .map((track) => {
      const eras = byTrack[track.id] ?? []
      const near = cards.filter((c) => c.track === track.id).slice(0, compact ? 1 : 2)
      const context = {
        cosmos: age > 4.54e9 ? '地球还未形成' : '地球绕太阳公转',
        life: age > 3.7e9 ? '寻找最早的生命痕迹' : age < 11000 ? '智人与农作物' : '生命在演化',
      }
      return `<div style="--tone:${track.color}"><b>${track.name}</b>
      ${eras.map(chip).join('')}
      ${near.map((c) => `<div><small>${c.yearsAgo === age ? '此时' : '前后'} · ${c.years}</small>${chip(c)}</div>`).join('')}
      ${!eras.length && !near.length ? `<small>${context[track.id] ?? (age > 5526 ? '早于本馆文明纪年' : '这一刻暂无记录')}</small>` : ''}
    </div>`
    })
    .join('')}</div>`
}

const ui = { discovered, hook, subjects, chip, contemporaryStrip, toast }
let active, view
let navigation = 0
async function route() {
  const ticket = ++navigation
  clearTimeout(toastTimer)
  $('#toast').textContent = ''
  const [page, hall, exhibit] = location.hash.slice(1).split('/')
  const next = page === 'hall' ? 'halls' : Object.hasOwn(pages, page) ? page : 'river'
  if (active === next) {
    if (next === 'halls') view.open(hall, exhibit)
    return view
  }
  const pageModule = await pages[next]()
  if (ticket !== navigation) return
  view?.dispose?.()
  active = next
  for (const a of document.querySelectorAll('nav a')) {
    if (a.hash === '#' + active) a.setAttribute('aria-current', 'page')
    else a.removeAttribute('aria-current')
  }
  main.replaceChildren()
  const root = document.createElement('div')
  main.append(root)
  view = pageModule.mount(root, ui, hall, exhibit)
  window.scrollTo(0, 0)
  return view
}

function goRiver() {
  if (location.hash && location.hash !== '#river') history.pushState(null, '', '#river')
  return route()
}

main.addEventListener('click', async (event) => {
  const button = event.target.closest('button')
  if (!button) return
  const { discover: id, card, subject, locate } = button.dataset
  if (id) {
    const answer = button.nextElementSibling
    answer.hidden = !answer.hidden
    button.setAttribute('aria-expanded', String(!answer.hidden))
    button.querySelector('span').textContent = answer.hidden ? '★ 再看答案' : '★ 收起答案'
    button.parentElement.classList.add('lit')
    discover(id)
  }
  if (card) (await goRiver())?.showCard(card)
  if (subject) (await goRiver())?.filter(subject)
  if (locate) (await goRiver())?.flyTo(Number(locate))
})

const search = $('#global-search')
const results = $('#search-results')
let hits = [],
  index = 0
function closeSearch() {
  results.hidden = true
  search.setAttribute('aria-expanded', 'false')
  search.removeAttribute('aria-activedescendant')
}
async function selectHit(i) {
  const hit = hits[i]
  if (!hit) return
  closeSearch()
  search.value = ''
  search.blur()
  const river = await goRiver()
  river?.showCard(hit.id)
}
function highlight(i) {
  if (!hits.length) return
  index = (i + hits.length) % hits.length
  for (const [n, el] of [...results.children].entries()) el.setAttribute('aria-selected', String(n === index))
  search.setAttribute('aria-activedescendant', 'hit-' + index)
  results.children[index].scrollIntoView({ block: 'nearest' })
}
function find() {
  if (!search.value.trim()) return closeSearch()
  hits = searchTimeline(search.value)
  results.innerHTML =
    hits
      .map(
        (row, i) =>
          `<button role="option" tabindex="-1" id="hit-${i}" data-index="${i}">${row.name}<small>${row.years}</small></button>`,
      )
      .join('') || '<p>还没找到，试试「凯撒」或「西汉」。</p>'
  results.hidden = false
  search.setAttribute('aria-expanded', 'true')
  highlight(0)
}
search.addEventListener('input', find)
search.addEventListener('focus', find)
search.addEventListener('keydown', (e) => {
  if (e.isComposing) return
  if (e.key === 'Escape') {
    e.preventDefault()
    closeSearch()
  }
  if (e.key === 'Tab') closeSearch()
  if (results.hidden) return
  if (e.key === 'Enter') selectHit(index)
  if (['ArrowUp', 'ArrowDown'].includes(e.key)) {
    e.preventDefault()
    highlight(index + (e.key === 'ArrowUp' ? -1 : 1))
  }
})
results.addEventListener('click', (e) => {
  const option = e.target.closest('[data-index]')
  if (option) selectHit(Number(option.dataset.index))
})
document.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('.search')) closeSearch()
})
window.addEventListener('hashchange', route)
await route()
progress(100, '准备好了，出发吧！')
if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
  loader.classList.add('done')
  loader.hidden = true
} else {
  setTimeout(() => {
    loader.classList.add('done')
    setTimeout(() => { loader.hidden = true }, 400)
  }, 200)
}
