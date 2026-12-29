import * as THREE from 'three'
import { OrbitControls } from '../../shared/three/addons/controls/OrbitControls.js'
import { MeshoptDecoder } from '/shared/three/addons/libs/meshopt_decoder.module.js'
import { GLTFLoader } from '/shared/three/addons/loaders/GLTFLoader.js'

export const SPACE = 0x0e1628,
  OCEAN = 0x123244,
  GALLERY = 0x151a24,
  IVORY = GALLERY
export const TAU = Math.PI * 2
export const vec = (p) => (p.isVector3 ? p.clone() : new THREE.Vector3(...p))
export const label = (text, pos, accent = false, anchor) => ({ text, pos, accent, anchor })
export function exhibit(cameraPos, target = [0, 0, 0], bg = IVORY) {
  return { group: new THREE.Group(), cameraPos, target, bg, labels: [] }
}

// Small modeling vocabulary shared by the lazy halls. Dimensions are in local units.
export function place(parent, object, pos = [0, 0, 0]) {
  object.position.copy(vec(pos))
  parent?.add(object)
  return object
}
export const group = (parent, pos) => place(parent, new THREE.Group(), pos)
export const finish = (color, options) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.68, ...options })
export const lit = (color, options) => new THREE.MeshBasicMaterial({ color, toneMapped: false, ...options })
export const glass = (color, opacity) =>
  finish(color, { transparent: true, opacity, depthWrite: false, roughness: 0.25 })
