import * as THREE from 'three'
import { ball, finish, glow, group, instances, lit, mesh, place, TAU } from './stage.js'

const gold = 0xffcf76
const ivory = 0xffedcf
const silver = 0xa4dfff
const light = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }

// Single-pixel filaments stay legible in the orthographic overview.
function geometry(positions) {
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  return geo
}

function orbit(parent, radius, color, opacity, tilt = 0) {
  const path = []
  for (let i = 0; i < 96; i++) {
    const a = (i * TAU) / 96
    path.push(radius * Math.cos(a), radius * Math.sin(a), 0)
  }
  const line = new THREE.LineLoop(geometry(path), new THREE.LineBasicMaterial({ ...light, color, opacity }))
  line.rotation.x = tilt
  return place(parent, line)
}

function points(parent, positions, color, size) {
  const material = new THREE.PointsMaterial({ ...light, color, size, sizeAttenuation: false })
  return place(parent, new THREE.Points(geometry(positions), material))
}

function cosmos(parent) {
  const galaxy = group(parent, [0, 2, 0])
  const stars = instances(galaxy, new THREE.OctahedronGeometry(1), lit(0xffffff), 1100, (pose, i) => {
    const r = 5 * Math.sqrt(Math.random())
    const a = ((i % 3) * TAU) / 3 + r * 1.22 + Math.random() * 0.65
    pose.position.set(r * Math.cos(a), Math.random() ** 3 * 0.6, r * Math.sin(a))
    pose.scale.setScalar(0.025 + Math.random() * 0.085)
  })
  for (let i = 0; i < stars.count; i++) stars.setColorAt(i, new THREE.Color(i % 4 ? 0x999aff : gold))
  glow(galaxy, [0, 0, 0], 9, 0x6246db)
  glow(galaxy, [0, 0, 0], 4, gold)
  ball(galaxy, [0, 0, 0], 0.46, lit(ivory))
  orbit(galaxy, 5.25, silver, 0.28, Math.PI / 2)
  orbit(galaxy, 3.65, gold, 0.22, 1.34)
  return galaxy
}

function ocean(parent) {
  const pool = group(parent, [0, 0.08, 0])
  pool.scale.z = 0.72
  const disc = lit(0x086567, { transparent: true, opacity: 0.48, depthWrite: false })
  mesh(pool, new THREE.CircleGeometry(4, 64), disc).rotation.x = -Math.PI / 2
  const ripples = [0, 1, 2, 3].map(() => orbit(pool, 4, 0x54e5da, 0.3, Math.PI / 2))
  glow(parent, [0, 0.2, 0], 5, 0x00afba).material.opacity = 0.54

  // Lean away from the viewer so the turns separate even at high elevation.
  const axis = group(parent, [0, 0.2, 0])
  axis.rotation.x = -0.42
  const helix = group(axis)
  const strands = [[], []]
  const bonds = []
  const nodes = []
  for (let i = 0; i <= 144; i++) {
    const u = i / 144
    const a = u * TAU * 1.8
    const r = 0.64 + 0.34 * Math.sin(Math.PI * u)
    for (const side of [0, 1]) {
      const radius = side ? -r : r
      const p = [radius * Math.cos(a), 5.6 * u, radius * Math.sin(a)]
      strands[side].push(...p)
      if (i % 8 === 0) {
        bonds.push(...p)
        nodes.push(...p)
      }
    }
  }
  strands.forEach((path, i) => {
    const material = new THREE.LineBasicMaterial({ ...light, color: i ? 0x55ffe0 : 0x81caff })
    helix.add(new THREE.Line(geometry(path), material))
  })
  helix.add(new THREE.LineSegments(geometry(bonds), new THREE.LineBasicMaterial({ ...light, color: silver, opacity: 0.29 })))
  points(helix, nodes, 0xbffff7, 1.7)
  glow(axis, [0, 2.9, 0], 4, 0x00d9bf).material.opacity = 0.28
  return (t) => {
    helix.rotation.y = t * 0.35
    ripples.forEach((ring, i) => {
      const phase = (t * 0.09 + i / ripples.length) % 1
      ring.scale.setScalar(0.1 + phase * 0.9)
      ring.material.opacity = 0.36 * Math.sin(phase * Math.PI)
    })
  }
}

function crystal(color) {
  return finish(color, {
    emissive: color,
    emissiveIntensity: 0.34,
    roughness: 0.24,
    metalness: 0.32,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  })
}

function mesozoic(parent) {
  const center = group(parent, [0, 2.5, 0])
  const dial = group(center)
  dial.rotation.x = -THREE.MathUtils.degToRad(22)
  orbit(dial, 3.24, gold, 0.67)
  orbit(dial, 3.07, gold, 0.28)
  orbit(dial, 2.15, 0xffae54, 0.5)
  const ticks = []
  const dust = []
  for (let i = 0; i < 144; i++) {
    const a = (i * TAU) / 144
    const x = Math.cos(a)
    const y = Math.sin(a)
    if (i % 2 === 0) {
      const inner = i % 12 ? 2.94 : 2.75
      ticks.push(x * inner, y * inner, 0, x * 3.06, y * 3.06, 0)
    }
    const r = 2.42 + Math.random() * 0.36
    dust.push(x * r, y * r, Math.random() * 0.5 - 0.25)
  }
  dial.add(new THREE.LineSegments(geometry(ticks), new THREE.LineBasicMaterial({ ...light, color: gold, opacity: 0.65 })))
  const motes = points(dial, dust, gold, 1.2)
  const amber = mesh(center, new THREE.OctahedronGeometry(1), crystal(0xff9128))
  amber.scale.set(0.83, 1.62, 0.7)
  amber.rotation.z = -0.2
  glow(center, [0, 0, 0], 5.4, 0xff8518).material.opacity = 0.63
  glow(amber, [0, 0, 0], 1.4, gold)
  return (t) => {
    motes.rotation.z = t * 0.1
    amber.rotation.y = t * 0.28
    amber.position.y = 0.14 * Math.sin(t * 0.9)
  }
}

