import { WHICH_FIRST_PAIRS, SORT_CHALLENGES, QUIZ_QUESTIONS } from '../data/index.js'

const modes = [
  { name: '谁更早？', rounds: WHICH_FIRST_PAIRS },
  { name: '时间排排队', rounds: SORT_CHALLENGES },
  { name: '历史小侦探闯关', rounds: QUIZ_QUESTIONS },
]

export function mount(root) {
  root.innerHTML = `<div class="row game-modes">${modes.map((m, i) => `<button data-mode="${i}">${m.name}</button>`).join('')}</div>
    <section class="panel game"></section>`
  const game = root.querySelector('.game')
  let mode, index, score, order, round, answered
  const total = () => modes[mode].rounds.length

  function start(i) {
    mode = i
    score = index = 0
    root.querySelectorAll('[data-mode]').forEach((b, n) => b.classList.toggle('active', n === i))
    next()
  }
  function next() {
    round = modes[mode].rounds[index]
    answered = false
    order = []
    if (!round) {
      game.innerHTML = `<div class="celebrate"><strong>✦ ★ ✦</strong><h2>完成了全部 ${total()} 关！</h2>
        <p>你答对了 ${score} 道题。${score === total() ? '满分！去挑战另一种玩法吧。' : '再来一次，看看能不能刷新纪录？'}</p>
        <button class="primary" data-mode="${mode}">再玩一次</button></div>`
      return
    }
    const choices =
      mode === 1 ? round.items.map((i) => i.label) : mode === 0 ? [round.a, round.b] : round.options
    game.innerHTML = `<div class="row score"><b>第 ${index + 1} / ${total()} 关</b><progress value="${index}" max="${total()}"></progress><strong>★ ${score}</strong></div>
      <h2>${round.title ?? round.question ?? '谁更早？'}</h2>
      ${mode === 1 ? '<p>从最早到最晚，依次点选。点错了可以撤回。</p>' : ''}
      <div class="choices">${choices.map((c, i) => `<button data-choice="${i}"><b>${mode === 1 ? '·' : String.fromCharCode(65 + i)}</b>${c}</button>`).join('')}</div>
      ${mode === 1 ? '<div class="row sorting"><button data-undo disabled>撤回一步</button><button data-check class="primary" disabled>检查顺序</button></div>' : ''}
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
  function check(choice) {
    answered = true
    let correct, explanation
    if (mode === 1) {
      const sorted = [...round.items].sort((a, b) => b.yearsAgo - a.yearsAgo)
      correct = order.every((x, i) => round.items[x].yearsAgo === sorted[i].yearsAgo)
      explanation = sorted.map((i) => `${i.label}（${i.years}）`).join(' → ')
      game.querySelector('.sorting').hidden = true
    } else {
      const answer = mode === 0 ? (round.answer === 'A' ? 0 : 1) : round.answer
      correct = choice === answer
      explanation = round.explain
      game.querySelector(`[data-choice="${answer}"]`).classList.add('correct')
      if (!correct) game.querySelector(`[data-choice="${choice}"]`).classList.add('incorrect')
      if (mode === 0) explanation += `<br>A · ${round.yearsA}　 B · ${round.yearsB}`
    }
    game.querySelectorAll('[data-choice]').forEach((b) => (b.disabled = true))
    if (correct) score++
    game.querySelector('progress').value = index + 1
    game.querySelector('strong').textContent = '★ ' + score
    game.querySelector('.feedback').innerHTML = `<div class="${correct ? 'celebrate' : ''}">
      <b>${correct ? '✦ 答对啦！又找到一条线索！' : '差一点，来看看线索吧。'}</b><p>${explanation}</p>
      <button class="primary" data-next>${index + 1 === total() ? '查看成绩' : '下一关 →'}</button></div>`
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
  start(0)
}