export function mesh(parent, geometry, color, pos) {
  return place(parent, new THREE.Mesh(geometry, color.isMaterial ? color : finish(color)), pos)
}
export function box(parent, pos, size, color) {
  return mesh(parent, new THREE.BoxGeometry(...size), color, pos)
}
export function ball(parent, pos, radii, color, segments = 20) {
  const b = mesh(parent, new THREE.SphereGeometry(1, segments, Math.max(6, segments / 2)), color, pos)
  if (typeof radii === 'number') b.scale.setScalar(radii)
  else b.scale.set(...radii)
  return b
}
export function drum(parent, pos, top, bottom, height, color, sides = 32) {
  return mesh(parent, new THREE.CylinderGeometry(top, bottom, height, sides), color, pos)
}
export function ring(parent, pos, radius, width, color) {
  const r = mesh(parent, new THREE.TorusGeometry(radius, width, 8, 64), color, pos)
  r.rotation.x = Math.PI / 2
  return r
}
const up = new THREE.Vector3(0, 1, 0)
export function connect(object, a, b) {
  const start = vec(a),
    delta = vec(b).sub(start)
  object.position.copy(start).addScaledVector(delta, 0.5)
  object.scale.y = delta.length()
  object.quaternion.setFromUnitVectors(up, delta.normalize())
  return object
}
export function rod(parent, a, b, radius, color, tip = radius) {
  return connect(drum(parent, a, tip, radius, 1, color, 12), a, b)
}
export function tube(parent, path, radius, color) {
  const curve = Array.isArray(path) ? new THREE.CatmullRomCurve3(path.map(vec)) : path
  return mesh(
    parent,
    new THREE.TubeGeometry(curve, Math.max(32, (curve.points?.length || 0) * 3), radius, 8),
    color,
  )
}
export function slab(parent, points, depth, color, pos) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)))
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false })
  return mesh(parent, geo.translate(0, 0, -depth / 2), color, pos)
}
export function texture(draw, w = 1024, h = w) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  return map
}
export function glow(parent, pos, size, color) {
  const map = texture((c, w) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, 'white')
    g.addColorStop(0.28, '#ffffff74')
    g.addColorStop(1, '#ffffff00')
    c.fillStyle = g
    c.fillRect(0, 0, w, w)
  }, 128)
  const sprite = place(
    parent,
    new THREE.Sprite(
      new THREE.SpriteMaterial({
        map,
        color,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    ),
    pos,
  )
  sprite.scale.setScalar(size)
  return sprite
}

// Batch repeated details, keeping animated parts in their own groups.
export function instances(parent, geometry, color, count, transform) {
  const batch = new THREE.InstancedMesh(geometry, color.isMaterial ? color : finish(color), count)
  const pose = new THREE.Object3D()
  for (let i = 0; i < count; i++) {
    transform(pose, i)
    pose.updateMatrix()
    batch.setMatrixAt(i, pose.matrix)
  }
  parent.add(batch)
  return batch
}

export function makeMuseumPedestal(radius, height, color = 0x202937) {
  const base = group()
  drum(base, [0, height * 0.46, 0], radius * 0.97, radius, height * 0.92, 0x29313e, 80)
  drum(base, [0, height * 0.95, 0], radius * 0.98, radius * 0.99, height * 0.1, color, 80)
  ring(
    base,
    [0, height * 0.8, 0],
    radius * 0.98,
    height * 0.048,
    finish(0xdfa84c, { metalness: 0.86, roughness: 0.39 }),
  )
  base.children.forEach((part) => {
    part.receiveShadow = true
  })
  return base
}

// The scan origin is the center of its footprint at the lowest vertex.
export function displayScan(model, elevation = 2.9, azimuth = 0.32) {
  model.scale.setScalar(4)
  const size = new THREE.Box3().setFromObject(model, true).getSize(new THREE.Vector3())
  const radius = Math.hypot(size.x, size.z) * 0.54
  const center = 0.25 + size.y / 2
  const distance = Math.max(7.8, 3.15 * radius)
  const s = exhibit([distance * Math.sin(azimuth), center + elevation, distance * Math.cos(azimuth)], [0, center, 0])
  s.group.add(makeMuseumPedestal(radius, 0.25))
  place(s.group, model, [0, 0.25, 0])
  return s
}

// Lazy hall modules share a single active museum renderer.
let maxAnisotropy = 1
const models = new Map()
export async function loadGLB(url) {
  const key = new URL(url, new URL('../', import.meta.url)).href
  if (!models.has(key)) {
    models.set(
      key,
      new GLTFLoader()
        .setMeshoptDecoder(MeshoptDecoder)
        .loadAsync(key)
        .then(({ scene }) => {
          const bounds = new THREE.Box3().setFromObject(scene, true)
          const center = bounds.getCenter(new THREE.Vector3())
          center.y = bounds.min.y
          const scale = 1 / Math.max(...bounds.getSize(new THREE.Vector3()).toArray())
          const root = group()
          const normalized = group(root)
          normalized.position.copy(center).multiplyScalar(-scale)
          normalized.scale.setScalar(scale)
          normalized.add(scene)
          return root
        })
        .catch((error) => {
          models.delete(key)
          throw error
        }),
    )
  }
  // Exhibit animations mutate geometry and materials independently.
  const copy = (await models.get(key)).clone(true)
  const materials = new Map()
  const textures = new Map()
  function cloneMaterial(source) {
    if (materials.has(source)) return materials.get(source)
    const mat = source.clone()
    for (const [slot, map] of Object.entries(mat)) {
      if (!map?.isTexture) continue
      if (!textures.has(map)) textures.set(map, map.clone())
      mat[slot] = textures.get(map)
      mat[slot].anisotropy = maxAnisotropy
    }
    materials.set(source, mat)
    return mat
  }
  copy.traverse((node) => {
    if (!node.isMesh) return
    node.geometry = node.geometry.clone()
    node.castShadow = node.receiveShadow = true
    node.material = Array.isArray(node.material)
      ? node.material.map(cloneMaterial)
      : cloneMaterial(node.material)
  })
  return copy
}

let audio
export function playGentleChime(freq = 660) {
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)()
    if (audio.state === 'suspended') audio.resume().catch(() => {})
    const t = audio.currentTime
    for (const [ratio, level] of [
      [1, 0.085],
      [2.01, 0.023],
      [3.97, 0.009],
    ]) {
      const osc = audio.createOscillator(),
        gain = audio.createGain()
      osc.frequency.value = freq * ratio
      gain.gain.setValueAtTime(0, t)
      gain.gain.linearRampToValueAtTime(level, t + 0.012)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.45 / Math.sqrt(ratio))
      osc.connect(gain).connect(audio.destination)
      osc.start(t)
      osc.stop(t + 1.5)
    }
  } catch {
    /* Sound is optional on devices with restricted audio. */
  }
}