function hearth(parent) {
  const bronze = finish(0x795036, { metalness: 0.56, roughness: 0.52 })
  instances(parent, new THREE.IcosahedronGeometry(1), bronze, 18, (pose, i) => {
    const a = (i * TAU) / 18
    pose.position.set(1.65 * Math.sin(a), 0.12, 1.65 * Math.cos(a))
    pose.rotation.y = a
    pose.scale.set(0.29, 0.16 + 0.04 * Math.sin(i * 7), 0.22)
  })
  orbit(parent, 1.35, 0xff9036, 0.54, Math.PI / 2).position.y = 0.14
  const halo = glow(parent, [0, 0.78, 0], 5.8, 0xff7824)
  const flame = glow(parent, [0, 1, 0], 2, gold)
  glow(parent, [0, 0.62, 0], 1.25, ivory)
  const sparks = points(parent, new Float32Array(48 * 3), 0xffbd55, 1.6)
  const positions = sparks.geometry.attributes.position
  sparks.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 2, 0), 2.6)
  return (t) => {
    const breath = Math.sin(t * 1.8)
    halo.material.opacity = 0.65 + 0.12 * breath
    flame.scale.set(1.7, 3.4 + 0.36 * breath, 1)
    for (let i = 0; i < positions.count; i++) {
      const u = (i / positions.count + t * (0.18 + 0.05 * Math.cos(i))) % 1
      const a = i * 2.4 + u * 3
      const r = 0.22 + u * (0.86 + 0.36 * Math.cos(i * 6.7))
      positions.setXYZ(i, r * Math.sin(a), 0.35 + 3.8 * u, r * Math.cos(a))
    }
    positions.needsUpdate = true
  }
}

function civilizations(at, gatePositions) {
  const sites = gatePositions.map((x) => at(x, -8.6))
  sites.push(at(56, -11), at(66, -2.3), at(73, -2.3), at(81, -2.3), at(55, 9.4), at(51, 9), at(76, 9.4))

  // Share the gilded arch, cut stones and radial texture across both banks.
  const path = []
  const colors = []
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48 - 0.5) * Math.PI * 1.72
    path.push(0.71 * Math.sin(a), 1.08 * Math.cos(a), 0)
    const glint = 0.52 + 0.48 * Math.cos(a * 3 + 1) ** 2
    colors.push(glint, 0.68 * glint, 0.26 * glint)
  }
  const arc = geometry(path)
  arc.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  const gilding = new THREE.LineBasicMaterial({ ...light, vertexColors: true, opacity: 0.78 })
  const cut = new THREE.OctahedronGeometry(1)
  const stones = [0x39d8ac, 0xf44850, gold].map(crystal)
  const halo = glow(null, [0, 0, 0], 2.3, gold)
  halo.material.opacity = 0.32
  const prisms = sites.map((site, i) => {
    const arch = group(site, [0, 1.1, 0])
    arch.rotation.x = -0.24
    arch.add(new THREE.Line(arc, gilding), halo.clone())
    const prism = mesh(arch, cut, stones[i % stones.length])
    prism.scale.set(0.29, 0.71, 0.29)
    return prism
  })
  return (t) => {
    prisms.forEach((prism, i) => {
      prism.position.y = 0.07 * Math.sin(t + i)
      prism.rotation.y = i + t * 0.32
    })
  }
}

function modern(parent) {
  const center = group(parent, [0, 3.1, 0])
  ball(center, [0, 0, 0], 0.29, lit(0xf2fbff), 12)
  glow(center, [0, 0, 0], 5.4, 0x408aff).material.opacity = 0.58
  glow(center, [0, 0, 0], 2.1, silver)
  const frame = group(center)
  orbit(frame, 2.72, silver, 0.82, -0.46)
  orbit(frame, 2.65, silver, 0.52, 0.85).rotation.y = 0.74
  orbit(frame, 2.86, gold, 0.83, 1.42).rotation.y = -0.65
  const track = orbit(frame, 3.44, silver, 0.32, 1.23)
  track.rotation.y = 0.38
  const trail = []
  for (let i = 0; i < 22; i++) {
    const a = -0.029 * i ** 1.25
    trail.push(3.44 * Math.cos(a), 3.44 * Math.sin(a), 0)
  }
  const dots = points(track, trail, silver, 2)
  glow(dots, [3.44, 0, 0], 0.96, ivory)
  return (t) => {
    frame.rotation.y = 0.15 * t
    dots.rotation.z = 0.55 * t
  }
}

export function landmarks(scene, depth, gatePositions) {
  const at = (x, offset) => group(scene, [x, 0, depth(x) + offset])
  const galaxy = cosmos(at(3, -5))
  const life = ocean(at(15, 4))
  const amber = mesozoic(at(27, -5))
  const fire = hearth(at(41, 5))
  const gates = civilizations(at, gatePositions)
  const satellite = modern(at(93, -5))
  return (t) => {
    galaxy.rotation.y = t * 0.12
    life(t)
    amber(t)
    fire(t)
    gates(t)
    satellite(t)
  }
}
