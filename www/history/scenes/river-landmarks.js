import * as THREE from 'three'
import { ball, box, drum, glow, group, instances, lit, rod, slab, tube, TAU } from './stage.js'

const gold = 0xffcf76
const ivory = 0xffedcf
const jade = 0x38ac89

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
  ball(parent, [5, 1, 1], 1.46, 0x4276af)
  ball(parent, [6.8, 2.45, 1], 0.41, ivory)
  return galaxy
}

function ocean(parent) {
  const bay = ball(parent, [0, -0.35, 0], [6, 0.52, 3.3], 0x155996)
  for (let i = 0; i < 4; i++) {
    const h = 1.2 + 0.5 * Math.cos(i * 2)
    drum(parent, [i - 2, h / 2, 0], 0.2, 0.68, h, 0x293857, 7)
    glow(parent, [i - 2, h, 0], 2.2, 0x49ebff)
  }
  for (let i = 0; i < 6; i++) {
    const fish = group(parent, [i * 1.2 - 3, 1.2 + Math.sin(i), 1.8])
    ball(fish, [0, 0, 0], [0.65, 0.29, 0.32], 0x11324c, 9)
    slab(
      fish,
      [
        [-0.4, 0],
        [-1, 0.39],
        [-1, -0.39],
      ],
      0.12,
      0x237da1,
    )
    ball(fish, [0.34, 0.06, 0.25], 0.052, lit(gold))
  }
  return bay
}

function dinosaurs(parent) {
  ball(parent, [0, -0.42, 0], [6.7, 0.8, 3.4], 0x135248, 14)
  for (let i = 0; i < 3; i++) {
    const h = [2.4, 4, 2.9][i]
    drum(parent, [i * 2 - 3, h / 2, -1], 0.45, 2.4, h, 0x394459, 7)
    drum(parent, [i * 2 - 3, h, -1], 0.43, 0.53, 0.16, lit(0xff8052), 7)
  }
  glow(parent, [-1, 4, -1], 3, 0xef4825)
  for (const [x, z, k] of [
    [1, 1, 1],
    [-2, 1.8, 0.55],
  ]) {
    const d = group(parent, [x, 0.24, z])
    d.scale.setScalar(k)
    const hide = 0x7bd6a2
    ball(d, [0, 1.6, 0], [1.75, 0.84, 0.68], hide)
    tube(
      d,
      [
        [1, 1.6, 0],
        [1.8, 2.4, 0],
        [2.45, 4.2, 0],
        [3, 4.42, 0],
      ],
      0.3,
      hide,
    )
    ball(d, [3, 4.42, 0], [0.55, 0.33, 0.32], hide)
    rod(d, [-1, 1.6, 0], [-4, 0.9, 0], 0.58, hide, 0.045)
    for (const a of [-1, 1])
      for (const b of [-1, 1]) rod(d, [a, 1.45, b * 0.36], [a, 0, b * 0.41], 0.32, hide, 0.23)
  }
  instances(parent, new THREE.SphereGeometry(1, 6, 4), jade, 96, (p, i) => {
    const a = ((i % 8) * TAU) / 8
    p.position.set(Math.floor(i / 8) - 5.5 + 0.4 * Math.sin(a), 0.53, 2.42 + 0.44 * Math.cos(a))
    p.rotation.set(0.88, a, 0, 'YXZ')
    p.scale.set(0.17, 0.87, 0.055)
  })
}

function savanna(parent) {
  for (let i = 0; i < 4; i++)
    ball(parent, [i * 2.6 - 4, -0.54, Math.sin(i * 4)], [3, 1.35, 2.7], i % 2 ? 0xb97531 : 0xe4ae51, 12)
  for (const x of [-3, 3]) {
    rod(parent, [x, 0, 0], [x + 0.4, 2.6, 0], 0.19, 0x744037, 0.09)
    ball(parent, [x + 0.4, 2.6, 0], [1.86, 0.51, 1.12], 0x657942, 10)
  }
  for (let i = -1; i <= 1; i++)
    rod(parent, [i * 0.28, 0.52, 1], [0, 2.36 - Math.abs(i), 1], 0.46, lit(i ? 0xff7524 : gold), 0)
  return glow(parent, [0, 1.6, 1], 5, 0xff8a2c)
}

function china(parent, gates) {
  const red = 0xb4312a
  const ridge = Array.from({ length: 12 }, (_, i) => [
    i * 1.65,
    1 + 0.54 * Math.cos(i * 1.5),
    -2 + Math.sin(i),
  ])
  tube(parent, ridge, 0.38, 0x987353)
  for (const [x, y, z] of ridge.filter((_, i) => i % 2 === 0)) box(parent, [x, y, z], [1, 1.52, 1], 0xcc9a6d)
  gates.forEach((gate, i) => {
    const pillar = i % 2 ? 1.7 : 2
    for (const side of [-1, 1]) drum(gate, [side * 0.56, pillar / 2, 0], 0.1, 0.13, pillar, red, 8)
    box(gate, [0, pillar - 0.36, 0], [1.6, 0.16, 0.25], gold)
    slab(
      gate,
      [
        [-1, 0.23],
        [-0.87, 0],
        [0.87, 0],
        [1, 0.23],
        [0.55, 0.16],
        [0, 0.44],
        [-0.55, 0.16],
      ],
      0.84,
      red,
      [0, pillar, 0],
    )
    box(gate, [0, pillar, 0], [1.8, 0.08, 0.94], lit(gold))
  })
  drum(parent, [2, 1, 0.6], 0.81, 0.58, 1, 0x4fb497, 8)
  for (const x of [1.56, 2.44]) box(parent, [x, 0.3, 0.6], [0.21, 0.67, 0.22], 0x449883)
  glow(parent, [2, 1.64, 0.6], 3, gold)
}