export function release(item) {
  if (!item) return
  item.dispose?.()
  item.group.removeFromParent()
  const resources = new Set()
  item.group.traverse((node) => {
    if (node.isInstancedMesh) resources.add(node)
    if (node.geometry && !node.isSprite) resources.add(node.geometry)
    for (const mat of [].concat(node.material || [])) {
      resources.add(mat)
      for (const value of Object.values(mat)) if (value?.isTexture) resources.add(value)
    }
  })
  for (const resource of resources) resource.dispose()
}

function createLabels(layer, labels = []) {
  if (!layer) return () => {}
  const rows = labels
    .map((info) => {
      const el = document.createElement('span')
      el.textContent = info.text
      el.className = 'museum-label' + (info.accent ? ' is-accent' : '')
      Object.assign(el.style, {
        position: 'absolute',
        top: '0',
        left: '0',
        pointerEvents: 'none',
        whiteSpace: 'nowrap',
        font: 'bold 12px/1.45 system-ui,sans-serif',
        padding: '4px 9px',
        borderRadius: '12px',
        background: info.accent ? '#ffd080' : '#fffaf0f2',
        color: '#241d19',
        boxShadow: '0 2px 8px #070a1255',
        visibility: 'hidden',
      })
      return { info, el }
    })
    .sort((a, b) => Number(!!b.info.accent) - Number(!!a.info.accent))
  layer.replaceChildren(...rows.map((r) => r.el))
  const p = new THREE.Vector3()
  return (camera) => {
    const w = layer.clientWidth,
      h = layer.clientHeight,
      taken = []
    // Read before writing, so a webfont change or layer resize costs one layout.
    for (const row of rows) {
      row.w = row.el.offsetWidth
      row.h = row.el.offsetHeight
    }
    for (const { el, info, w: width, h: height } of rows) {
      p.fromArray(info.pos)
      if (info.anchor) p.applyMatrix4(info.anchor.matrixWorld)
      p.project(camera)
      let found = false
      if (Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1 && Math.abs(p.z) <= 1 && width + 8 <= w && !info.hidden) {
        const x = Math.round(THREE.MathUtils.clamp(((1 + p.x) * w) / 2 - width / 2, 4, w - width - 4))
        for (const step of [0, -1, 1, -2, 2]) {
          const y = Math.round(((1 - p.y) * h) / 2 - height / 2 + step * (height + 5))
          if (y < 3 || y + height > h - 3) continue
          if (
            taken.some(
              (b) => x < b.right + 5 && x + width + 5 > b.x && y < b.bottom + 4 && y + height + 4 > b.y,
            )
          )
            continue
          taken.push({ x, y, right: x + width, bottom: y + height })
          el.style.transform = 'translate(' + x + 'px,' + y + 'px)'
          found = true
          break
        }
      }
      el.style.visibility = found ? 'visible' : 'hidden'
    }
  }
}

function galleryEnvironment(renderer) {
  const room = new THREE.Scene()
  room.background = new THREE.Color(0x454959)
  const panel = (pos, size, color, power) =>
    box(room, pos, size, lit(new THREE.Color(color).multiplyScalar(power)))
  for (const side of [-1, 1]) {
    panel([side * 3, 7, 0], [4, 0.1, 10], 0xffe6bf, 5)
    panel([side * 9, 2, 2], [0.1, 5, 6], 0xbfdcff, 2)
  }
  panel([0, 3, -8], [10, 1, 0.1], 0xffdfb0, 3)
  panel([0, -4, 0], [24, 0.1, 24], 0x413834, 1)
  const generator = new THREE.PMREMGenerator(renderer)
  try {
    return generator.fromScene(room, 0.03)
  } finally {
    generator.dispose()
    release({ group: room })
  }
}

