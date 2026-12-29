import { CHINA_DYNASTIES, WORLD_ERAS, ALL_CARDS } from '../data/index.js'
import { DYNASTY_PAGES, DYNASTY_IMAGE_CREDITS } from '../data/dynasty-pages.js'
import { localizeEntry, t } from '../i18n.js'

const landscape = `<svg class="landscape" viewBox="0 0 1200 240" preserveAspectRatio="none" aria-hidden="true">
  <defs>
    <linearGradient id="mist" x2="0" y2="1">
      <stop stop-color="currentColor" stop-opacity=".5"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <path fill="url(#mist)" d="M0 128Q50 90 86 130L159 86 203 114 283 58 311 74 326 67 417 136 517 114 624 151 723 111 750 124 851 60 899 85 1000 22 1031 51 1068 39 1200 116V240H0Z"/>
  <path fill="url(#mist)" d="M0 161L60 127 78 133 112 102 134 112 162 95 281 177 384 116 460 161 568 141 725 203 826 156 877 164 956 124 1000 139 1128 68 1163 81 1200 52V240H0Z"/>
  <path opacity=".24" fill="currentColor" d="M0 176L45 149 69 158 108 142Q170 181 316 202L205 210 484 218 90 225 346 240H0ZM1200 100L1100 165 1084 157 1020 186 953 178 795 209 1050 213 635 233 1200 240Z"/>
  <path fill="none" stroke="currentColor" stroke-width="2" d="M493 73q10 -3 17 4q2 -8 14 -11m14 -18q7 0 11 5q3 -7 9 -8m-82 50q5 0 8 4q3 -5 8 -6"/>
</svg>`

