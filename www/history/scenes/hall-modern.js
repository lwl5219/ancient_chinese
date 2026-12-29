import {
  SPACE,
  TAU,
  exhibit,
  group,
  ball,
  rod,
  drum,
  box,
  ring,
  loadGLB,
  label,
  glass,
  glow,
  lit,
  finish,
  arc,
  globe,
  globePoint,
} from './stage.js'

/* Blender batches the mechanism by material. Classify triangles in the original
   model coordinates, before normalization, so each moving part keeps its finish. */
function movingPart(material, x, y, z) {
  switch (material) {
    case '743b23':
      return 'beam'
    case '1e5048l':
      if (x > 0.7 && z > 0.3) return 'wheel'
      break
    case 'b6643am':
      if (x > 1) return 'wheel'
      break
    case '303b40m':
      if (y > 2.66 && z > 0.3 && Math.abs(x) > 1) return 'beam'
      if (x > 1.9 && z > 0.72 && y > 1.9) return 'link'
      if (x > 0.7 && z > 0.35 && z < 0.61 && y < 2.66) return 'wheel'
      break
    case 'dca440g':
      if (x > 1) return y > 2.6 ? 'beam' : 'wheel'
      if (x < -1 && y > 3) return 'beam'
      break
    case 'bf823cm':
      if (x > 1) return 'wheel'
      if (x < -1 && x > -1.4) return 'piston'
  }
  return 'fixed'
}

