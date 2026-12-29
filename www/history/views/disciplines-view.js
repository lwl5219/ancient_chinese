import { t, localizeDiscipline } from '../i18n.js'
import { ALL_CARDS, DISCIPLINES } from '../data/index.js'

export function mount(root, ui) {
  root.innerHTML = `<section class="intro"><h2>${t("学科之门", "Subject Gates")}</h2>
    <p>${t(`一年级的你，数过台阶、读过故事，也画过太阳。古人用同样的本领造桥、记事、看星星。<br>
    学习能帮我们把「为什么」变成自己能试一试的办法。推开一扇门，看看谁也问过你的问题！`, `You’ve counted steps, read stories and drawn the Sun. People used those same skills to build bridges, keep records and study the stars.<br>Pick a door and meet someone who wondered about the same things you do!`)}</p></section>
    <div class="subject-grid">${DISCIPLINES.map(localizeDiscipline).map((s) => {
      const cards = ALL_CARDS.filter((c) => c.disciplines.includes(s.id)).sort(
        (a, b) => b.yearsAgo - a.yearsAgo,
      )
      // Sample across the available history, including the oldest and latest examples.
      const n = Math.min(4, cards.length)
      const examples = Array.from(
        { length: n },
        (_, i) => cards[Math.round((i * (cards.length - 1)) / Math.max(n - 1, 1))],
      )
      return `<article class="panel subject" style="--tone:${s.color}">
        <div class="row"><h2>${s.name}</h2><span class="badge">${s.grade1Map}</span></div>
        <h3>${s.hook}</h3><p>${s.whatItStudies}</p><p>${s.howItChangedHistory}</p>
        <div class="row">${examples.map(ui.chip).join('')}</div>
        <p class="try"><b>${t("今天试一试", "Try it today")}</b>　${s.todayUse}</p>
        ${s.futureAvailable ? `<a href="${s.futureUrl}">${t('走进','Explore ')}${s.name} →</a>` : ''}
        <button data-subject="${s.id}" class="primary">${t("点亮这条学科的时间足迹 →", "Follow this subject through time →")}</button>
      </article>`
    }).join('')}</div>`
}