// Hand-drawn linework shares the same seal frame for objects and portraits.
const objects = {
  cong: 'M32 27L70 19 89 29 51 39Z M32 27V79L51 91 89 81V29M51 39V91M32 44L51 56 89 46M32 61L51 73 89 63M53 29a9 3 0 1 0 18 0a9 3 0 1 0 -18 0',
  jar: 'M47 24H73Q63 40 81 52Q98 65 76 91H44Q22 65 39 52Q57 40 47 24ZM42 50H78M34 64Q44 54 60 66T86 64M36 74Q46 64 60 76T84 74',
  dragon: 'M29 82Q76 100 87 69T48 52Q34 40 58 35L72 38 84 30 67 29 60 19 57 26Q14 25 35 57T73 61Q88 86 29 82ZM44 34L39 28M36 41L29 38M38 50L30 52M49 56L44 66M60 56L62 67M75 56L83 49',
  jue: 'M18 36Q44 46 97 36L78 47Q79 74 61 71L40 68 35 46ZM44 69L33 92 51 71M64 72L74 95 70 70M78 48C101 37 95 74 76 60M44 39V26H40H48M57 39V26H53H61M39 54H77',
  gui: 'M29 39H91Q88 74 68 74H52Q32 74 29 39ZM44 73L38 84H82L76 73M30 44C7 35 20 69 36 62M90 44C113 35 100 69 84 62M32 50H88M37 61H83M51 50L60 60 69 50',
  box: 'M25 43L60 23 95 43ZM32 45L39 85H81L88 45M36 55H84M39 76H81M49 65L60 55 71 65 60 75ZM55 25V19H65V25',
  bell: 'M42 34Q38 73 28 91Q60 78 92 91Q82 74 78 34ZM54 33V23Q60 12 66 23V33M60 35V84M40 46H80M36 65H84M46 55H50M70 55H74M43 74H47M73 74H77',
  book: 'M32 26L89 34V93L32 85Q22 84 26 74V33Q26 25 32 26ZM26 78Q26 73 34 74L89 82M37 28V73M68 39L79 41V68L68 66ZM48 39V58M55 40V64',
  wall: 'M16 69L42 54 52 60 79 42M18 77L42 62 53 68 78 50M29 69V83M38 64V78M70 55V71M55 70L51 93H82L77 70ZM53 70V61H59V65H64V61H69V65H74V61H79V70ZM73 41L75 27H91L93 41ZM63 93V84Q67 78 70 84V93',
  hills: 'M14 75L40 41 51 55 70 30 104 75M34 75L58 51 79 75M24 81H91M41 88H74M35 34a7 7 0 1 0 0 -14a7 7 0 1 0 0 14',
  coin: 'M60 23a37 37 0 1 0 .1 0M60 28a32 32 0 1 0 .1 0M50 50H70V70H50ZM57 35H63M60 35V44M34 56H44M39 53V64M76 57H86M76 62H86M55 80H65M60 76V85',
  boat: 'M17 72Q63 82 101 70L84 86H36ZM56 75V21Q55 44 26 62Q42 69 56 65M64 69V32Q88 51 89 65ZM34 56L55 57M65 57H82M25 92H88',
  grid: 'M28 28H92V92H28ZM35 35H85V85H35ZM49 36V84M71 36V84M35 51H85M35 69H85M56 37V44H64V37',
  compass: 'M60 23a37 37 0 1 0 .1 0M60 24V33M60 87V96M24 60H33M87 60H96M41 80L54 54 80 40 66 66ZM54 54L66 66',
  tablet: 'M41 91V35Q60 6 79 35V91ZM60 30a4 4 0 1 0 .1 0M51 47H69V79H51ZM60 51V75M54 56H66M54 67H66',
  dollar: 'M60 23a37 37 0 1 0 .1 0M60 28a32 32 0 1 0 .1 0M39 80L52 73V65Q33 39 60 39Q73 38 73 52L78 60H73V67H64V72L78 81Z',
  measure: 'M36 34Q60 27 84 34V86Q60 93 36 86ZM36 34Q60 43 84 34M36 75Q60 83 84 75M36 44H19V67H36M84 44H101V67H84M19 58H36M84 52H101M53 49H67V68H53ZM60 52V65',
  ewer: 'M44 27H68L64 46Q90 61 72 88H40Q23 62 48 46ZM67 36Q89 30 87 46Q85 59 76 61M43 49L31 34 32 28 23 31 17 39 25 38 36 58M26 34H27M36 59H76M34 65H78',
  beast: 'M25 80L35 69 28 54 17 50 23 39 37 34 51 45 46 52 87 55Q105 58 93 85H77L82 72 63 75 49 70 44 85H24ZM45 55Q67 51 82 31Q85 55 54 64ZM55 59L76 44M28 43H30M38 36L32 26 44 32',
  rice: 'M43 96Q70 14 93 50M52 73Q51 37 28 29Q47 56 48 81M46 91Q53 73 88 65Q65 78 61 88M64 47Q65 31 76 29Q76 43 64 47M76 43Q86 31 91 40M75 47Q75 59 65 61Q65 51 75 47M84 47Q88 58 78 63Q77 54 84 47M92 50Q99 56 94 64Z',
}
const headdress = {
  crown: 'M34 40L31 23 59 18 79 22 76 41ZM24 21L85 19M85 19V41M89 19V37M33 33H76',
  warrior: 'M27 43Q26 16 54 16Q72 17 77 41L88 45H27ZM50 18Q66 22 63 41M27 45L22 67 37 72 45 45',
  scholar: 'M31 45L35 23Q50 18 71 24L76 41ZM39 24L40 14H60L65 22M26 34L80 30',
  leaf: 'M21 43Q40 28 53 23L89 40ZM53 24L50 18M47 28L37 40M55 27L67 40',
  poet: 'M28 44Q25 28 42 24L45 14Q61 10 63 24Q76 26 77 40ZM33 26L21 22M70 24L80 20',
  weaver: 'M30 50Q17 37 32 30Q23 7 49 18Q71 10 72 29L80 37Q64 30 54 48ZM26 23L83 28',
  monk: '',
  modern: 'M29 49Q22 24 47 22Q59 12 78 28Q56 26 51 47Z',
  farmer: 'M21 40L32 27 70 26 77 36 92 41ZM29 35L74 34',
  scientist: 'M28 66Q11 54 29 36Q25 21 42 24Q54 9 71 23L80 31Q58 28 51 44L40 62Z',
}