async function steam() {
  const s = exhibit([3.13, 3.44, 8.69], [0, 1.55, 0])
  const engine = await loadGLB('./assets/models/steam_engine.glb')
  engine.scale.setScalar(6.13)
  s.group.add(engine)
  const mechanism = engine.getObjectByName('mechanism')
  const wheel = group(mechanism, [1.782, 1.611, 0])
  const beam = group(mechanism, [0.353, 2.986, 0])
  const link = group(mechanism, [2.083, 1.941, 0])
  const piston = group(mechanism, [-1.24, 1.762, 0])
  const pivots = { wheel, beam, link, piston }
  for (const part of mechanism.children.filter((o) => o.isMesh)) {
    const { index, attributes } = part.geometry
    const faces = { fixed: [], wheel: [], beam: [], link: [], piston: [] }
    const p = attributes.position
    for (let i = 0; i < index.count; i += 3) {
      const a = index.getX(i), b = index.getX(i + 1), c = index.getX(i + 2)
      const key = movingPart(
        part.material.name,
        (p.getX(a) + p.getX(b) + p.getX(c)) / 3,
        (p.getY(a) + p.getY(b) + p.getY(c)) / 3,
        (p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3,
      )
      faces[key].push(a, b, c)
    }
    for (const [key, pivot] of Object.entries(pivots)) {
      if (!faces[key].length) continue
      const moving = part.clone()
      moving.geometry = part.geometry.clone().setIndex(faces[key])
      moving.position.sub(pivot.position)
      pivot.add(moving)
    }
    part.geometry.setIndex(faces.fixed)
    part.visible = faces.fixed.length > 0
  }
  const steam = Array.from({ length: 13 }, () => ball(mechanism, [0, 0, 0], 0.21, glass(0xffffff, 0.82), 12))
  s.labels = [label('飞轮', [1.78, 3.24, 0.48], true), label('活塞', [-1.24, 2.1, 0.57])]
  s.update = (t) => {
    const a = 2.21 * t
    wheel.rotation.z = a
    const x = 1.782 + 0.301 * Math.cos(a) - 0.33 * Math.sin(a)
    const y = 1.611 + 0.301 * Math.sin(a) + 0.33 * Math.cos(a)
    link.position.set(x, y, 0)
    /* Solve the triangle between the crank pin, beam pivot and rod end. */
    const dx = x - beam.position.x, dy = y - beam.position.y
    const d = Math.hypot(dx, dy), arm = Math.hypot(1.73, 0.154)
    const angle = Math.atan2(dy, dx) + Math.acos((d * d + arm * arm - 0.896 ** 2) / (2 * d * arm))
    beam.rotation.z = angle + Math.atan2(0.154, 1.73)
    link.rotation.z = Math.atan2(dx - arm * Math.cos(angle), arm * Math.sin(angle) - dy)
    const reach = Math.hypot(1.593, 0.142)
    const px = 1.593 - reach * Math.cos(angle), py = 1.224 - reach * Math.sin(angle)
    piston.rotation.z = -Math.atan2(px, py)
    piston.scale.y = Math.hypot(px, py) / 1.367
    steam.forEach((p, i) => {
      const u = (i / steam.length + t * 0.63) % 1
      p.position.set(-2.51 + 0.97 * u * u, 2.9 + u * 1.34, -0.33 + 0.12 * Math.sin(i))
      p.scale.setScalar(0.12 + 0.26 * u)
      p.material.opacity = 0.91 * (1 - u)
    })
  }
  return s
}

function flyer() {
  const s = exhibit([7.21, 5.95, 8.14], [0, 0.81, 0])
  box(s.group, [0, -0.32, 0], [7.67, 0.42, 5.56], 0xd3a269)
  for (let i = 0; i < 18; i++)
    ball(
      s.group,
      [2.89 * Math.sin(i * 2.4), -0.14, 1.86 * Math.cos(i * 2.4)],
      [1.04, 0.28 + 0.14 * Math.cos(i), 0.79],
      0xe8ca9b,
      16,
    )
  const plane = group(s.group),
    struts = 0x714222,
    cloth = 0xe1b368,
    props = []
  for (const y of [0, 1.06]) {
    /* Chordwise camber and exposed ribs across both fabric wings. */
    for (let i = -4; i <= 4; i++) {
      const z = i * 0.167,
        h = y + 0.09 - 0.15 * z * z
      box(plane, [0, h, z], [6.63, 0.035, 0.176], cloth).rotation.x = 0.3 * z
    }
    for (let i = -11; i <= 11; i++)
      rod(plane, [i * 0.291, y + 0.02, -0.71], [i * 0.291, y + 0.02, 0.71], 0.012, 0xc39758)
    box(plane, [0, 0.19 + 0.4 * y, 2.21], [2.34, 0.056, 0.55], cloth)
  }
  for (const d of [-1, 1]) {
    for (const z of [-0.53, 0.52])
      for (let j = 0; j < 5; j++) {
        const x = d * (0.33 + j * 0.71)
        rod(plane, [x, 0, z], [x, 1.12, z], 0.026, struts)
        if (j < 4) rod(plane, [x, 0.05, z], [x + 0.71 * d, 1.12, z], 0.007, 0x495052)
      }
    rod(plane, [d * 0.45, -0.19, -1.07], [d * 0.45, -0.19, 1.88], 0.045, struts)
    for (const z of [-0.56, 0.61]) rod(plane, [0.45 * d, -0.19, z], [0.45 * d, 0.15, z], 0.038, struts)
    rod(plane, [0.45 * d, -0.19, 1.88], [0.45 * d, 0.69, 2.27], 0.035, struts)
    rod(plane, [0.45 * d, 1.09, -0.62], [0.23 * d, 0.58, -1.98], 0.026, struts)
    rod(plane, [0.45 * d, 0.05, -0.64], [0.23 * d, 0.29, -1.94], 0.026, struts)
    box(plane, [0.23 * d, 0.49, -1.92], [0.051, 0.91, 0.62], cloth)
    const hub = group(plane, [d * 1.22, 0.58, -1.08])
    rod(hub, [0, 0, 0], [0, 0, 0.65], 0.041, 0x42423b)
    for (const side of [-1, 1])
      ball(hub, [side * 0.33, 0, 0], [0.36, 0.082, 0.031], 0x8b512d).rotation.x = side * 0.41
    props.push(hub)
  }
  ball(plane, [0.02, 0.23, 0], [0.16, 0.133, 0.57], 0x3d4b57)
  ball(plane, [0.02, 0.33, 0.53], 0.143, 0xc78959)
  ball(plane, [0.02, 0.428, 0.55], [0.161, 0.076, 0.172], 0x40312c)
  s.labels = [label('前置升降舵', [0, 0.11, 2.91], true, plane), label('双翼', [-2, 1.62, 0], false, plane)]
  s.update = (t) => {
    plane.position.y = 1.25 + 0.16 * Math.sin(t)
    plane.rotation.z = 0.089 * Math.sin(t * 0.81)
    plane.rotation.y = 0.23 * Math.sin(t * 0.66)
    props.forEach((p, i) => {
      p.rotation.z = (i ? 1 : -1) * t * 19
    })
  }
  return s
}

async function apollo() {
  const s = exhibit([3.6, 3.35, 10.11], [0, 1.91, 0], SPACE)
  const rocket = await loadGLB('./assets/models/saturn_v.glb')
  rocket.scale.setScalar(4.18)
  rocket.position.set(0.78, 0, -0.79)
  s.group.add(rocket)
  const pad = group(s.group)
  for (const part of [...rocket.getObjectByName('saturn_v').children]) {
    if (['303b40m', 'bf823cm'].includes(part.material.name)) pad.attach(part)
  }
  const materials = new Set()
  rocket.traverse((part) => {
    if (part.isMesh) materials.add(part.material)
  })
  const exhaust = group(rocket)
  const flame = drum(exhaust, [0, -0.096, 0], 0.043, 0, 0.22, lit(0xff922b, { transparent: true }))
  const flare = glow(exhaust, [0, -0.04, 0], 0.36, 0xffbf45)
  exhaust.visible = false
  const rocketTag = label('土星五号', [0, 1.06, 0], false, rocket)
  drum(s.group, [0, -0.19, 0], 3.58, 3.32, 0.37, 0x949596, 64)
  for (let i = 0; i < 20; i++) {
    const a = i * 2.4,
      r = 2.39 + 0.56 * Math.cos(i),
      w = 0.11 + 0.21 * Math.sin(i) ** 2
    ring(s.group, [Math.sin(a) * r, 0, Math.cos(a) * r], w, w * 0.18, 0xbdb9ae)
    drum(s.group, [Math.sin(a) * r, 0, Math.cos(a) * r], w * 0.89, w * 0.89, 0.012, 0x696a6c)
  }
  const foil = finish(0xf8b72d, { metalness: 0.56, roughness: 0.34, flatShading: true })
  const lander = group(s.group, [-0.88, 0, 0])
  drum(lander, [0, 0.84, 0], 0.85, 0.93, 0.85, foil, 8)
  drum(lander, [0, 0.34, 0], 0.23, 0.41, 0.42, 0x484447)
  for (let i = 0; i < 4; i++) {
    const a = (i * TAU) / 4 + 0.77,
      x = Math.sin(a),
      z = Math.cos(a)
    rod(lander, [x * 0.64, 1.21, z * 0.64], [x * 1.54, 0.072, z * 1.54], 0.054, foil)
    rod(lander, [x * 0.57, 0.47, z * 0.57], [x * 1.43, 0.2, z * 1.43], 0.037, 0xc7ced5)
    drum(lander, [x * 1.54, 0.063, z * 1.54], 0.12, 0.24, 0.121, foil)
  }
  ball(lander, [0, 1.71, 0], [0.92, 0.67, 0.79], finish(0xced4d6, { flatShading: true }), 8)
  for (const d of [-1, 1]) {
    box(lander, [d * 0.32, 1.91, 0.62], [0.36, 0.265, 0.092], 0x193143).rotation.z = d * 0.38
    rod(lander, [0.42 * d, 2.13, 0], [0.51 * d, 2.64, 0], 0.018, 0xd0d3ce)
  }
  box(lander, [0, 1.55, 0.79], [0.49, 0.39, 0.094], 0x696a67)
  for (let i = 0; i < 9; i++)
    rod(lander, [-0.22, i * 0.15, 1.51 - i * 0.075], [0.22, i * 0.15, 1.51 - i * 0.075], 0.022, 0xddd6bf)
  for (const d of [-1, 1]) rod(lander, [0.22 * d, 0, 1.51], [0.22 * d, 1.35, 0.84], 0.022, 0xddd6bf)
  const walker = group(s.group, [1.23, 0, 0.58])
  box(walker, [0, 0.58, 0], [0.39, 0.5, 0.34], 0xfffaf1)
  ball(walker, [0, 1, 0], 0.232, 0xffffff)
  ball(walker, [0, 1, 0.14], [0.193, 0.16, 0.112], foil)
  for (const d of [-1, 1]) {
    rod(walker, [0.107 * d, 0.38, 0], [0.134 * d, 0.068, 0], 0.098, 0xfffffa)
    rod(walker, [0.17 * d, 0.74, 0], [0.37 * d, d === 1 ? 0.91 : 0.45, 0.05], 0.076, 0xffffff)
  }
  rod(s.group, [1.77, 0, 0.58], [1.77, 1.8, 0.58], 0.021, 0xeff2e8)
  for (let i = 0; i < 13; i++)
    box(s.group, [2.22, 1.78 - i * 0.038, 0.58], [0.9, 0.039, 0.025], i % 2 ? 0xfff9ea : 0xb02c25)
  box(s.group, [1.98, 1.66, 0.603], [0.42, 0.26, 0.01], 0x244279)
  for (let i = 0; i < 15; i++)
    ball(s.group, [1.82 + (i % 5) * 0.077, 1.74 - Math.floor(i / 5) * 0.08, 0.615], 0.013, 0xffffff, 6)
  const command = group(s.group)
  drum(command, [0, 0, 0], 0.088, 0.32, 0.43, 0xf0eee4, 24)
  drum(command, [0, -0.51, 0], 0.321, 0.321, 0.59, 0x838e9a)
  drum(command, [0, -0.91, 0], 0.089, 0.2, 0.23, 0x555356)
  command.rotation.z = -Math.PI / 2
  const spot = glow(command, [0, -0.31, 0], 2, 0xffd778)
  const tag = label('迈克尔·柯林斯 · 指令舱', [0.64, -0.33, 0], true, command)
  s.labels = [label('鹰号登月舱', [-1.08, 2.82, 0]), tag, rocketTag]
  let timer = 0,
    angle = 0.16
  s.easterEggHint = '点火发射，找找绕月飞行的柯林斯'
  s.onEasterEgg = () => {
    timer = 6
    return '抬头看！柯林斯正绕着月亮等伙伴。'
  }
  s.update = (t, dt) => {
    timer = Math.max(0, timer - dt)
    const lift = timer > 3 ? (6 - timer) / 3 : 0
    const opacity = timer > 3 ? Math.min(1, (timer - 3) * 2) : Math.max(0, 1 - timer * 2)
    rocket.position.y = 1.14 * lift ** 2
    rocket.visible = opacity > 0
    for (const material of materials) {
      material.transparent = opacity < 1
      material.opacity = opacity
    }
    exhaust.visible = lift > 0
    flame.material.opacity = flare.material.opacity = opacity
    exhaust.scale.y = 0.12 + lift ** 2 * (0.91 + 0.1 * Math.sin(timer * 42))
    rocketTag.hidden = !!timer
    angle += dt * (timer ? 0.18 : 0.46)
    command.position.set(2.71 * Math.cos(angle), 3.39 + 0.21 * Math.sin(angle), 2.42 * Math.sin(angle))
    spot.visible = !!timer
    spot.material.opacity = 0.68 + 0.2 * Math.cos(t * 6)
    tag.hidden = !timer
  }
  return s
}

function internet() {
  const s = exhibit([0, 2.28, 9.09], [0, 0, 0], SPACE),
    earth = globe(s.group)
  glow(s.group, [0, 0, 0], 7.22, 0x2b94f5)
  const sites = [
    [39, 116],
    [1, 104],
    [35, 139],
    [37, -122],
    [40, -74],
    [-23, -46],
    [51, 0],
    [31, 30],
    [-33, 18],
    [-34, 151],
    [19, 73],
  ].map(([a, b]) => globePoint(a, b, 2.032))
  for (const pos of sites) ball(earth, pos, 0.054, lit(0xffdf71))
  const links = [
    [0, 1],
    [0, 2],
    [1, 9],
    [1, 10],
    [2, 3],
    [3, 4],
    [4, 6],
    [5, 4],
    [5, 8],
    [6, 7],
    [6, 8],
    [7, 10],
    [8, 10],
    [9, 2],
    [10, 6],
  ].map(([a, b], i) => ({
    curve: arc(earth, sites[a], sites[b], i % 2 ? 0x3ffff0 : 0x69c6ff, 0.14 + (i % 3) * 0.121),
    packet: ball(earth, [0, 0, 0], 0.058, lit(0xffeb77)),
  }))
  const satellites = Array.from({ length: 3 }, (_, i) => {
    const orbit = group(s.group)
    orbit.rotation.z = i * 0.98 + 0.41
    const sat = group(orbit, [2.79, 0, 0])
    box(sat, [0, 0, 0], [0.25, 0.29, 0.31], 0xffc351)
    for (const d of [-1, 1]) {
      box(sat, [0, d * 0.44, 0], [0.056, 0.52, 0.25], 0x327fc7)
      for (let j = 0; j < 3; j++) box(sat, [0, d * (0.24 + 0.17 * j), 0], [0.061, 0.022, 0.26], 0x9fd6ff)
    }
    rod(sat, [-0.12, 0, 0], [-0.33, 0, 0], 0.05, 0xe1e6e7, 0.154)
    return orbit
  })
  s.update = (t) => {
    earth.rotation.y = -1.42 + t * 0.16
    links.forEach(({ curve, packet }, i) => curve.getPoint((i * 0.13 + t * 0.47) % 1, packet.position))
    satellites.forEach((orbit, i) => {
      orbit.rotation.y = t * 0.44 + i * 2
    })
  }
  return s
}

export async function buildExhibit(exhibitId, ctx) {
  return { steam_engine: steam, wright_flyer: flyer, apollo_space: apollo, internet_earth: internet }[
    exhibitId
  ](ctx)
}
