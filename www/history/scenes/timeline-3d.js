import * as THREE from 'three'
import { group, lit, mesh, release, ring, texture } from './stage.js'
import { landmarks } from './river-landmarks.js'

const { clamp, smoothstep, lerp } = THREE.MathUtils
const colors = { cosmos: 0xc7a4ff, life: 0x65ffcf, china: 0xff7561, west: 0x9cbaff, other: 0xffc15b }
const bank = { china: -6, west: 0, other: 6 }
const depth = (x) => 8 * Math.sin(x * 0.158 - 1.1) + 3 * Math.sin(x * 0.27)
const split = (x) => smoothstep(x, 45, 52) * (1 - smoothstep(x, 83, 89))
const center = (x, offset = 0) => depth(x) + split(x) * offset

// The spline, landmarks and dated beacons share the same longitudinal coordinate.
function water(scene, clock, offset, color, start, end, width) {
  const curve = new THREE.CatmullRomCurve3(
    Array.from({ length: 101 }, (_, i) => {
      const x = lerp(start, end, i / 100)
      return new THREE.Vector3(x, 0, center(x, offset))
    }),
  )
  const ribbon = new THREE.PlaneGeometry(1, 1, 420, 1)
  const p = ribbon.attributes.position
  for (let i = 0; i < p.count; i++) {
    const v = curve.getPoint(ribbon.attributes.uv.getX(i))
    p.setXYZ(i, v.x, 0, v.z + p.getY(i) * width * (offset ? 1 : 1 - 0.45 * split(v.x)))
  }
  mesh(
    scene,
    ribbon,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { time: clock, tint: { value: new THREE.Color(color) } },
      vertexShader: `varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 v; uniform vec3 tint; uniform float time;
      void main(){
        float y=v.y*2.-1.;
        float x=v.x*120.-time*1.6;
        float wave=sin(y*32.+sin(x*.45+y*5.)*2.+time*.5);
        float light=pow(.5+.5*wave,8.)*(.55+.45*sin(x+y*9.));
        float edge=exp(-65.*abs(abs(y)-.54));
        float haze=exp(-4.*y*y);
        gl_FragColor=vec4(mix(tint,vec3(1.),edge*.7+light*.45),(.48+light)*haze+edge*.82);
        #include <colorspace_fragment>
      }`,
    }),
  )
}

// Keep the boxes in CSS pixels. Hidden candidates stay measurable after a font change.
function layout(rows, w, h) {
  const boxes = []
  const limit = w < 600 ? 8 : 12
  for (const r of rows) {
    if (boxes.length === limit) break
    const x = clamp(Math.round(r.x - r.w / 2), 6, w - r.w - 6)
    if (r.w > w - 12) continue
    for (const dy of [-r.h - 12, 12, -2 * r.h - 19, r.h + 19]) {
      const y = Math.round(r.y + dy)
      if (y < 5 || y + r.h > h - 5) continue
      if (boxes.some((b) => x < b.right + 7 && x + r.w + 7 > b.x && y < b.bottom + 6 && y + r.h + 6 > b.y))
        continue
      boxes.push({ x, y, right: x + r.w, bottom: y + r.h })
      r.el.style.transform = 'translate(' + x + 'px,' + y + 'px)'
      r.show = true
      break
    }
  }
}

