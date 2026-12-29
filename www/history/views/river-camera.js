// Keep the camera in normalized space so a resize preserves the visible years.
export function camera(stage, paint, restore) {
  let zoom = restore?.zoom ?? 1
  let center = restore?.center ?? .5
  let frame, target, drag, pinch, moved
  let spring, springEnd, offset = 0, springing = false
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
  // Layers that paint the timeline. They move together when the river rubber-bands at an end.
  const layers = () => [...stage.children].filter(el => el.matches('.ruler,.flow,.history-bands'))
  const maxZoom = () => Math.max(16, 20500 / stage.clientWidth)
  const limit = z => Math.min(maxZoom(), Math.max(1, z))
  const local = x => (x - stage.getBoundingClientRect().left) / stage.clientWidth - .5

  function draw(z = zoom, c = center) {
    zoom = limit(z)
    center = Math.max(.5 / zoom, Math.min(1 - .5 / zoom, c))
    paint(zoom, center, maxZoom())
  }
  function stop() {
    cancelAnimationFrame(frame)
    target = null
    stage.removeAttribute('aria-busy')
  }
  function fly(z, c) {
    stop()
    const start = performance.now(), from = zoom, origin = center
    z = limit(z)
    c = Math.max(.5 / z, Math.min(1 - .5 / z, c))
    if (reduced()) return draw(z, c)
    target = { zoom: z, center: c }
    stage.setAttribute('aria-busy', 'true')
    function tick(now) {
      const t = Math.min(1, Math.max(0, (now - start) / 430))
      const f = t * t * (3 - 2 * t)
      draw(from * (z / from) ** f, origin + (c - origin) * f)
      if (t < 1) frame = requestAnimationFrame(tick)
      else stop()
    }
    frame = requestAnimationFrame(tick)
  }
  stage.addEventListener('wheel', e => {
    if (e.ctrlKey || e.altKey || e.shiftKey) {
      e.preventDefault()
      stop()
      const z = limit(zoom * Math.exp(-(e.deltaY || e.deltaX) * .004))
      draw(z, center + local(e.clientX) * (1 / zoom - 1 / z))
    } else if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
      e.preventDefault()
      stop()
      settle()
      if (zoom <= 1.001) {
        // Overview: the whole river is on screen, so a sideways scroll zooms in gently instead.
        const z = limit(zoom * Math.exp(Math.abs(e.deltaX) * .002))
        draw(z, center + local(e.clientX) * (1 / zoom - 1 / z) + e.deltaX / (stage.clientWidth * z))
      } else {
        const want = center + e.deltaX / (stage.clientWidth * zoom)
        draw(zoom, want)
        const over = (want - center) * stage.clientWidth * zoom
        if (Math.abs(over) > .5) { band(over); clearTimeout(spring); spring = setTimeout(release, 140) }
      }
    }
  }, { passive: false })

  // Allow vertical page swipes. Only claim horizontal drags and two-finger gestures.
  stage.onpointerdown = e => {
    if (e.pointerType === 'touch' || e.button !== 0) return
    stop()
    settle()
    moved = false
    drag = begin(e.clientX)
  }
  stage.onpointermove = e => {
    if (!drag || !e.buttons || e.pointerType === 'touch') return
    if (!moved && Math.abs(drag.x - e.clientX) < 5) return
    moved = true
    stage.setPointerCapture(e.pointerId)
    pan(e.clientX)
  }
  stage.onpointerup = stage.onpointercancel = () => { if (drag) release(); drag = null }
  // A drag ends with a click on the stage; swallow it so panning never selects or opens anything.
  stage.addEventListener('click', e => {
    if (moved && e.detail) { e.stopPropagation(); e.preventDefault() }
  }, true)
  function fingers([a, b]) {
    return { x: local((a.clientX + b.clientX) / 2),
      gap: Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)) }
  }
  stage.ontouchstart = e => {
    stop()
    settle()
    moved = false
    const [a, b] = e.touches
    if (b) {
      const { x, gap } = fingers(e.touches)
      pinch = { anchor: center + x / zoom, ratio: zoom / gap }
    } else drag = { ...begin(a.clientX), y: a.clientY }
  }
  stage.addEventListener('touchmove', e => {
    if (pinch && e.touches.length >= 2) {
      const { x, gap } = fingers(e.touches)
      const z = limit(gap * pinch.ratio)
      e.preventDefault()
      moved = true
      draw(z, pinch.anchor - x / z)
    } else if (drag) {
      const a = e.touches[0], dx = drag.x - a.clientX
      if (!moved && Math.abs(dx) <= Math.abs(drag.y - a.clientY)) {
        drag = null
        return
      }
      e.preventDefault()
      moved = true
      pan(a.clientX)
    }
  }, { passive: false })
  stage.ontouchend = stage.ontouchcancel = () => { if (drag || offset) release(); pinch = drag = null }

  // A drag remembers where it began. dx is how far the finger has moved left, in px.
  function begin(x) {
    return { x, center, zoom, anchor: center + local(x) / zoom }
  }
  // Overview (zoom 1) shows the whole river, so the camera cannot pan and a sideways swipe
  // used to do nothing. Instead the river zooms in smoothly with the drag distance while the
  // point under the finger stays under the finger, so the river feels grabbed.
  function pan(x) {
    const dx = drag.x - x
    if (drag.zoom <= 1.001) {
      const z = limit(1 + 1.6 * (1 - Math.exp(-Math.abs(dx) / (stage.clientWidth * .3))))
      draw(z, drag.anchor - local(x) / z)
      return
    }
    const want = drag.center + dx / stage.clientWidth / drag.zoom
    draw(zoom, want)
    // Past the start of the universe or past 2026: stretch a little, like a rubber band.
    band((want - center) * stage.clientWidth * zoom)
  }
  function band(over) {
    const pull = 44
    offset = -Math.sign(over) * pull * (1 - Math.exp(-Math.abs(over) / (pull * 1.6)))
    paintOffset()
  }
  function paintOffset() {
    for (const el of layers()) el.style.transform = offset ? `translateX(${offset.toFixed(2)}px)` : ''
    stage.classList.toggle('edge-start', offset > .5)
    stage.classList.toggle('edge-end', offset < -.5)
    stage.style.setProperty('--edge', Math.min(1, Math.abs(offset) / 30).toFixed(2))
  }
  function settle() {
    cancelAnimationFrame(spring)
    clearTimeout(spring)
    clearTimeout(springEnd)
    springing = false
    offset = 0
    paintOffset()
  }
  function release() {
    if (!offset) return
    if (reduced()) return settle()
    const from = offset, start = performance.now()
    cancelAnimationFrame(spring)
    clearTimeout(spring)
    springing = true
    function tick(now) {
      if (!springing) return
      const t = Math.min(1, (now - start) / 320)
      offset = from * (1 - t) ** 3
      if (t >= 1) return settle()
      paintOffset()
      spring = requestAnimationFrame(tick)
    }
    spring = requestAnimationFrame(tick)
    // Guarantee the river is back in place even if animation frames are throttled.
    clearTimeout(springEnd)
    springEnd = setTimeout(settle, 420)
  }
  const observer = new ResizeObserver(() => draw())
  observer.observe(stage)
  return {
    draw, fly,
    frame({ u0, u1 }) { fly(1 / (u1 - u0), (u0 + u1) / 2) },
    step(factor) { fly((target?.zoom ?? zoom) * factor, target?.center ?? center) },
    set(z) { stop(); draw(z) },
    snapshot: () => target ?? { center, zoom },
    moved: () => moved,
    dispose() { stop(); settle(); observer.disconnect() },
  }
}
