import { ALL_CARDS, DISCIPLINES } from '../data/index.js'

export function mount(root, ui) {
  root.innerHTML = `<section class="intro"><h2>学科之门</h2>
    <p>一年级的你，数过台阶、读过故事，也画过太阳。古人用同样的本领造桥、记事、看星星。<br>
    学习能帮我们把「为什么」变成自己能试一试的办法。推开一扇门，看看谁也问过你的问题！</p></section>
    <div class="subject-grid">${DISCIPLINES.map((s) => {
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
        <p class="try"><b>今天试一试</b>　${s.todayUse}</p>
        ${s.futureAvailable ? `<a href="${s.futureUrl}">走进${s.name} →</a>` : ''}
        <button data-subject="${s.id}" class="primary">点亮这条学科的时间足迹 →</button>
      </article>`
    }).join('')}</div>`
}