export function createTimeline(host, items, { select, move, scrub, describe, reduced, discovered }) {
  const viewport = host.querySelector('.stage-window')
  const canvas = host.querySelector('canvas')
  const layer = host.querySelector('.milestones')
  const options = { antialias: true, alpha: true }
  const context = canvas.getContext('webgl2', options) || canvas.getContext('webgl', options)
  if (!context) return null
  const renderer = new THREE.WebGLRenderer({ canvas, context, ...options })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  const scene = new THREE.Scene()
  scene.add(new THREE.HemisphereLight(0xfff1dc, 0x56719c, 1.65))
  const sun = new THREE.DirectionalLight(0xffe1b1, 2.36)
  sun.position.set(-6, 9, 4)
  scene.add(sun)
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 350)
  const clock = { value: 0 }
  water(scene, clock, 0, 0x398aff, 0, 100, 8)
  water(scene, clock, -6, 0xff4835, 46, 88, 4.2)
  water(scene, clock, 6, 0xffaa38, 46, 88, 4.2)
  const gates = ['xia', 'shang', 'zhou_w', 'qin', 'han_w', 'tang', 'song_n', 'ming', 'qing']
  const animate = landmarks(
    scene,
    depth,
    gates.map((id) => items.find((i) => i.id === id).x),
  )
  const sky = new THREE.BufferGeometry()
  sky.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      Array.from({ length: 1900 }, () => [
        Math.random() * 180 - 40,
        -5 - Math.random() * 8,
        Math.random() * 150 - 75,
      ]).flat(),
      3,
    ),
  )
  scene.add(
    new THREE.Points(
      sky,
      new THREE.PointsMaterial({ color: 0xbadfff, size: 1.25, transparent: true, opacity: 0.41 }),
    ),
  )

  const rows = items.map((item, i) => {
    const el = document.createElement('button')
    el.dataset.card = item.id
    el.textContent = item.title
    el.title = (item.name ?? item.title) + ' · ' + item.years
    el.setAttribute('aria-label', el.title)
    el.style.setProperty('--beam', '#' + colors[item.track].toString(16).padStart(6, '0'))
    const offset = bank[item.track] ?? 0
    const point = new THREE.Vector3(item.x, 1.1, center(item.x, offset) + 1.12 * Math.sin(i * 2.4))
    return { item, point, el, preview: new THREE.Vector3() }
  })
  layer.replaceChildren(...rows.map((r) => r.el))
  const crystals = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(1),
    lit(0xffffff, { depthTest: false }),
    rows.length,
  )
  crystals.frustumCulled = false
  crystals.renderOrder = 3
  scene.add(crystals)
  const haloMap = texture((c) => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, 'white')
    g.addColorStop(0.32, '#ffffff66')
    g.addColorStop(1, '#ffffff00')
    c.fillStyle = g
    c.fillRect(0, 0, 64, 64)
  }, 64)
  const halos = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1),
    lit(0xffffff, {
      map: haloMap,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    }),
    rows.length,
  )
  halos.frustumCulled = false
  halos.renderOrder = 2
  scene.add(halos)
  const focus = ring(scene, [0, 0, 0], 1, 0.082, lit(0xffe59a, { depthTest: false, transparent: true }))
  focus.renderOrder = 4
  const pose = new THREE.Object3D()
  const color = new THREE.Color()
  const view = { x: 50, zoom: 1, offset: 0, tilt: 0.8, raise: 0 }
  const goal = { ...view }
  let frame,
    w,
    h,
    span,
    azimuth,
    hover,
    selected,
    subject = '',
    china = false,
    trail,
    visible = [],
    dirty = true,
    active = true
  function filter(id) {
    subject = id
    if (trail) release({ group: trail })
    trail = group(scene)
    const path = []
    for (const r of rows) {
      r.match = !!id && r.item.disciplines.includes(id)
      r.el.classList.toggle('match', r.match)
      if (r.match) path.push(r.point)
    }
    if (path.length > 1) {
      const curve = new THREE.CatmullRomCurve3(path)
      for (const [radius, opacity] of [
        [0.09, 0.94],
        [0.23, 0.22],
      ]) {
        const line = mesh(
          trail,
          new THREE.TubeGeometry(curve, path.length * 8, radius, 6),
          lit(0xffc348, {
            transparent: true,
            opacity,
            depthTest: false,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          }),
        )
        line.renderOrder = 1
      }
    }
    dirty = true
  }
  function fly(x, zoom, track, onlyChina = false, raise = 0) {
    china = onlyChina
    Object.assign(goal, { x, zoom, offset: bank[track] ?? 0, tilt: 0.8, raise })
    dirty = true
  }
  function refreshStars() {
    for (const { el, item } of rows) el.classList.toggle('discovered', discovered.has(item.id))
    resize()
  }
  function resize() {
    if (!canvas.clientWidth) return
    w = canvas.clientWidth
    h = canvas.clientHeight
    renderer.setSize(w, h, false)
    for (const r of rows) {
      r.w = r.el.offsetWidth
      r.h = r.el.offsetHeight
    }
    dirty = true
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  const fonts = document.fonts
  fonts.addEventListener('loadingdone', resize)
  function project() {
    const aspect = w / h
    azimuth = clamp(1.65 - aspect, 0.12, 1.14) * clamp(2 - view.zoom, 0, 1)
    const overview = Math.max(
      110 * Math.cos(azimuth) + 17 * Math.sin(azimuth),
      aspect * (34 + 59 * Math.sin(azimuth)),
    )
    span = lerp(overview, Math.max(110, 45 * aspect), clamp(view.zoom - 1, 0, 1)) / view.zoom
    camera.left = -(camera.right = span / 2)
    camera.bottom = -(camera.top = span / aspect / 2)
    camera.updateProjectionMatrix()
    const target = new THREE.Vector3(
      view.x,
      1 + view.raise,
      depth(view.x) * smoothstep(view.zoom, 1.3, 4.8) + split(view.x) * view.offset,
    )
    // Keep all three channels in view when the canvas is wide and shallow.
    const elevation = view.tilt * (1 - 0.45 * smoothstep(aspect, 1.5, 3) * smoothstep(view.zoom, 1, 2.5))
    camera.position.setFromSphericalCoords(150, Math.PI / 2 - elevation, azimuth).add(target)
    camera.lookAt(target)
    camera.updateMatrixWorld()
    const candidates = []
    for (const r of rows) {
      r.show = false
      const p = r.preview.copy(r.point).project(camera)
      if (Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)) > 1) continue
      const item = r.item
      if (!r.match && item.id !== selected && item.tier > (view.zoom < 2 ? 1 : view.zoom < 4 ? 2 : 3))
        continue
      r.x = ((1 + p.x) * w) / 2
      r.y = ((1 - p.y) * h) / 2
      r.rank =
        (item.id === selected ? 100 : 0) +
        (r === hover ? 60 : 0) +
        (r.match ? 35 : 0) +
        (china && item.track === 'china' ? 20 : 0) +
        item.priority -
        Math.abs(p.x) * Math.min(10, view.zoom - 1)
      candidates.push(r)
    }
    candidates.sort((a, b) => b.rank - a.rank)
    visible = []
    for (const r of candidates) {
      if (!r.match && visible.some((v) => Math.hypot(v.x - r.x, v.y - r.y) < (view.zoom < 2 ? 24 : 16)))
        continue
      const i = visible.length
      visible.push(r)
      const size = (span / w) * (r === hover ? 8 : r.match ? 6 : 4.5)
      color.set(r.match ? 0xffcc4a : colors[r.item.track])
      if (subject && !r.match) color.multiplyScalar(0.22)
      pose.position.copy(r.point)
      pose.quaternion.identity()
      pose.scale.set(size, size * 1.95, size)
      pose.updateMatrix()
      crystals.setMatrixAt(i, pose.matrix)
      crystals.setColorAt(i, color)
      pose.quaternion.copy(camera.quaternion)
      pose.scale.setScalar(size * (r.match ? 7 : 5))
      pose.updateMatrix()
      halos.setMatrixAt(i, pose.matrix)
      halos.setColorAt(i, color)
    }
    for (const batch of [crystals, halos]) {
      batch.count = visible.length
      batch.instanceMatrix.needsUpdate = true
      if (batch.instanceColor) batch.instanceColor.needsUpdate = true
    }
    focus.visible = !!hover && visible.includes(hover)
    if (focus.visible) {
      focus.position.copy(hover.point)
      focus.quaternion.copy(camera.quaternion)
      focus.scale.setScalar((14 * span) / w)
    }
    layout(
      visible.filter((r) => !subject || r.match || r === hover || r.item.id === selected),
      w,
      h,
    )
    for (const r of rows)
      if (r.show !== r.shown) {
        r.el.classList.toggle('visible', r.show)
        r.shown = r.show
      }
    if (!scrubbing) scrub.value = view.x
    const date = describe(view.x)
    scrub.setAttribute('aria-valuetext', date)
    host.querySelector('output').textContent = date
  }
  let last = performance.now()
  function draw(now) {
    if (!active) return
    const dt = clamp((now - last) / 1000, 0, 0.1)
    last = now
    const k = reduced ? 1 : 1 - Math.exp(-7 * dt)
    for (const key in goal) {
      if (goal[key] === view[key]) continue
      view[key] = Math.abs(goal[key] - view[key]) < 0.0001 ? goal[key] : lerp(view[key], goal[key], k)
      dirty = true
    }
    if (dirty) project()
    if (!reduced) clock.value += dt
    if (dirty || !reduced) {
      animate(clock.value)
      renderer.render(scene, camera)
    }
    dirty = false
    frame = requestAnimationFrame(draw)
  }
  function pick(e) {
    const rect = canvas.getBoundingClientRect()
    let closest,
      distance = e.pointerType === 'touch' ? 20 : 13
    for (const r of visible) {
      const d = Math.hypot(r.x + rect.left - e.clientX, r.y + rect.top - e.clientY)
      if (d < distance) {
        closest = r
        distance = d
      }
    }
    return closest
  }
  function highlight(row) {
    if (hover === row) return
    hover = row
    canvas.style.cursor = row ? 'pointer' : 'grab'
    dirty = true
  }
  layer.onpointerover = (e) => highlight(rows.find((r) => r.el === e.target))
  layer.onpointerout = canvas.onpointerleave = () => highlight()
  const pointers = new Map()
  let drag, moved
  function manual() {
    china = false
    goal.raise = 0
    goal.offset = 0
    move()
  }
  function gesture() {
    const [a, b] = pointers.values()
    return {
      x: a.clientX,
      y: a.clientY,
      d: b ? Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)) : 1,
      start: goal.x,
      zoom: goal.zoom,
      tilt: goal.tilt,
      span,
      azimuth,
    }
  }
  // Keep taps on HTML labels native, but allow drags and pinches to start on them.
  viewport.addEventListener(
    'click',
    (e) => {
      if (moved && e.detail) e.stopPropagation()
    },
    true,
  )
  viewport.onpointerdown = (e) => {
    if (e.button !== 0) return
    e.target.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, e)
    drag = gesture()
    moved = pointers.size > 1
  }
  viewport.onpointermove = (e) => {
    if (!pointers.has(e.pointerId)) {
      if (e.target === canvas) highlight(pick(e))
      return
    }
    pointers.set(e.pointerId, e)
    const g = gesture(),
      dx = g.x - drag.x,
      dy = g.y - drag.y
    if (!moved && Math.hypot(dx, dy) < 4) return
    moved = true
    highlight()
    if (pointers.size > 1) goal.zoom = clamp((drag.zoom * g.d) / drag.d, 1, 18)
    else {
      goal.x = clamp(
        drag.start - ((dx * Math.cos(drag.azimuth) + dy * Math.sin(drag.azimuth)) * drag.span) / w,
        0,
        100,
      )
      goal.tilt = clamp(drag.tilt + dy * 0.004, 0.38, 1.35)
    }
    manual()
  }
  viewport.onpointercancel = viewport.onpointerup = (e) => {
    pointers.delete(e.pointerId)
    if (pointers.size) drag = gesture()
    else if (!moved && e.type === 'pointerup' && e.target === canvas) {
      const hit = pick(e)
      if (hit) select(hit.item.id)
    }
  }
  function zoom(factor) {
    goal.raise = 0
    goal.zoom = clamp(goal.zoom * factor, 1, 18)
    move()
  }
  viewport.onwheel = (e) => {
    e.preventDefault()
    zoom(Math.exp(-clamp(e.deltaY * (e.deltaMode ? 16 : 1), -200, 200) * 0.003))
  }
  let scrubbing = false
  scrub.onpointerdown = () => {
    scrubbing = true
  }
  scrub.onpointercancel = scrub.onpointerup = () => {
    scrubbing = false
  }
  scrub.oninput = () => {
    goal.x = Number(scrub.value)
    goal.zoom = Math.max(3, goal.zoom)
    manual()
  }
  function pause() {
    active = false
    cancelAnimationFrame(frame)
    pointers.clear()
  }
  function resume() {
    pause()
    active = true
    resize()
    draw(performance.now())
  }
  refreshStars()
  resume()
  return {
    fly,
    snapshot: () => ({ goal: { ...goal }, china }),
    restore(state) {
      Object.assign(view, state.goal)
      Object.assign(goal, state.goal)
      china = state.china
      dirty = true
    },
    filter,
    zoom,
    pause,
    resume,
    refreshStars,
    choose(id) {
      selected = id
      dirty = true
    },
    dispose() {
      pause()
      observer.disconnect()
      fonts.removeEventListener('loadingdone', resize)
      release({ group: scene })
      renderer.dispose()
    },
  }
}
