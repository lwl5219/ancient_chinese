import * as THREE from 'three'
import {
  exhibit,
  group,
  place,
  box,
  ball,
  rod,
  drum,
  tube,
  label,
  glass,
  glow,
  lit,
  loadGLB,
  instances,
} from './stage.js'

async function pit() {
  const s = exhibit([3.25, 4.5, 9.61], [0, 0.79, 0])
  const general = await loadGLB('./assets/models/terracotta_warrior.glb')
  general.scale.setScalar(2.79)
  place(s.group, general, [0, 0, 1.62])
  box(s.group, [0, -0.24, 0], [7.1, 0.44, 5.7], 0xa47250)
  for (const d of [-1, 1]) {
    box(s.group, [3.37 * d, 0.33, 0], [0.42, 0.79, 5.7], 0xbb865b)
    box(s.group, [1.09 * d, 0.16, 0], [0.26, 0.32, 5.7], 0xd5a975)
  }
  box(s.group, [0, 0.33, -2.76], [7, 0.71, 0.26], 0xb98559)
  for (let i = 0; i < 15; i++)
    box(s.group, [0, 0, i * 0.37 - 2.53], [6.55, 0.03, 0.345], i % 2 ? 0xdab894 : 0xe4bf98)
  const ranks = []
  for (const x of [-2.58, -1.68, 0, 1.68, 2.58])
    for (let i = 0; i < 5; i++) {
      if (x !== 0 || i <= 2) ranks.push([x, 0.01, i * 1.03 - 2.07])
    }
  // Batch the ranks by Blender mesh. The general retains the original hierarchy.
  general.updateMatrixWorld(true)
  const inverse = general.matrixWorld.clone().invert()
  general.traverse((node) => {
    if (!node.isMesh) return
    const local = inverse.clone().multiply(node.matrixWorld)
    const batch = new THREE.InstancedMesh(node.geometry, node.material, ranks.length)
    ranks.forEach((pos, i) => {
      const transform = new THREE.Matrix4().makeScale(1.49, 1.49, 1.49).setPosition(...pos)
      batch.setMatrixAt(i, transform.multiply(local))
    })
    s.group.add(batch)
  })
  s.labels = [label('将军俑', [0, 3.14, 1.62], true), label('陶俑方阵', [-2.29, 1.95, -1.32])]
  return s
}

function wall() {
  const s = exhibit([3.14, 5.14, 9.91], [0, 1.26, 0]),
    fires = []
  box(s.group, [0, -0.34, 0], [7.53, 0.48, 4.87], 0x758446)
  const route = (u) => [7 * u - 3.5, 1.31 + 0.38 * Math.cos(u * 9.5), 1.02 * Math.sin(u * 8.5)]
  for (let j = 0; j < 17; j++) {
    const [x, y, z] = route(j / 16)
    for (let i = 0; i < 4; i++) {
      const r = (1.25 - i * 0.24) * Math.min(1, 0.48 + Math.min(j, 16 - j) * 0.22)
      ball(
        s.group,
        [x, (y * (i + 1)) / 4 - 0.59, z],
        [r * 0.78, 0.45, r * 1.33],
        [0x597546, 0x698843, 0x829947, 0x9fa953][i],
        12,
      )
    }
  }
  for (let j = 0; j < 64; j++) {
    const [x, y, z] = route(j / 64),
      [a, b, c] = route((j + 1) / 64)
    const segment = group(s.group, [(x + a) / 2, (y + b) / 2, (z + c) / 2])
    segment.rotation.y = -Math.atan2(c - z, a - x)
    const length = Math.hypot(c - z, a - x) + 0.052
    box(segment, [0, -0.31, 0], [length, 0.78, 0.52], j % 2 ? 0xb4a891 : 0xc1b59b)
    for (const d of [-1, 1]) box(segment, [0, 0.13, 0.22 * d], [length, j % 2 ? 0.12 : 0.29, 0.09], 0xdacbad)
  }
  for (const u of [0.09, 0.72]) {
    const tower = group(s.group, route(u))
    box(tower, [0, 0.28, 0], [0.96, 1.18, 0.94], 0xaf9472)
    box(tower, [0, 0.88, 0], [1.09, 0.14, 1.07], 0xe2c499)
    for (const d of [-1, 1]) {
      for (let i = -1; i <= 1; i++) box(tower, [i * 0.37, 1.02, d * 0.45], [0.18, 0.19, 0.16], 0xd1b58f)
      box(tower, [d * 0.2, 0.52, 0.48], [0.16, 0.25, 0.024], 0x4d3929)
    }
    const fire = group(tower, [0, 0.96, 0])
    drum(fire, [0, 0.24, 0], 0, 0.21, 0.55, lit(0xff7d14), 9)
    glow(fire, [0, 0.22, 0], 1.2, 0xff9027)
    const smoke = Array.from({ length: 9 }, () => ball(fire, [0, 0, 0], 0.17, glass(0x545357, 0.62), 9))
    fire.visible = false
    fires.push({ fire, smoke })
  }
  let age = Infinity
  s.easterEggHint = '点燃烽火'
  s.onEasterEgg = () => {
    age = 0
    return '看！第二座烽火台收到信号了！'
  }
  s.update = (t, dt) => {
    age += dt
    fires.forEach(({ fire, smoke }, j) => {
      fire.visible = age > j * 1.2 && age < 8 + j
      smoke.forEach((p, i) => {
        const f = (i / 9 + t * 0.69) % 1
        p.position.set(0.54 * f, 0.36 + f * 1.5, 0.08 * Math.sin(i))
        p.material.opacity = 0.62 * (1 - f)
      })
    })
  }
  return s
}