export function createMuseumStage({ canvas, labelLayer, onProgress }) {
  const empty = { hasEasterEgg: false }
  const noop = () => {}
  let renderer
  for (const options of [{ antialias: true, powerPreference: 'high-performance' }, { antialias: false }]) {
    try {
      const attributes = { ...options, alpha: true, depth: true, stencil: true }
      const context = canvas?.getContext?.('webgl2', attributes) || canvas?.getContext?.('webgl', attributes)
      if (!context) continue
      renderer = new THREE.WebGLRenderer({ canvas, context, ...options })
      break
    } catch {
      /* Try the lower-cost context before returning the fallback. */
    }
  }
  if (!renderer)
    return {
      loadExhibit: async () => ({ ...empty }),
      triggerEasterEgg: () => null,
      zoom: noop,
      resetView: noop,
      resize: noop,
      dispose: noop,
      isWebGLAvailable: () => false,
    }
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.15
  renderer.outputColorSpace = THREE.SRGBColorSpace
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(IVORY)
  const environment = galleryEnvironment(renderer)
  scene.environment = environment.texture
  scene.environmentIntensity = 0.85
  maxAnisotropy = renderer.capabilities.getMaxAnisotropy()
  scene.add(new THREE.HemisphereLight(0xfff9f0, 0x706252, 0.62))
  const key = place(scene, new THREE.DirectionalLight(0xffe6c5, 2.25), [9, 14, 10])
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  key.castShadow = true
  Object.assign(key.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 40 })
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.mapSize.set(2048, 2048)
  key.shadow.radius = 4
  key.shadow.bias = -0.00025
  key.shadow.normalBias = 0.012
  place(scene, new THREE.DirectionalLight(0xbad6ff, 1.5), [-6, 4, -5])
  const spot = place(scene, new THREE.SpotLight(0xffebca, 150, 22, 0.83, 0.65), [-2, 10, 3])
  spot.shadow.mapSize.set(2048, 2048)
  spot.shadow.bias = -0.0002
  spot.shadow.normalBias = 0.006
  const shadow = mesh(
    scene,
    new THREE.PlaneGeometry(2, 2),
    lit(0x000000, {
      transparent: true,
      depthWrite: false,
      map: texture((c) => {
        const fade = c.createRadialGradient(64, 64, 0, 64, 64, 64)
        fade.addColorStop(0, '#ffffffba')
        fade.addColorStop(1, '#ffffff00')
        c.fillStyle = fade
        c.fillRect(0, 0, 128, 128)
      }, 128),
    }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = -0.015
  const camera = new THREE.PerspectiveCamera(40, 1, 0.02, 300)
  camera.position.set(0, 2, 8)
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  controls.enableDamping = !reduced.matches
  controls.minDistance = 0.4
  controls.maxDistance = 150
  let current,
    flight,
    frame,
    disposed = false,
    version = 0,
    project = noop
  let elapsed = 0,
    last = performance.now()
  controls.addEventListener('start', () => {
    flight = null
  })

  function focus(position, target, fit = true) {
    const end = vec(target),
      eye = vec(position)
    if (fit)
      eye
        .sub(end)
        .multiplyScalar(Math.max(1, 1.38 / camera.aspect))
        .add(end)
    flight = { eye, end }
  }
  function resetView() {
    if (current) focus(current.cameraPos, current.target)
  }
  function resize() {
    if (disposed) return
    const w = canvas.clientWidth || canvas.parentElement?.clientWidth || 1
    const h = canvas.clientHeight || canvas.parentElement?.clientHeight || 1
    const old = camera.aspect
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(w, h, false)
    if (current && old !== camera.aspect) resetView()
  }
  function zoom(factor) {
    if (!current || !(factor > 0)) return
    const target = flight?.end || controls.target
    const offset = (flight?.eye || camera.position).clone().sub(target)
    offset.setLength(
      THREE.MathUtils.clamp(offset.length() / factor, controls.minDistance, controls.maxDistance),
    )
    focus(offset.add(target), target, false)
  }
  function draw(now) {
    if (disposed) return
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000))
    last = now
    // Keep idle motion still while allowing explicit exhibit interactions.
    if (!reduced.matches) elapsed += dt
    current?.update?.(elapsed, dt)
    if (flight) {
      const k = reduced.matches ? 1 : 1 - Math.exp(-6 * dt)
      camera.position.lerp(flight.eye, k)
      controls.target.lerp(flight.end, k)
      if (
        camera.position.distanceToSquared(flight.eye) + controls.target.distanceToSquared(flight.end) <
        1e-6
      )
        flight = null
    }
    controls.update()
    renderer.render(scene, camera)
    project(camera)
    frame = requestAnimationFrame(draw)
  }
  resize()
  frame = requestAnimationFrame(draw)

  async function loadExhibit(hallModule, exhibitId, options = {}) {
    if (disposed) return { ...empty }
    const ticket = ++version
    onProgress?.(0)
    const item = await hallModule.buildExhibit(exhibitId, {
      ...options,
      camera,
      controls,
      focus,
      resetView,
      loadGLB,
      makeMuseumPedestal,
      playGentleChime,
    })
    if (ticket !== version) {
      release(item)
      return { ...empty }
    }
    const first = !current
    release(current)
    current = item
    elapsed = 0
    spot.visible = shadow.visible = (item.bg ?? IVORY) === GALLERY
    shadow.scale.setScalar(vec(item.cameraPos).distanceTo(vec(item.target)) * 0.52)
    spot.castShadow = spot.visible
    key.intensity = spot.visible ? 1.4 : 2.25
    key.castShadow = !spot.visible && item.bg !== SPACE
    item.group.traverse((node) => {
      if (!node.isMesh) return
      for (const mat of [].concat(node.material)) {
        // Bundled Three r160 reads environment intensity from the material.
        if (mat.isMeshStandardMaterial) mat.envMapIntensity = scene.environmentIntensity
        if (mat.isMeshBasicMaterial || mat.transparent) continue
        node.castShadow = node.receiveShadow = true
      }
    })
    scene.add(item.group)
    scene.background.set(item.bg ?? IVORY)
    project = createLabels(labelLayer, item.labels)
    resetView()
    if (first) {
      camera.position.copy(flight.eye)
      controls.target.copy(flight.end)
    }
    onProgress?.(1)
    return { hasEasterEgg: !!item.onEasterEgg, easterEggHint: item.easterEggHint }
  }
  function triggerEasterEgg() {
    if (!current?.onEasterEgg || disposed) return null
    if (!current.ownSound) playGentleChime()
    return current.onEasterEgg()
  }
  function dispose() {
    if (disposed) return
    disposed = true
    version++
    cancelAnimationFrame(frame)
    controls.dispose()
    release(current)
    current = null
    labelLayer?.replaceChildren()
    release({ group: shadow })
    environment.dispose()
    spot.shadow.dispose()
    key.shadow.dispose()
    renderer.dispose()
  }
  return {
    loadExhibit,
    triggerEasterEgg,
    zoom,
    resetView,
    resize,
    dispose,
    isWebGLAvailable: () => !disposed,
  }
}

