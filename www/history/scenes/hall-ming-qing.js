import * as THREE from 'three'
import { exhibit, group, mesh, finish, box, ball, rod, slab, roof, label } from './stage.js'

function ships() {
  const s = exhibit([3.42, 3.31, 9.35], [0, 1.42, 0])
  const waves = mesh(
    s.group,
    new THREE.PlaneGeometry(7.68, 5.15, 60, 38),
    finish(0x318da8, { roughness: 0.32 }),
  )
  waves.rotation.x = -Math.PI / 2
  const fleet = [true, false].map((big) => {
    const boat = group(s.group, big ? [0, 0, -0.69] : [0.94, 0, 1.54])
    const wood = big ? 0x932f21 : 0x423329,
      trim = big ? 0xffbe43 : 0x966849
    if (!big) boat.scale.setScalar(0.36)
    slab(
      boat,
      [
        [-3.47, 1.06],
        [-2.82, -0.11],
        [2.67, -0.11],
        [3.46, 1.25],
        [2.6, 0.81],
        [-2.52, 0.81],
      ],
      1.21,
      wood,
    )
    for (const d of [-1, 1]) {
      box(boat, [0, 0.62, 0.61 * d], [6.1, 0.075, 0.041], trim)
      for (let j = 0; j < 18; j++) ball(boat, [-2.71 + j * 0.32, 0.4, d * 0.61], 0.071, 0x302321, 9)
    }
    box(boat, [-2.42, 1, 0], [1.14, 0.6, 1.13], wood)
    if (big) roof(boat, [-2.42, 1.3, 0], 1.32, 1.31, 0.32, trim)
    const masts = big
      ? [
          [-2.4, 0],
          [-1.78, -0.47],
          [-1.2, 0.43],
          [-0.65, -0.45],
          [0, 0.14],
          [0.62, -0.47],
          [1.25, 0.47],
          [1.84, -0.39],
          [2.52, 0.11],
        ]
      : [
          [-1.9, 0],
          [0, 0],
          [1.94, 0],
        ]
    for (const [x, z] of masts) {
      const h = 3.81 - Math.abs(x) * 0.45 + (z < 0 ? 0.32 : 0),
        w = big ? 0.95 : 1.42
      rod(boat, [x, 0.72, z], [x, h + 0.23, z], 0.047, 0x683818, 0.029)
      const sail = group(boat, [x, h, z])
      sail.rotation.y = big ? 0.71 : -0.29
      const l = Math.min(h - 1.55, 2.31)
      slab(
        sail,
        [
          [-w * 0.47, -l],
          [w * 0.47, -l],
          [w * 0.38, -0.14],
          [-w * 0.32, 0],
        ],
        0.04,
        big ? 0xffda8f : 0xd6c3a0,
      )
      for (let j = 0; j <= 6; j++) {
        const f = j / 6
        rod(
          sail,
          [-w * (0.32 + 0.15 * f), -l * f, 0.029],
          [w * (0.38 + 0.09 * f), -l * f - 0.14 * (1 - f), 0.029],
          0.019,
          wood,
        )
      }
      slab(
        sail,
        [
          [0, 0.26],
          [0.46, 0.16],
          [0, 0.046],
        ],
        0.03,
        0xc02e18,
      )
    }
    return boat
  })
  s.labels = [
    label('郑和宝船 · 九桅复原示意', [-1.17, 4.32, -0.68], true),
    label('圣玛利亚号 · 比例示意', [1.25, 1.69, 1.57]),
  ]
  const p = waves.geometry.attributes.position
  s.update = (t) => {
    for (let i = 0; i < p.count; i++)
      p.setZ(i, 0.064 * Math.sin(p.getY(i) * 7 + t * 2 + p.getX(i)) + 0.031 * Math.cos(p.getX(i) * 4 - t))
    p.needsUpdate = true
    waves.geometry.computeVertexNormals()
    fleet.forEach((ship, i) => {
      ship.rotation.z = 0.019 * Math.sin(t + i)
      ship.position.y = 0.039 * Math.sin(t * 2 + i)
    })
  }
  return s
}

