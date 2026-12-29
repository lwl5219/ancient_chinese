const key = 'lucca-lang'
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
export function localizeEntry(row) {
  if (!isEn() && row.id === 'caesar') return { ...row, years: row.years.split('（')[0] }
  return translated(row, englishText(row) ?? english?.points[row.id])
}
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

export function riverText() {
  return {
    overview: t('全景', 'Overview'),
    jumps: t(['宇宙与地球', '生命与恐龙', '人类与文明', '古典帝国', '唐宋与复兴', '科学与现代'],
      ['Cosmos', 'Life', 'Early humans', 'Classical', 'Tang & beyond', 'Modern']),
    zoom: t('缩放', 'Zoom'), zoomIn: t('放大', 'Zoom in'), zoomOut: t('缩小', 'Zoom out'),
    guide: t('同时期对齐线', 'Same time in both bands'),
    worldBand: t('世界历史', 'World history'),
    stepSize: n => t('每格 ' + n + ' 年', n + ' years / tick'),
    scale: t(['跨越 98 亿年', '40亿 → 600万年前', '600万年前 → 前2070'],
      ['9.8B years', '4B → 6M years ago', '6M years ago → 2070 BCE']),
    shortGroups: t(['夏商周', '秦汉', '魏晋隋唐', '宋元', '明清至今'], ['Zhou', 'Han', 'Tang', 'Song', 'Ming–Qing']),
    groups: t(['夏商周', '秦汉', '魏晋南北朝', '隋唐', '宋元', '明清', '现代'],
      ['Xia–Zhou', 'Qin–Han', 'Jin', 'Tang', 'Song', 'Ming–Qing', 'Now']),
    compact: t({ legend: '传说', spring_autumn: '春秋', warring: '战国', jin_e: '东晋', five_dynasties: '五代',
      roc: '民国', prc: '新中国', mesopotamia: '两河', india: '古印度', persia: '波斯', maya: '玛雅',
      greece: '希腊', rome: '古罗马', medieval: '中世纪', arab: '阿拉伯', renaissance: '文艺复兴',
      enlightenment: '科学革命', industrial: '工业', modern: '现代' },
      { legend: 'Myth', xia: 'Xia', shang: 'Shang', zhou_w: 'Zhou', qin: 'Qin', xin: 'Xin',
        sui: 'Sui', tang: 'Tang', yuan: 'Yuan', ming: 'Ming', qing: 'Qing', spring_autumn: 'Spring', warring: 'States', han_w: 'W. Han', han_e: 'E. Han',
        three_kingdoms: 'Three', jin_w: 'W. Jin', jin_e: 'E. Jin', north_south: 'N/S', five_dynasties: 'Five',
        song_n: 'N. Song', song_s: 'S. Song', roc: 'ROC', prc: 'PRC', mesopotamia: 'Sumer', egypt: 'Egypt',
        india: 'India', persia: 'Persia', maya: 'Maya', greece: 'Greece', rome: 'Rome', medieval: 'Byzantium',
        arab: 'Arabia', renaissance: 'Renaissance', enlightenment: 'Science', industrial: 'Industry', modern: 'Today' }),
    eras: [
      [t('宇宙与地球', 'Cosmos & Earth'), t('138亿至40亿年前', '13.8–4 billion years ago')],
      [t('生命与恐龙', 'Life & Dinosaurs'), t('40亿至600万年前', '4 billion–6 million years ago')],
      [t('早期人类与古文明', 'Early Humans & Ancient Civilizations'), t('600万年前至前800年', '6 million years ago–800 BCE')],
      [t('轴心时代与古典帝国', 'Classical China & West'), t('前800年至公元500年', '800 BCE–500 CE')],
      [t('盛唐宋元与文艺复兴', 'Tang-Song to Renaissance'), t('500年至1500年', '500–1500 CE')],
      [t('科学、工业与现代', 'Science, Industry & Modern'), t('1500年至今', '1500–today')],
    ],
    china: t('中国', 'China'), world: t('西方与世界', 'West & World'),
    dynasties: t('中国朝代', 'Chinese dynasties'), early: t('史前', 'Prehistory'),
    nearest: t('年代最接近的记录', 'Nearest records in time'),
    parallel: t('同一时期的世界', 'Around the same time'),
    more: t('探索本时代更多事件', 'More in this era'),
    prev: t('上一个', 'Prev'), next: t('下一个', 'Next'),
    hall: t('进入 3D 展厅 →', 'Visit the 3D hall →'),
    related: t('接着探索', 'Keep exploring'), parent: t('给家长', 'For grown-ups'),
    status: { legend: t('传说', 'Legend'), debated: t('尚有争议', 'Debated'), hypothesis: t('科学假说', 'Hypothesis') },
  }
}

