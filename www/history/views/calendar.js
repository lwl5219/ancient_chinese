import { yearsAgoToCalendar, COSMIC_CALENDAR_EVENTS as events } from '../data/index.js'

const age = 13.8e9
const minuteAge = age / (365 * 24 * 60)
const lengths = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]

function milestone(event) {
  const link = event.id === 'today' ? 'data-locate="0"' : `data-card="${event.id}"`
  return `<button ${link} data-when="${event.yearsAgo}">
    <small>${event.day} 日 · ${event.time.slice(0, event.yearsAgo <= minuteAge ? 12 : 8)}</small>${event.title} →</button>`
}

export function mount(root) {
  const $ = (s) => root.querySelector(s)
  const months = lengths.map((length, i) => {
    const list = events.filter((e) => e.month === i + 1 && e.yearsAgo > minuteAge)
    const days = Array.from({ length }, (_, j) => {
      const marked = events.some((e) => e.month === i + 1 && e.day === j + 1)
      return `<span class="${marked ? 'marked' : ''}">${j + 1}</span>`
    })
    return `<article class="panel month"><h3>${i + 1} 月</h3><div class="days">${days.join('')}</div>
      ${list.map(milestone).join('')}${i === 11 ? '<a href="#last-minute" class="jump">31 日 · 最后一分钟 ↓</a>' : ''}</article>`
  })
  root.innerHTML = `<section class="intro"><h2>把 138 亿年装进一年</h2>
    <p>元旦零点，宇宙诞生。翻过一页日历，宇宙就长大了约 3780 万岁。猜猜人类几点才登场？</p></section>
    <div class="panel player">
      <div class="row"><button class="primary play">▶ 播放</button><strong></strong><span></span></div>
      <input type="range" min="0" max="10000" value="0" aria-label="宇宙年进度">
    </div>
    <div class="months">${months.join('')}</div>
    <section class="panel last-minute" id="last-minute"><h2>12 月 31 日 · 最后一分钟</h2>
      <p>这里的 1 秒约等于 438 年。人类留下文字记录的五千多年，只占这一年最后约 12 秒！</p>
      <div class="minute-bar"><b>有文字记录的约 12 秒</b><i></i></div>
      <div class="minute-times"><span>23:59:00</span><span>23:59:48</span><span>午夜</span></div>
      <input type="range" min="0" max="60000" value="0" aria-label="最后一分钟进度">
      <div class="final-events">${events
        .filter((e) => e.yearsAgo <= minuteAge)
        .map(milestone)
        .join('')}</div>
    </section>`
  const play = $('.play'),
    slider = $('.player input'),
    last = $('.last-minute input')
  const cells = [...root.querySelectorAll('.month')]
  const buttons = [...root.querySelectorAll('[data-when]')]
  const mainSpan = 30000,
    duration = mainSpan + 15000
  let frame,
    elapsed = 0,
    current
  function render(ms) {
    elapsed = Math.min(duration, ms)
    const ago =
      elapsed < mainSpan
        ? age - ((age - minuteAge) * elapsed) / mainSpan
        : (minuteAge * (duration - elapsed)) / (duration - mainSpan)
    const now = yearsAgoToCalendar(ago)
    const recent = events.findLast((e) => e.yearsAgo >= ago)
    $('.player strong').textContent = now.label
    $('.player span').textContent = '最近一站 · ' + recent.title
    slider.value = Math.round((1 - ago / age) * 10000)
    const fraction = Math.max(0, 1 - ago / minuteAge)
    last.value = Math.round(fraction * 60000)
    $('.minute-bar i').style.left = fraction * 100 + '%'
    const month = cells[now.month - 1]
    const day = month.querySelector('.days').children[now.day - 1]
    if (day !== current) {
      current?.classList.remove('now')
      current = day
      current.classList.add('now')
      cells.forEach((cell) => cell.classList.toggle('now', cell === month))
    }
    buttons.forEach((b) => b.classList.toggle('arrived', Number(b.dataset.when) === recent.yearsAgo))
  }
  function pause() {
    cancelAnimationFrame(frame)
    frame = null
    play.textContent = elapsed >= duration ? '↺ 重播' : '▶ 播放'
  }
  play.onclick = () => {
    if (frame) return pause()
    if (elapsed >= duration) elapsed = 0
    const start = performance.now() - elapsed
    play.textContent = 'Ⅱ 暂停'
    function tick(time) {
      render(Math.max(0, time - start))
      if (elapsed >= duration) pause()
      else frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
  }
  slider.oninput = () => {
    render(+slider.value === 10000 ? duration : (mainSpan * (slider.value / 10000) * age) / (age - minuteAge))
    pause()
  }
  last.oninput = () => {
    render(mainSpan + last.value / 4)
    pause()
  }
  $('.jump').onclick = (e) => {
    e.preventDefault()
    render(mainSpan)
    pause()
    $('.last-minute').scrollIntoView({ block: 'center' })
  }
  render(0)
  return { dispose: pause }
}
