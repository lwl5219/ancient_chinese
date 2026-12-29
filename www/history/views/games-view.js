import { t, localizeGameItem } from '../i18n.js'
import { WHICH_FIRST_PAIRS, SORT_CHALLENGES, QUIZ_QUESTIONS } from '../data/index.js'

export function mount(root, ui, hall, exhibit, restore) {
  const modes = [
    { name: t("谁更早？", "Which Came First?"), rounds: WHICH_FIRST_PAIRS },
    { name: t("时间排排队", "Put Time in Order"), rounds: SORT_CHALLENGES },
    { name: t("历史小侦探闯关", "History Detectives"), rounds: QUIZ_QUESTIONS },
  ]

  root.innerHTML = `<div class="row game-modes">${modes.map((m, i) => `<button data-mode="${i}">${m.name}</button>`).join('')}</div>
    <section class="panel game"></section>`
  const game = root.querySelector('.game')
  let lastChoice, mode, index, score, order, round, answered
  const total = () => modes[mode].rounds.length

  function start(i) {
    mode = i
    score = index = 0
    root.querySelectorAll('[data-mode]').forEach((b, n) => b.classList.toggle('active', n === i))
    next()
  }
  function next() {
    const item = modes[mode].rounds[index]
    round = item && localizeGameItem(['pair', 'sort', 'quiz'][mode], item)
    answered = false
    order = []
    if (!round) {
      game.innerHTML = `<div class="celebrate"><strong>✦ ★ ✦</strong><h2>${t(`完成了全部 ${total()} 关！`, `You finished all ${total()} rounds!`)}</h2>
        <p>${t(`你答对了 ${score} 道题。`, `You got ${score} right. `)}${score === total() ? t("满分！去挑战另一种玩法吧。", "Perfect score! Try another game.") : t("再来一次，看看能不能刷新纪录？", "Try again and see if you can beat your score!")}</p>
        <button class="primary" data-mode="${mode}">${t("再玩一次", "Play again")}</button></div>`
      return
    }
    const choices =
      mode === 1 ? round.items.map((i) => i.label) : mode === 0 ? [round.a, round.b] : round.options
    game.innerHTML = `<div class="row score"><b>${t(`第 ${index + 1} / ${total()} 关`, `Round ${index + 1} of ${total()}`)}</b><progress value="${index}" max="${total()}"></progress><strong>★ ${score}</strong></div>
      <h2>${round.title ?? round.question ?? t("谁更早？", "Which Came First?")}</h2>
      ${mode === 1 ? `<p>${t("从最早到最晚，依次点选。点错了可以撤回。", "Tap from earliest to latest. You can undo a pick.")}</p>` : ''}
      <div class="choices">${choices.map((c, i) => `<button data-choice="${i}"><b>${mode === 1 ? '·' : String.fromCharCode(65 + i)}</b>${c}</button>`).join('')}</div>
      ${mode === 1 ? `<div class="row sorting"><button data-undo disabled>${t("撤回一步", "Undo")}</button><button data-check class="primary" disabled>${t("检查顺序", "Check order")}</button></div>` : ''}
      <div class="feedback" role="status"></div>`
  }
  function updateOrder() {
    for (const b of game.querySelectorAll('[data-choice]')) {
      const n = order.indexOf(+b.dataset.choice)
      b.querySelector('b').textContent = n < 0 ? '·' : n + 1
      b.disabled = n >= 0
      b.classList.toggle('ordered', n >= 0)
    }
    game.querySelector('[data-undo]').disabled = !order.length
    game.querySelector('[data-check]').disabled = order.length !== round.items.length
  }
  function check(choice, restoring = false) {
    lastChoice = choice
    answered = true
    let correct, explanation
    if (mode === 1) {
      const sorted = [...round.items].sort((a, b) => b.yearsAgo - a.yearsAgo)
      correct = order.every((x, i) => round.items[x].yearsAgo === sorted[i].yearsAgo)
      explanation = sorted.map((i) => `${i.label}${t(`（${i.years}）`, ` (${i.years})`)}`).join(' → ')
      game.querySelector('.sorting').hidden = true
    } else {
      const answer = mode === 0 ? (round.answer === 'A' ? 0 : 1) : round.answer
      correct = choice === answer
      explanation = round.explain
      game.querySelector(`[data-choice="${answer}"]`).classList.add('correct')
      if (!correct) game.querySelector(`[data-choice="${choice}"]`).classList.add('incorrect')
      if (mode === 0) explanation += `<br>A · ${round.yearsA} &nbsp; B · ${round.yearsB}`
    }
    game.querySelectorAll('[data-choice]').forEach((b) => (b.disabled = true))
    if (correct && !restoring) score++
    game.querySelector('progress').value = index + 1
    game.querySelector('strong').textContent = '★ ' + score
    game.querySelector('.feedback').innerHTML = `<div class="${correct ? 'celebrate' : ''}">
      <b>${correct ? t("✦ 答对啦！又找到一条线索！", "✦ You got it! Another clue found!") : t("差一点，来看看线索吧。", "Good try! Here’s a clue.")}</b><p>${explanation}</p>
      <button class="primary" data-next>${index + 1 === total() ? t("查看成绩", "See score") : t("下一关 →", "Next round →")}</button></div>`
  }
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button')
    if (!b || b.disabled) return
    if (b.hasAttribute('data-mode')) return start(+b.dataset.mode)
    if (b.hasAttribute('data-next')) {
      index++
      return next()
    }
    if (answered) return
    if (b.hasAttribute('data-choice')) {
      if (mode !== 1) return check(+b.dataset.choice)
      order.push(+b.dataset.choice)
      updateOrder()
    }
    if (b.hasAttribute('data-undo')) {
      order.pop()
      updateOrder()
    }
    if (b.hasAttribute('data-check')) check()
  })
  start(restore?.mode ?? 0)
  if (restore) {
    index = restore.index
    score = restore.score
    next()
    order = restore.order
    if (round && mode === 1) updateOrder()
    if (restore.answered) check(restore.lastChoice, true)
  }
  return { snapshot: () => ({ mode, index, score, order, answered, lastChoice }) }
}