const shortNames = {
  supernova: ['超新星', 'Supernovas'], solar_nebula: ['太阳系诞生', 'Solar System'],
  earth_moon_impact: ['地球诞生', 'Early Earth'], hydrothermal_life: ['生命起源', 'First Life'],
  great_oxidation: ['大氧化事件', 'Great Oxidation'], cambrian: ['寒武纪大爆发', 'Cambrian Explosion'],
  land_plants: ['植物登陆', 'Land Plants'], land_colonization: ['鱼类登陆', 'Fish on Land'],
  permian: ['二叠纪末大灭绝', 'Great Dying'], eoraptor: ['始盗龙', 'Eoraptor'],
  trex: ['霸王龙', 'T. rex'], dino_impact: ['恐龙灭绝', 'Dinosaur Extinction'],
  lucy: ['露西', 'Lucy'], fire_cooking: ['用火与熟食', 'Early Cooking'], sapiens: ['智人', 'Homo sapiens'],
  farming: ['农业革命', 'Farming'], neolithic: ['仰韶与良渚', 'Yangshao & Liangzhu'],
  cuneiform: ['楔形文字', 'Cuneiform'], pyramids: ['吉萨金字塔', 'Giza Pyramids'],
  athens: ['雅典民主', 'Athens'], buddha: ['释迦牟尼', 'The Buddha'], alexander: ['亚历山大大帝', 'Alexander'],
  euclid: ['欧几里得', 'Euclid'], great_wall: ['万里长城', 'Great Wall'],
  silk_road: ['丝绸之路', 'Silk Roads'], cai_lun: ['蔡伦与造纸术', 'Cai Lun'],
  western_rome: ['西罗马灭亡', 'Fall of Rome'], grand_canal: ['隋大运河', 'Grand Canal'],
  li_shimin: ['唐太宗', 'Tang Taizong'], islam: ['阿拉伯黄金时代', 'Islamic Golden Age'],
  zhao_kuangyin: ['赵匡胤建宋', 'Song Founded'], bi_sheng: ['活字印刷', 'Movable Type'],
  compass: ['指南针', 'Compass'], mongols: ['忽必烈建元', 'Kublai Khan'],
  zhenghe_ship: ['郑和下西洋', 'Zheng He'], gutenberg: ['古腾堡印刷机', 'Printing Press'],
  columbus: ['哥伦布远航', 'Columbus'], copernicus: ['哥白尼', 'Copernicus'],
  newton: ['牛顿', 'Newton'], steam_engine: ['蒸汽机', 'Steam Engine'],
  revolutions: ['欧美革命', 'Revolutions'], darwin: ['达尔文', 'Darwin'],
  electricity: ['电力时代', 'Electricity'], wright_flyer: ['莱特兄弟', 'Wright Brothers'],
  xinhai: ['辛亥革命', 'Xinhai Revolution'], einstein: ['爱因斯坦', 'Einstein'],
  founding_prc: ['新中国成立', 'PRC Founded'], apollo_space: ['阿波罗登月', 'Apollo 11'],
  internet_earth: ['万维网', 'World Wide Web'], ai: ['人工智能', 'AI'],
}
export function milestoneName(row) {
  return shortNames[row.id] ? t(...shortNames[row.id]) : localizeEntry(row).name
}
export function milestoneDate(age) {
  if (age >= 1e6) {
    const scale = age >= 1e9 ? 1e9 : 1e6
    const unit = age >= 1e8 ? 1e8 : 1e4
    return t(age / unit + (unit === 1e8 ? '亿年前' : '万年前'),
      age / scale + (scale === 1e9 ? ' billion yr ago' : ' million yr ago'))
  }
  if (age >= 10000) return t(age / 10000 + '万年前', age.toLocaleString('en-US') + ' years ago')
  const year = 2026 - age
  return year < 0 ? t('前' + -year + '年', -year + ' BCE') : t(year + '年', year + ' CE')
}


export function rulerDate(age) {
  const fmt = (n, d = 1) => String(Number(n.toFixed(d)))
  if (age >= 1e8) return t(fmt(age / 1e8) + '亿年前', age >= 1e9 ? fmt(age / 1e9) + 'B' : fmt(age / 1e6, 0) + 'M')
  if (age >= 1e6) return t(fmt(age / 1e4, 0) + '万年前', fmt(age / 1e6) + 'M')
  if (age >= 10000) return t(fmt(age / 1e4) + '万年前', fmt(age / 1000, 0) + 'k')
  const year = 2026 - age
  if (year === 1) return t('公元1', '1 CE')
  return year < 0 ? t('前' + -year, -year + ' BCE') : String(year)
}
