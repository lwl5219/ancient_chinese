// Keep the camera in normalized space so a resize preserves the visible years.
export function camera(stage, paint, restore) {
  let zoom = restore?.zoom ?? 1
  let center = restore?.center ?? .5
  let frame, target, drag, pinch, moved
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
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return draw(z, c)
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
      draw(zoom, center + e.deltaX / (stage.clientWidth * zoom))
    }
  }, { passive: false })

  // Allow vertical page swipes. Only claim horizontal drags and two-finger gestures.
  stage.onpointerdown = e => {
    if (e.pointerType === 'touch' || e.button !== 0) return
    stop()
    moved = false
    drag = { x: e.clientX, center }
  }
  stage.onpointermove = e => {
    if (!drag || !e.buttons || e.pointerType === 'touch') return
    if (!moved && Math.abs(drag.x - e.clientX) < 5) return
    moved = true
    stage.setPointerCapture(e.pointerId)
    draw(zoom, drag.center + (drag.x - e.clientX) / stage.clientWidth / zoom)
  }
  stage.onpointerup = stage.onpointercancel = () => { drag = null }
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
    moved = false
    const [a, b] = e.touches
    if (b) {
      const { x, gap } = fingers(e.touches)
      pinch = { anchor: center + x / zoom, ratio: zoom / gap }
    } else drag = { x: a.clientX, y: a.clientY, center }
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
      draw(zoom, drag.center + dx / stage.clientWidth / zoom)
    }
  }, { passive: false })
  stage.ontouchend = stage.ontouchcancel = () => { pinch = drag = null }
  const observer = new ResizeObserver(() => draw())
  observer.observe(stage)
  return {
    draw, fly,
    frame({ u0, u1 }) { fly(1 / (u1 - u0), (u0 + u1) / 2) },
    step(factor) { fly((target?.zoom ?? zoom) * factor, target?.center ?? center) },
    set(z) { stop(); draw(z) },
    snapshot: () => target ?? { center, zoom },
    moved: () => moved,
    dispose() { stop(); observer.disconnect() },
  }
}