function silkRoad() {
  const s = exhibit([1, 5.9, 6.72], [0, 0.26, 0])
  box(s.group, [0, -0.26, 0], [7.66, 0.49, 4.29], 0xdeae65)
  box(s.group, [-3.13, 0.005, 0.7], [1.34, 0.04, 2.72], 0x2589ad)
  for (let i = 0; i < 17; i++) {
    const x = 1.54 + (i % 5) * 0.42,
      z = -1.66 + Math.floor(i / 5) * 0.92
    drum(s.group, [x, 0.07, z], 0.41, 0.55, 0.27, 0xb98443, 7)
  }
  instances(s.group, new THREE.SphereGeometry(1, 10, 8), 0xf2cc82, 52, (o, i) => {
    o.position.set(-0.21 + (i % 7) * 0.32, 0, 0.16 + Math.floor(i / 7) * 0.25)
    o.rotation.y = 0.42
    o.scale.set(0.34, 0.11 + 0.06 * Math.cos(i), 0.15)
  })
  for (let i = 0; i < 9; i++) {
    const x = -0.57 + 0.26 * Math.sin(i),
      z = i * 0.4 - 1.66,
      h = 0.55 + 0.41 * Math.cos(i * 0.72) ** 2
    drum(s.group, [x, h / 2, z], 0, 0.41, h, 0x836858, 6)
    drum(s.group, [x, h * 0.84, z], 0, 0.14, h * 0.34, 0xfff9ea, 6)
  }
  const stops = [
    [3.1, 0.29, 0.76],
    [2.3, 0.35, -0.36],
    [1.35, 0.29, -1.17],
    [-1.41, 0.29, -1.26],
    [-3.27, 0.25, -0.99],
  ]
  const path = new THREE.CatmullRomCurve3(stops.map((p) => new THREE.Vector3(...p)))
  tube(s.group, path, 0.038, lit(0xffed70))
  stops.forEach(([x, y, z], i) => {
    drum(s.group, [x, y - 0.06, z], 0.16, 0.22, 0.19, 0x478448)
    ball(s.group, [x, y + 0.03, z], 0.095, lit(0xff8725))
    s.labels.push(label(['长安', '河西走廊', '敦煌', '撒马尔罕', '罗马'][i], [x, y + 0.46, z], i === 2))
  })
  const caravan = group(s.group)
  glow(caravan, [0, 0.24, 0], 1.05, 0xffb51b)
  for (let i = 0; i < 3; i++) {
    const camel = group(caravan, [0, 0, -i * 0.4])
    ball(camel, [0, 0.22, 0], [0.081, 0.085, 0.153], 0x87441c)
    for (const d of [-1, 1]) {
      ball(camel, [0, 0.29, d * 0.058], 0.067, 0xa55a26)
      rod(camel, [0, 0.21, d * 0.09], [0, 0.045, d * 0.09], 0.021, 0x71391a)
    }
    rod(camel, [0, 0.17, 0.12], [0, 0.39, 0.19], 0.04, 0x87441c)
    ball(camel, [0, 0.4, 0.22], 0.055, 0xa55a26)
  }
  s.update = (t) => {
    const u = (t * 0.067) % 1
    caravan.position.copy(path.getPointAt(u))
    caravan.lookAt(path.getTangentAt(u).add(caravan.position))
  }
  return s
}
export async function buildExhibit(exhibitId, ctx) {
  return { terracotta: pit, great_wall: wall, silk_road: silkRoad }[exhibitId](ctx)
}