// Equirectangular outlines shared by the migration, impact and network globes.
export function globePoint(lat, lon, radius = 2) {
  const a = (lat * Math.PI) / 180,
    b = (lon * Math.PI) / 180
  return new THREE.Vector3(Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b)).multiplyScalar(
    radius,
  )
}
export function globe(parent, parchment = false) {
  const land = [
    [
      [-17, 15],
      [-8, 35],
      [10, 37],
      [33, 31],
      [43, 12],
      [51, 11],
      [42, -3],
      [39, -15],
      [20, -35],
      [12, -20],
      [9, 3],
      [-10, 5],
    ],
    [
      [-10, 36],
      [-9, 44],
      [5, 49],
      [9, 57],
      [5, 60],
      [24, 71],
      [41, 67],
      [66, 72],
      [102, 77],
      [139, 72],
      [179, 67],
      [170, 57],
      [155, 61],
      [158, 51],
      [138, 53],
      [129, 40],
      [122, 39],
      [121, 26],
      [108, 20],
      [106, 9],
      [99, 16],
      [104, 1],
      [94, 16],
      [87, 22],
      [78, 8],
      [69, 23],
      [57, 26],
      [48, 31],
      [56, 18],
      [44, 12],
      [35, 31],
      [28, 40],
      [23, 36],
      [14, 45],
      [16, 38],
      [9, 44],
    ],
    [
      [-168, 66],
      [-147, 71],
      [-118, 69],
      [-101, 74],
      [-81, 69],
      [-95, 57],
      [-77, 63],
      [-54, 49],
      [-71, 43],
      [-80, 32],
      [-81, 25],
      [-88, 30],
      [-96, 27],
      [-92, 18],
      [-86, 21],
      [-77, 8],
      [-84, 9],
      [-105, 19],
      [-124, 42],
      [-128, 53],
      [-143, 60],
      [-166, 55],
    ],
    [
      [-80, 9],
      [-70, 12],
      [-55, 5],
      [-35, -6],
      [-42, -22],
      [-56, -35],
      [-66, -55],
      [-74, -49],
      [-73, -24],
      [-82, -6],
    ],
    [
      [112, -22],
      [130, -12],
      [136, -16],
      [143, -11],
      [154, -28],
      [145, -39],
      [131, -32],
      [115, -35],
    ],
    [
      [-58, 60],
      [-73, 78],
      [-27, 84],
      [-16, 70],
    ],
    [
      [45, -25],
      [44, -18],
      [50, -13],
      [49, -23],
    ],
    [
      [130, 31],
      [140, 41],
      [145, 44],
      [141, 35],
    ],
    [
      [96, 5],
      [109, -6],
      [119, -8],
      [104, -7],
    ],
    [
      [109, 3],
      [118, 7],
      [118, -4],
      [110, -3],
    ],
    [
      [132, -2],
      [149, -6],
      [151, -11],
      [138, -8],
    ],
    [
      [-8, 51],
      [-5, 59],
      [2, 51],
    ],
    [
      [165, -46],
      [177, -36],
      [176, -42],
    ],
    [
      [-180, -70],
      [-60, -67],
      [10, -73],
      [82, -65],
      [180, -75],
      [180, -90],
      [-180, -90],
    ],
  ]
  const map = texture(
    (c, w, h) => {
      c.fillStyle = parchment ? '#ebd6a7' : '#195296'
      c.fillRect(0, 0, w, h)
      c.scale(w / 360, -h / 180)
      c.translate(180, -90)
      c.lineWidth = 0.65
      c.fillStyle = parchment ? '#328568' : '#51c6ae'
      c.strokeStyle = parchment ? '#986833' : '#94edcf'
      for (const outline of land) {
        c.beginPath()
        for (const p of outline) c.lineTo(...p)
        c.closePath()
        c.fill()
        c.stroke()
      }
      c.strokeStyle = '#ffffff40'
      c.lineWidth = 0.28
      for (let i = -180; i < 180; i += 15) {
        c.strokeRect(i, -90, 15, 180)
        if (Math.abs(i) <= 90) c.strokeRect(-180, i, 360, 15)
      }
    },
    2048,
    1024,
  )
  const earth = group(parent)
  ball(earth, [0, 0, 0], 2, finish(0xffffff, { map }), 80).rotation.y = -Math.PI / 2
  return earth
}
export function arc(parent, a, b, color, height = 0.42) {
  const points = Array.from({ length: 33 }, (_, i) =>
    vec(a)
      .lerp(b, i / 32)
      .setLength(2.025 + height * Math.sin((Math.PI * i) / 32)),
  )
  const path = new THREE.CatmullRomCurve3(points)
  tube(parent, path, 0.015, lit(color))
  return path
}

