import {
  ensureEnData, isEn, setLang, onLangChange, t, localizeTrack, localizeDiscipline, localizeEntry,
} from './i18n.js'

const $ = (selector) => document.querySelector(selector)
$('#credits-open').onclick = () => $('#credits').showModal()
const main = $('main')
const loader = $('#boot-loader')
const toggle = $('#lang-toggle')
const search = $('#global-search')
const results = $('#search-results')
const labels = [
  ['#boot-loader a', '← Home'], ['#boot-loader b', 'Lucca’s River of Time'],
  ['h1', 'Lucca’s River of Time'], ['.links a:first-child', 'Planetarium →'], ['.links a:last-child', '← Home'],
  ['#reference-year', 'LUCCA / River of Time · Dates relative to 2026'],
  ['#credits-open', 'Model credits'], ['#credits-title', 'Model credits'],
  ['#credits a', 'Download the full source list ↓'], ['footer summary', 'Dates and production notes'],
  ['footer details p:first-of-type', 'Deep time uses scientific estimates. Legends, disputed dates and hypotheses are marked. Dynasties can overlap and their boundaries vary by source.'],
  ['footer details p:nth-of-type(2)', 'Long events use a representative date. The scale changes along the river. BCE years use negative numbers, so intervals across eras are approximate.'],
]
const staticText = labels.map(([selector, en]) => [$(selector).firstChild, en])
document.querySelectorAll('nav a').forEach((link, i) => staticText.push([link.lastChild,
  ['River of Time', '3D Halls', 'Cosmic Calendar', 'Subject Gates', 'History Games'][i]]))
const production = $('footer details p:last-child')
staticText.push([production.firstChild, 'Models made with Blender. Real-time rendering by '],
  [production.lastChild, '. Colors, sizes and motion are illustrations.'])
const originals = staticText.map(([node]) => node.nodeValue)
const facts = [...document.querySelectorAll('.time-facts span')]
const originalFacts = facts.map(el => el.textContent)
function renderHeader(data) {
  staticText.forEach(([node, en], i) => { node.nodeValue = t(originals[i], en) })
  facts.forEach((el, i) => { el.textContent = t(originalFacts[i], data?.loaderFacts[i] ?? '') })
  if (loader.hidden) $('#boot-status').textContent = t('准备好了，出发吧！', 'Ready to explore!')
  document.querySelectorAll('#credits p').forEach((el, i) => {
    el.dataset.zh ??= el.textContent
    el.textContent = t(el.dataset.zh, data?.credits[i])
  })
  toggle.setAttribute('aria-pressed', String(isEn()))
  toggle.setAttribute('aria-label', t('Switch to English', 'Switch to Chinese'))
  search.placeholder = t('搜人物、朝代、事件或发明，如：凯撒、孔子、霸王龙、西汉…', 'Search for Caesar, Confucius, T. rex, Western Han…')
  search.setAttribute('aria-label', t('搜索时间长河', 'Search the River of Time'))
  $('nav').setAttribute('aria-label', t('时间长河导航', 'Museum navigation'))
  $('#credits button').setAttribute('aria-label', t('关闭致谢', 'Close credits'))
  meter.setAttribute('aria-label', t('载入进度', 'Loading progress'))
}
const meter = loader.querySelector('[role=progressbar]')
let percent = 0
function progress(value, status) {
  percent = Math.max(percent, value)
  loader.style.setProperty('--loaded', percent / 100)
  meter.setAttribute('aria-valuenow', percent)
  $('#loader-pct').textContent = percent + '%'
  $('#boot-status').textContent = status
}