function forbiddenCity() {
  const s = exhibit([3.25, 7.24, 9.89], [0, 0.46, 0]),
    red = 0xb53921,
    gold = 0xf8a71b,
    marble = 0xfff6e6
  box(s.group, [0, -0.21, 0], [6.94, 0.41, 8.05], 0xc6ac8a)
  function palace(x, y, z, w, d, h) {
    const hall = group(s.group, [x, y, z])
    box(hall, [0, h * 0.46, 0], [w * 0.87, h * 0.92, d * 0.83], red)
    for (let i = 0; i <= 8; i++) {
      const px = (i / 8 - 0.5) * w * 0.95
      rod(hall, [px, 0, d * 0.46], [px, h, d * 0.46], w * 0.014, red)
      if (i < 8) box(hall, [px + w * 0.059, 0.42 * h, d * 0.42], [w * 0.077, h * 0.72, 0.03], 0x704021)
    }
    box(hall, [0, 0.88 * h, 0], [w, h * 0.17, d], 0x276961)
    roof(hall, [0, h, 0], w * 1.14, d * 1.24, h * 0.51, gold)
    roof(hall, [0, h * 1.4, 0], w * 1.02, d * 1.08, h * 0.57, gold)
  }
  for (let i = 0; i < 3; i++) {
    const w = 4.67 - 0.48 * i,
      y = 0.12 + 0.23 * i,
      d = 3.41 - 0.4 * i
    box(s.group, [0, y, -1.92], [w, 0.23, d], marble)
    for (const side of [-1, 1]) {
      for (let j = 0; j <= 10; j++)
        box(s.group, [side * w * 0.49, y + 0.19, -1.92 + d * (j / 10 - 0.5)], [0.051, 0.21, 0.056], marble)
      box(s.group, [side * w * 0.49, y + 0.27, -1.92], [0.064, 0.054, d], marble)
    }
  }
  for (let i = 0; i < 10; i++)
    box(s.group, [0, 0.035 * (i + 1), 0.12 - i * 0.094], [0.91, 0.07 * (i + 1), 0.11], marble)
  palace(0, 0.71, -1.98, 3.23, 1.59, 0.92)
  box(s.group, [0, 0.021, 1.12], [6.68, 0.043, 0.77], 0x318698)
  for (let i = -2; i <= 2; i++) {
    const bridge = group(s.group, [i * 0.95, 0.06, 1.12])
    for (let j = -5; j <= 5; j++) {
      const y = 0.21 - 0.007 * j * j
      box(bridge, [0, y, j * 0.13], [i ? 0.49 : 0.67, 0.19, 0.14], marble)
      for (const d of [-1, 1])
        box(bridge, [d * (i ? 0.22 : 0.31), y + 0.16, j * 0.13], [0.052, 0.24, 0.058], marble)
    }
  }
  box(s.group, [0, 0.42, 3.32], [6.77, 0.84, 1.01], red)
  for (let i = -1; i <= 1; i++) box(s.group, [i * 0.72, 0.33, 3.84], [0.43, 0.67, 0.04], 0x542d1e)
  palace(0, 0.84, 3.32, 2.76, 0.83, 0.53)
  for (const d of [-1, 1]) {
    box(s.group, [d * 3.03, 0.43, 2.71], [0.79, 0.86, 2.02], red)
    palace(d * 3, 0.86, 2.06, 0.88, 0.78, 0.46)
    palace(d * 3, 0.86, 3.38, 0.88, 0.78, 0.46)
    box(s.group, [d * 3.29, 0.33, -0.93], [0.21, 0.66, 6.42], red)
  }
  s.labels = [
    label('午门', [0, 2.13, 3.32]),
    label('金水桥', [-1.79, 0.67, 1.13]),
    label('太和殿', [0, 2.96, -1.96], true),
  ]
  return s
}

export async function buildExhibit(exhibitId, ctx) {
  return { zhenghe_ship: ships, forbidden_city: forbiddenCity }[exhibitId](ctx)
}