// Hipped roof with flared eaves, a raised ridge and contrasting fascia.
export function roof(parent, pos, w, d, h, color) {
  const g = group(parent, pos)
  const vertices = []
  for (const side of [-1, 1]) {
    const a = [-w / 2, 0, (d / 2) * side],
      b = [w / 2, 0, (d / 2) * side]
    const c = [w * 0.31, h, 0],
      e = [-w * 0.31, h, 0]
    vertices.push(
      ...a,
      ...b,
      ...c,
      ...c,
      ...e,
      ...a,
      (w / 2) * side,
      0,
      d / 2,
      (w / 2) * side,
      0,
      -d / 2,
      w * 0.31 * side,
      h,
      0,
    )
    for (const end of [-1, 1]) {
      tube(
        g,
        [
          [end * w * 0.31, h, 0],
          [end * w * 0.43, h * 0.28, side * d * 0.32],
          [end * w * 0.51, h * 0.21, side * d * 0.52],
        ],
        h * 0.075,
        color,
      )
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
  geo.computeVertexNormals()
  mesh(g, geo, finish(color, { side: THREE.DoubleSide }))
  box(g, [0, -h * 0.056, 0], [w, h * 0.115, d], color)
  box(g, [0, h, 0], [w * 0.71, h * 0.13, h * 0.18], color)
  return g
}