function portrait(motif) {
  const beard = {
    scholar: 'M63 62Q68 73 61 81L55 65M63 62L67 67',
    leaf: 'M56 61Q60 72 71 68Q71 81 65 84L53 67',
    crown: 'M61 59Q65 55 74 59M65 66L69 78 57 64',
    warrior: 'M60 60Q67 55 74 59M69 66L65 74 57 65',
    poet: 'M59 60L70 57M61 65Q68 70 67 76',
  }[motif]
  const glasses = ['modern', 'scientist'].includes(motif)
  return `<path d="M23 85L43 72 44 62C21 42 41 19 60 26Q76 27 75 45L81 54 75 55 73 65Q72 68 63 68L64 73 92 86M43 70L66 98M66 73L57 85M38 75L56 97M49 50Q41 43 44 54L50 58M64 45L70 44M67 49H70M69 60H74"/>
  <path fill="currentColor" fill-opacity=".32" d="${headdress[motif]}"/>
  ${beard ? `<path fill="currentColor" fill-opacity=".35" d="${beard}"/>` : ''}
  ${glasses ? '<path d="M49 45L62 47Q68 61 75 47Z"/>' : ''}`
}

function visual(item, name) {
  if (item.image) return `<img src="./assets/dynasties/${item.image}.webp" loading="lazy" decoding="async" alt="${name}">`
  const drawing = objects[item.motif]
  return `<svg class="medallion" viewBox="0 0 120 120" aria-hidden="true" stroke="currentColor" fill="none" stroke-linejoin="round" stroke-linecap="round">
    <circle cx="60" cy="60" r="57" stroke-width=".6"/>
    <circle cx="60" cy="60" r="53" stroke-width="3" stroke-dasharray="1 3" opacity=".46"/>
    <circle cx="60" cy="60" r="49" fill="currentColor" fill-opacity=".06"/>
    <g stroke-width="1.8">${drawing ? `<path d="${drawing}"/>` : portrait(item.motif)}</g>
    </svg><small class="illustrated">${t('插画','Illustration')}</small>`
}

function galleryCard(item) {
  const name = t(item.name, item.nameEn)
  const link = item.exhibitId
  const tag = link ? 'a' : 'article'
  const href = link ? `href="#hall/${item.hallId}/${link}" title="${t('3D 展厅观看 →','View in 3D →')}"` : ''
  return `<${tag} class="collection-card ${item.role ? 'figure' : 'artifact'}" ${href}>
    <div class="mount">${visual(item, name)}</div>
    <div class="caption"><h4>${name}</h4>
    ${item.role ? `<small>${t(item.role,item.roleEn)} · ${t(item.years,item.yearsEn)}</small>` : ''}
    <p>${t(item.blurb,item.blurbEn)}</p></div>
    ${link ? `<b class="inspect">${t('3D 旋转观看 →','View in 3D →')}</b>` : ''}
  </${tag}>`
}

function eventCard(event) {
  const { cardId } = event
  const tag = cardId ? 'a' : 'article'
  return `<${tag} class="dynasty-event" ${cardId ? `href="#river/${cardId}"` : ''}>
    <small>${t(event.year,event.yearEn)}</small>
    <h4>${t(event.title,event.titleEn)}${cardId ? ' ↗' : ''}</h4>
    <p>${t(event.summary,event.summaryEn)}</p>
  </${tag}>`
}

function worldStrip({ yearsAgoStart: start, yearsAgoEnd: end }) {
  const eras = WORLD_ERAS.filter(e => e.yearsAgoEnd <= start && e.yearsAgoStart >= end)
  const cards = ALL_CARDS.filter(c => ['west','other'].includes(c.track) && c.yearsAgo <= start && c.yearsAgo >= end)
    .sort((a,b) => b.yearsAgo - a.yearsAgo)
  return [...eras, ...cards].map(localizeEntry).map(row =>
    `<a href="#river/${row.id}"><small>${row.years}</small>${row.name} ↗</a>`).join('')
}

