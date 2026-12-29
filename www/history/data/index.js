import { englishText } from '../i18n.js'
import { CHINA_DYNASTIES } from './dynasties.js'
import { WORLD_ERAS } from './world-eras.js'
import { COSMOS_LIFE_ENTRIES } from './entries-cosmos-life.js'
import { CHINA_ENTRIES } from './entries-china.js'
import { WORLD_MODERN_ENTRIES } from './entries-world-modern.js'
import { TRACKS, TURNING_POINTS } from './tracks.js'
import { HALLS } from './halls.js'

export { CHINA_DYNASTIES, WORLD_ERAS, COSMOS_LIFE_ENTRIES, CHINA_ENTRIES, WORLD_MODERN_ENTRIES }
export { TRACKS, TURNING_POINTS, HALLS }
export { DISCIPLINES, DISCIPLINE_MAP } from './disciplines.js'
export { DINOSAUR_SPECS, SIZE_REFS, MIGRATION_SITES } from './entries-cosmos-life.js'
export { WHICH_FIRST_PAIRS, SORT_CHALLENGES, QUIZ_QUESTIONS } from './games.js'

export const ALL_ERAS = [...CHINA_DYNASTIES, ...WORLD_ERAS]
export const ALL_CARDS = [...COSMOS_LIFE_ENTRIES, ...CHINA_ENTRIES, ...WORLD_MODERN_ENTRIES]

const byId = rows => Object.fromEntries(rows.map(row => [row.id, row]))
export const ERA_MAP = byId(ALL_ERAS)
export const CARD_MAP = byId(ALL_CARDS)
export const HALL_MAP = byId(HALLS)

const pointMap = byId(TURNING_POINTS)

/**
 * eras 保留所有并立或交界的时代。byTrack 是各轨道的时代数组，最近开始的排在前面。
 * 提供卡片、时代或转折的 id 时，附近卡片只取其他轨道。单独查询时保留所有轨道。
 * 卡片按代表时刻比较，避免把跨越多世纪的主题误当成每年都有的新事件。
 */
export function getContemporaries(yearsAgo, excludeId) {
  if (!Number.isFinite(yearsAgo) || yearsAgo < 0) throw new RangeError('距今年数应为非负有限数')
  const source = CARD_MAP[excludeId] ?? ERA_MAP[excludeId] ?? pointMap[excludeId]
  const eras = ALL_ERAS.filter(era => era.id !== excludeId &&
    era.yearsAgoEnd <= yearsAgo && yearsAgo <= era.yearsAgoStart)
    .sort((a, b) => a.yearsAgoStart - b.yearsAgoStart)
  const byTrack = {
    china: eras.filter(era => era.track === 'china'),
    west: eras.filter(era => era.track === 'west'),
    other: eras.filter(era => era.track === 'other'),
  }
  const windowYears = yearsAgo > 10000 ? yearsAgo * 0.1 : 150
  const distance = card => Math.abs(card.yearsAgo - yearsAgo)
  const cards = ALL_CARDS
    .filter(card => card.id !== excludeId && card.track !== source?.track && distance(card) <= windowYears)
    .sort((a, b) => distance(a) - distance(b))
  return { eras, byTrack, cards }
}

// 英文忽略大小写和重音，中英文都忽略标点、全半角和空格。
const normalize = value => value.normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
function indexText(fields) {
  const text = [fields.hook, fields.oneLiner, fields.whoSummary, fields.kidStory, fields.parentDetail,
    fields.parentNote, fields.statusNote, fields.founder, fields.capitals, fields.ending, fields.region,
    ...(fields.bullets ?? []), ...(fields.highlights ?? []).flatMap(h => [h.title, h.kid, h.parent])]
  return {
    name: normalize(fields.name), years: normalize(fields.years),
    aliases: (fields.aliases ?? []).map(normalize),
    summary: text.filter(Boolean).map(normalize).join(' '),
  }
}
const searchIndex = [...ALL_CARDS, ...ALL_ERAS].map(row => ({ row, ...indexText(row) }))

// 可省掉少数字（如“秦俑”），不把相隔很远的零散字母拼成另一个人名。
function closeMatch(term, field) {
  if (term.length < 2) return false
  const maxGap = /^[a-z]+$/.test(term) ? 1 : 2
  for (let start = field.indexOf(term[0]); start >= 0; start = field.indexOf(term[0], start + 1)) {
    let matched = 1
    const end = Math.min(field.length, start + term.length + maxGap)
    for (let i = start + 1; i < end; i++) {
      if (field[i] === term[matched]) matched++
      if (matched === term.length) return true
    }
  }
  return false
}