progress(25, t("正在整理年代与展品…", "Gathering stories and exhibits…"))
if (isEn()) renderHeader()
const [catalogue, translations] = await Promise.all([import('./data/index.js'), ensureEnData().catch(async error => {
  console.error(error)
  await setLang('zh')
})])
const { searchTimeline, DISCIPLINE_MAP, TRACKS, getContemporaries } = catalogue
renderHeader(translations)
progress(60, t("正在连接五条时间线…", "Linking five timelines…"))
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
  badge.textContent = t(`★ 已点亮 ${discovered.size} 颗时间星`, `★ ${discovered.size} time ${discovered.size === 1 ? "star" : "stars"}`)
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
      <b>${question}</b><span>${lit ? t("★ 再看答案", "★ See the answer again") : t("☆ 揭晓答案，点亮时间星", "☆ See the answer and light a star")}</span>
    </button><p hidden>${answer}</p></div>`
}

function subjects(ids) {
  return `<div class="row subjects">${ids
    .map((id) => {
      const s = localizeDiscipline(DISCIPLINE_MAP[id])
      return `<button data-subject="${id}" style="--tone:${s.color}">${s.name}</button>`
    })
    .join('')}</div>`
}

function chip(row) {
  const item = localizeEntry(row)
  return `<button class="chip" data-card="${item.id}" title="${item.years}">${item.name ?? item.title}</button>`
}

function contemporaryStrip(age, compact = false) {
  const { byTrack, cards } = getContemporaries(age)
  const tracks = compact && age <= 5526 ? TRACKS.slice(2) : TRACKS
  return `<div class="contemporaries ${compact ? 'compact' : ''}">${tracks.map(localizeTrack)
    .map((track) => {
      const eras = byTrack[track.id] ?? []
      const near = cards.filter((c) => c.track === track.id).slice(0, compact ? 1 : 3).map(localizeEntry)
      const context = {
        cosmos: age > 4.54e9 ? t("地球还未形成", "Earth hasn’t formed yet") : t("地球绕太阳公转", "Earth orbits the Sun"),
        life: age > 3.7e9 ? t("寻找最早的生命痕迹", "Looking for the earliest signs of life") : age < 11000 ? t("智人与农作物", "People grow crops") : t("生命在演化", "Life is evolving"),
      }
      return `<div style="--tone:${track.color}"><b>${track.name}</b>
      ${eras.map(chip).join('')}
      ${near.map((c) => `<div><small>${c.yearsAgo === age ? t("此时", "At this time") : t("前后", "Around this time")} · ${c.years}</small>${chip(c)}</div>`).join('')}
      ${!eras.length && !near.length ? `<small>${context[track.id] ?? (age > 5526 ? t("早于本馆文明纪年", "Before our records for this region") : t("这一刻暂无记录", "No entry for this moment"))}</small>` : ''}
    </div>`
    })
    .join('')}</div>`
}

const ui = { discovered, hook, subjects, chip, contemporaryStrip, toast }
let active, view
let navigation = 0
async function route(restore = null) {
  const ticket = ++navigation
  clearTimeout(toastTimer)
  $('#toast').textContent = ''
  const [page, hall, exhibit] = location.hash.slice(1).split('/')
  const next = page === 'hall' ? 'halls' : Object.hasOwn(pages, page) ? page : 'river'
  if (!restore && active === next) {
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
  view = pageModule.mount(root, ui, hall, exhibit, restore)
  window.scrollTo(0, restore?.scroll ?? 0)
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
    button.querySelector('span').textContent = answer.hidden ? t("★ 再看答案", "★ See the answer again") : t("★ 收起答案", "★ Hide answer")
    button.parentElement.classList.add('lit')
    discover(id)
  }
  if (card) (await goRiver())?.showCard(card)
  if (subject) (await goRiver())?.filter(subject)
  if (locate) (await goRiver())?.flyTo(Number(locate))
})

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
  hits = searchTimeline(search.value).map(localizeEntry)
  results.innerHTML =
    hits
      .map(
        (row, i) =>
          `<button role="option" tabindex="-1" id="hit-${i}" data-index="${i}">${row.name}<small>${row.years}</small></button>`,
      )
      .join('') || t('<p>还没找到，试试「凯撒」或「西汉」。</p>', '<p>Try “Caesar” or “Western Han”.</p>')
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
window.addEventListener('hashchange', () => route())
onLangChange(async lang => {
  const url = new URL(location.href)
  if (url.searchParams.has('lang')) {
    url.searchParams.set('lang', lang)
    history.replaceState(history.state, '', url)
  }
  renderHeader(await ensureEnData())
  countStars()
  if (search.value.trim()) find()
  const restore = {
    ...view?.snapshot?.(),
    scroll: window.scrollY,
    answer: main.querySelector('[data-discover][aria-expanded="true"]')?.dataset.discover,
    parent: !!main.querySelector('.entry details[open], .hall-info details[open]'),
  }
  const current = await route(restore)
  const hookButton = main.querySelector('[data-discover]')
  if (restore.answer && hookButton?.dataset.discover === restore.answer) hookButton.click()
  const parent = main.querySelector('.entry details, .hall-info details')
  if (parent) parent.open = restore.parent
  await current?.ready
})
toggle.onclick = async () => {
  toggle.disabled = true
  try {
    await setLang(t('en', 'zh'))
  } catch (error) {
    console.error(error)
    toast(t('语言切换失败，请重试。', 'Couldn’t switch languages. Please try again.'))
  } finally {
    toggle.disabled = false
  }
}
const initialView = await route()
progress(82, t("正在点亮时间星…", "Lighting up the time stars…"))
await initialView?.ready
progress(100, t("准备好了，出发吧！", "Ready to explore!"))
if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
  loader.classList.add('done')
  loader.hidden = true
} else {
  loader.classList.add('done')
  setTimeout(() => {
    loader.hidden = true
  }, 400)
}