// Keep the original Commons bylines in the data and provide readable labels here.
const artistEn = {
  '星星': 'Xingxing',
  '李公麟作、朱鹤年摹': 'Zhu Henian after Li Gonglin',
  '上海波尔照相馆': 'Bo’er Photo Studio, Shanghai',
  '新华社 1970': 'Xinhua, 1970',
}

function credit(item) {
  const { title, artist, license, pageUrl } = DYNASTY_IMAGE_CREDITS[item.image]
  const author = artist.replace(/^AnonymousUnknown author |^Unknown (author|artist)Unknown \1$|^AnonymousUnknown author$/, '').trim()
  return `<a href="${pageUrl}" title="${title}" target="_blank" rel="noopener">${t(item.name,item.nameEn)} ↗
    <small>${!author || author === 'Unknown' ? t('佚名','Unknown') : t(author, artistEn[artist] ?? author)} · ${license === 'Public domain' ? t('公有领域',license) : license}</small></a>`
}

export function mount(root, ui, id) {
  const index = CHINA_DYNASTIES.findIndex(d => d.id === id)
  if (index < 0) {
    location.replace('#river')
    return {}
  }
  const dynasty = localizeEntry(CHINA_DYNASTIES[index])
  const { events, figures, artifacts } = DYNASTY_PAGES[id]
  const images = [...figures, ...artifacts].filter(item => item.image)
  const neighbor = (offset, label) => {
    const row = CHINA_DYNASTIES[index + offset]
    return row ? `<a href="#dynasty/${row.id}" title="${localizeEntry(row).name}">${label}</a>` : ''
  }
  const status = id === 'legend' ? t('传说时代','Legend') : id === 'xia' ? t('传统纪年 · 尚有争议','Traditional dates · Debated') : t('有文字记载','Recorded history')
  root.className = 'dynasty'
  root.style.setProperty('--tone', dynasty.color)
  root.innerHTML = `<div class="dynasty-nav">
    <a href="#river/${id}">${t('← 返回时间长河','← Back to River')}</a>
    ${neighbor(-1,t('← 上一朝','← Previous'))}${neighbor(1,t('下一朝 →','Next →'))}
    </div>
    <section class="dynasty-hero">
      ${landscape}
      <div>
        <div class="folio"><b>${String(index + 1).padStart(2,'0')}</b> ${status}</div>
        <h2>${dynasty.name}</h2>
        <strong>${t(['legend','xia','shang'].includes(id) ? '约' : '', '')}${dynasty.years}</strong>
        <p>${t('都城','Capital')} · ${dynasty.capitals}</p>
      </div>
      <div>${ui.hook(id, dynasty.hook, dynasty.whoSummary)}</div>
    </section>
    <section><h3>${t('大事年表','Moments in time')}</h3>
      <div class="dynasty-timeline">${events.map(eventCard).join('')}</div></section>
    <section><h3>${t('遇见古今人物','Meet the people')}</h3>
      <div class="portrait-grid">${figures.map(galleryCard).join('')}</div></section>
    <section><h3>${t('传世珍藏','Objects and places')}</h3>
      <div class="artifact-grid">${artifacts.map(galleryCard).join('')}</div></section>
    <section><h3>${t('同时的世界','Around the world')}</h3>
      <div class="strip dynasty-world">${worldStrip(dynasty)}</div></section>
    <details><summary>${t('给家长的话','For parents')}</summary>${dynasty.parentNote}</details>
    ${images.length ? `<footer class="image-credits">${t('图片来源','Image credits')} · Wikimedia Commons · ${t('部分人物为后世画像或雕像','Some portraits are later depictions or statues')}
      <div>${images.map(credit).join('')}</div></footer>` : ''}`
  root.querySelector('.dynasty-hero .hook-box').after(ui.badge)
  return {}
}