// Build the second index on the first search after the lazy import.
function englishIndex(entry) {
  const fields = englishText(entry.row)
  if (!fields) return
  return entry.en ??= indexText(fields)
}

function rank(entry, term) {
  if (!entry) return 0
  const { name, aliases, summary, years } = entry
  if (name === term) return 100
  if (aliases.includes(term)) return name.startsWith(term) ? 96 : 95
  if (name.startsWith(term)) return 90
  if (name.includes(term)) return 85
  if (aliases.some(alias => alias.startsWith(term))) return 80
  if (aliases.some(alias => alias.includes(term))) return 75
  if (summary.includes(term)) return 60
  if (years.includes(term)) return 55
  return 0
}

/** 返回原始卡片和时代对象，分数相同的条目保持录入顺序。 */
export function searchTimeline(query) {
  const term = normalize(String(query ?? ''))
  if (!term) return []
  const matches = searchIndex.map(entry => ({ row: entry.row, score: Math.max(rank(entry, term), rank(englishIndex(entry), term)) }))
    .filter(hit => hit.score > 0)
  if (!matches.length) {
    return searchIndex.filter(({ name, aliases, en }) =>
      closeMatch(term, name) || (en && closeMatch(term, en.name)) || aliases.some(alias => closeMatch(term, alias))
    ).map(entry => entry.row)
  }
  return matches
    .sort((a, b) => b.score - a.score)
    .map(hit => hit.row)
}

const universeAge = 13.8e9
const yearMs = 365 * 24 * 60 * 60 * 1000
const pad = (n, size = 2) => String(n).padStart(size, '0')

/** 将138亿年线性压缩为一个平年，按 UTC 拆分毫秒，月份从 1 开始。 */
export function yearsAgoToCalendar(yearsAgo) {
  if (!Number.isFinite(yearsAgo)) throw new RangeError('距今年数应为有限数')
  const clamped = Math.min(universeAge, Math.max(0, yearsAgo))
  const elapsed = Math.min(yearMs - 1, Math.floor((universeAge - clamped) / universeAge * yearMs))
  const instant = new Date(elapsed) // 1970 年是平年，纪元起点为 1 月 1 日零时 UTC。
  const month = instant.getUTCMonth() + 1
  const day = instant.getUTCDate()
  const hour = instant.getUTCHours()
  const minute = instant.getUTCMinutes()
  const second = instant.getUTCSeconds()
  const millisecond = instant.getUTCMilliseconds()
  const time = [hour, minute, second].map(n => pad(n)).join(':') + '.' + pad(millisecond, 3)
  return { month, day, hour, minute, second, millisecond, time, label: month + '月' + day + '日 ' + time }
}

export const COSMIC_CALENDAR_EVENTS = [
  ...TURNING_POINTS,
  ...['cmb', 'great_oxidation', 'land_colonization', 'diplodocus', 'dino_impact', 'lucy', 'sapiens',
    'qin_emperor', 'apollo_space'].map(id => CARD_MAP[id]),
  { id: 'today', name: '今天', yearsAgo: 0 },
].sort((a, b) => b.yearsAgo - a.yearsAgo).map(({ id, title, name, yearsAgo }) =>
  ({ id, title: title ?? name, yearsAgo, ...yearsAgoToCalendar(yearsAgo) }))

function moment(year, topic) {
  const date = (year < 0 ? '公元前 ' : '公元 ') + Math.abs(year) + ' 年'
  return { id: (year < 0 ? 'bce_' : 'ce_') + Math.abs(year), year, yearsAgo: 2026 - year, title: date + '：' + topic }
}

export const MOMENT_PRESETS = [
  moment(-44, '凯撒遇刺 · 西汉汉元帝'),
  moment(-221, '秦始皇统一中国'),
  moment(-500, '轴心时代 · 孔子与雅典'),
  moment(750, '盛唐 · 阿拉伯黄金时代'),
  moment(1050, '北宋科技高峰 · 欧洲中世纪'),
  moment(1500, '明朝 · 文艺复兴与大航海'),
  moment(1687, '清康熙 · 牛顿《原理》'),
  moment(1969, '阿波罗登月'),
]
