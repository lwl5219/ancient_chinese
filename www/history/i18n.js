const key = 'lucca-history-lang'
const valid = value => value === 'en' || value === 'zh'
const query = new URLSearchParams(globalThis.location?.search).get('lang')
let lang = valid(query) ? query : 'zh'
try {
  if (valid(query)) localStorage.setItem(key, query)
  else if (localStorage.getItem(key) === 'en') lang = 'en'
} catch { /* Storage may be disabled. */ }

export const getLang = () => lang
export const isEn = () => lang === 'en'
export const t = (zh, en) => isEn() ? en : zh

function documentLanguage() {
  if (typeof document === 'undefined') return
  document.documentElement.lang = t('zh-CN', 'en')
  document.title = t('Lucca 时间长河 · 从宇宙大爆炸到今天', "Lucca's River of Time · From the Big Bang to Today")
}
documentLanguage()

let loading, english
export function ensureEnData() {
  if (!isEn()) return Promise.resolve()
  loading ??= Promise.all([
    import('./data/en/cards-china.js'),
    import('./data/en/cards-world.js'),
    import('./data/en/cards-cosmos.js'),
    import('./data/en/meta.js'),
  ]).then(([china, world, cosmos, meta]) => {
    english = { ...meta, cards: { ...china.default, ...world.default, ...cosmos.default } }
    return english
  }).catch(error => {
    loading = undefined
    throw error
  })
  return loading
}

const listeners = new Set()
export function onLangChange(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
let revision = 0
export async function setLang(value) {
  if (!valid(value)) return
  const ticket = ++revision
  const previous = lang
  lang = value
  try {
    await ensureEnData()
  } catch (error) {
    if (ticket === revision) lang = previous
    throw error
  }
  if (ticket !== revision) return
  try { localStorage.setItem(key, lang) } catch { /* Keep the in-memory preference. */ }
  documentLanguage()
  await Promise.all([...listeners].map(fn => fn(lang)))
}

export const englishText = row => english?.cards[row.id] ?? english?.eras[row.id]
function translated(row, fields) {
  if (!isEn() || !fields) return row
  const result = { ...row, ...fields }
  if (row.aliases) result.aliases = row.aliases.filter(alias => !/\p{Script=Han}/u.test(alias))
  if (row.keyEvents) result.keyEvents = result.highlights
  return result
}
export const localizeCard = row => translated(row, english?.cards[row.id])
export const localizeEra = row => translated(row, english?.eras[row.id])
export const localizeTurningPoint = row => translated(row, english?.points[row.id])
export const localizeEntry = row => translated(row, englishText(row) ?? english?.points[row.id])
export const localizeExhibit = row => translated(row, english?.exhibits[row.id])
export const localizeHall = row => isEn() ? {
  ...translated(row, english?.halls[row.id]), exhibits: row.exhibits.map(localizeExhibit),
} : row
export const localizeTrack = row => translated(row, english && { name: english.tracks[row.id] })
export const localizeDiscipline = row => translated(row, english?.disciplines[row.id])
export const localizeMoment = row => translated(row, english && { title: english.moments[row.id] })
export const localizeDinosaur = row => translated(row, english?.dinosaurs[row.id])
export const localizeSizeRef = row => translated(row, english?.sizes[row.id])
export const localizeMigrationSite = row => translated(row, english?.sites[row.id])
const months = 'January February March April May June July August September October November December'.split(' ')
export const monthName = month => t(month + ' 月', months[month - 1])
export function localizeCalendarEvent(row) {
  if (!isEn()) return row
  const title = english?.calendar[row.id]
  return { ...row, ...(title && { title }), label: monthName(row.month) + ' ' + row.day + ' ' + row.time }
}
export function localizeGameItem(type, item) {
  if (!isEn() || !english) return item
  const group = { pair: 'pairs', whichFirst: 'pairs', sort: 'sorts', quiz: 'quizzes' }[type] ?? type
  const fields = english[group]?.[item.id] ??
    (item.items ? english.sorts : item.options ? english.quizzes : english.pairs)[item.id]
  const result = translated(item, fields)
  if (fields?.items) result.items = item.items.map((part, i) => ({ ...part, ...fields.items[i] }))
  return result
}