function dome(parent, color) {
  drum(parent, [0, 0.78, 0], 1.32, 1.44, 1.56, ivory, 12)
  ball(parent, [0, 1.57, 0], [1.31, 1.48, 1.31], color)
  rod(parent, [0, 2.8, 0], [0, 3.86, 0], 0.13, gold, 0)
}

function civilizations(at, gates) {
  china(at(56, -11), gates)
  const temple = at(66, -2.3)
  box(temple, [0, 0, 0], [5, 0.42, 2.28], ivory)
  instances(temple, new THREE.CylinderGeometry(0.18, 0.22, 2, 10), ivory, 12, (p, i) =>
    p.position.set((i % 6) * 0.77 - 1.92, 1.18, i < 6 ? -0.73 : 0.73),
  )
  slab(
    temple,
    [
      [-2.48, 0],
      [2.48, 0],
      [0, 1.05],
    ],
    2.12,
    ivory,
    [0, 2.15, 0],
  )
  const arena = at(73, -2.3)
  for (let i = 0; i < 5; i++) {
    const x = i * 1.14 - 2.28
    box(arena, [x, 0.94, 0], [0.28, 1.88, 0.72], ivory)
    if (i < 4)
      tube(
        arena,
        [
          [x, 1, 0],
          [x + 0.57, 1.59, 0],
          [x + 1.14, 1, 0],
        ],
        0.16,
        ivory,
      )
  }
  box(arena, [0, 1.97, 0], [4.92, 0.36, 0.84], ivory)
  dome(at(81, -2.3), 0xbe5942)
  const giza = at(55, 9.4)
  for (let i = 0; i < 3; i++)
    drum(giza, [i * 2.7, 1.68 - i * 0.32, 0], 0, 2.6 - i * 0.43, 3.36 - i * 0.64, gold, 4).rotation.y = 0.78
  const tower = at(51, 9)
  for (let i = 0; i < 5; i++)
    box(tower, [0, 0.26 + i * 0.51, 0], [4 - i * 0.62, 0.52, 3 - i * 0.46], 0xce894a)
  const mosque = at(76, 9.4)
  dome(mosque, jade)
  for (const x of [-2, 2]) drum(mosque, [x, 1.8, 0], 0.12, 0.26, 3.6, ivory)
}

function modern(parent) {
  instances(parent, new THREE.BoxGeometry(), 0x5588b5, 24, (p, i) => {
    const height = 1.6 + 4 * Math.sin(i * 3.8) ** 4
    p.scale.set(0.65, height, 0.72)
    p.position.set((i % 12) * 0.83 - 4, height / 2, -Math.floor(i / 12) * 1.2)
    if (i % 4 === 0)
      rod(
        parent,
        [p.position.x, height, p.position.z],
        [p.position.x, height + 1.6, p.position.z],
        0.1,
        lit(ivory),
        0,
      )
  })
  box(parent, [-3, 0.62, 2], [8, 0.23, 1.28], 0x82bcdc)
  for (const z of [1.45, 2.55]) {
    const path = Array.from({ length: 13 }, (_, i) => {
      const x = (i * 2) / 3 - 7,
        h = 0.7 + 2.4 * Math.sin((i * Math.PI) / 12)
      rod(parent, [x, 0.62, z], [x, h, z], 0.038, ivory)
      return [x, h, z]
    })
    tube(parent, path, 0.12, lit(0x81ecff))
  }
  const rocket = group(parent, [4, 4, 1])
  drum(rocket, [0, 1.5, 0], 0.36, 0.44, 3, ivory)
  drum(rocket, [0, 3.52, 0], 0, 0.36, 1.04, 0xe55439)
  drum(rocket, [0, -1, 0], 0.37, 0, 2, lit(gold))
  glow(rocket, [0, -0.8, 0], 3.6, 0xff8c30)
  return rocket
}

export function landmarks(scene, depth, gatePositions) {
  const at = (x, offset) => group(scene, [x, 0, depth(x) + offset])
  const galaxy = cosmos(at(3, -5))
  const bay = ocean(at(15, 4))
  dinosaurs(at(27, -5))
  const fire = savanna(at(41, 5))
  civilizations(
    at,
    gatePositions.map((x) => at(x, -8.6)),
  )
  const rocket = modern(at(93, -5))
  return (t) => {
    galaxy.rotation.y = t * 0.12
    bay.material.emissive.setRGB(0, 0.05, 0.14 + 0.08 * Math.sin(t * 2))
    fire.material.opacity = 0.84 + 0.14 * Math.sin(t * 9)
    rocket.position.y = 3.3 + 1.64 * Math.sin(t * 0.55)
  }
}
