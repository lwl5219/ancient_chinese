import { t } from '../i18n.js'
import * as THREE from 'three'
import {
  exhibit,
  group,
  mesh,
  box,
  drum,
  ball,
  rod,
  tube,
  glass,
  label,
  glow,
  lit,
  roof,
  instances,
  makeMuseumPedestal,
  texture,
  finish,
} from './stage.js'

function river(s, bankWidth = 1.34) {
  box(s.group, [0, -0.22, 0], [7.5, 0.37, 5.24], 0x358ba8)
  for (const d of [-1, 1])
    box(s.group, [(3.75 - bankWidth / 2) * d, 0.06, 0], [bankWidth, 0.53, 5.27], 0xb8925f)
  instances(s.group, new THREE.BoxGeometry(1, 1, 1), 0x8cdadf, 88, (o, i) => {
    o.position.set(2.27 * Math.sin(i * 5), -0.025, 2.5 * Math.sin(i * 7.21))
    o.scale.set(0.13 + 0.14 * Math.abs(Math.sin(i)), 0.016, 0.023)
  })
}
function zhaozhou() {
  const s = exhibit([2.18, 2.71, 9.39], [0, 0.76, 0]),
    stone = 0xdecdb3
  river(s, 0.84)
  const shape = new THREE.Shape()
  shape.moveTo(-3, 0)
  shape.lineTo(-2.34, 0)
  shape.quadraticCurveTo(0, 2.72, 2.34, 0)
  shape.lineTo(3, 0)
  shape.lineTo(3, 1.04)
  shape.quadraticCurveTo(0, 2.42, -3, 1.04)
  shape.closePath()
  const holes = []
  for (const d of [-1, 1])
    for (const [x, y, r] of [
      [2.59, 0.78, 0.257],
      [2, 0.988, 0.218],
    ]) {
      const hole = new THREE.Path()
      hole.absarc(d * x, y, r, 0, Math.PI * 2, true)
      shape.holes.push(hole)
      holes.push([d * x, y, r])
      for (const z of [-0.591, 0.591]) {
        const trim = mesh(s.group, new THREE.TorusGeometry(r, 0.033, 8, 36), lit(0xffb342), [d * x, y, z])
        trim.rotation.y = 0
      }
    }
  mesh(
    s.group,
    new THREE.ExtrudeGeometry(shape, { depth: 1.16, bevelEnabled: false, curveSegments: 32 }),
    stone,
    [0, 0, -0.58],
  )
  const deck = (x) => 1.73 - 0.69 * (x / 3) ** 2
  for (const d of [-1, 1]) {
    const rail = []
    for (let i = 0; i <= 24; i++) {
      const x = i * 0.25 - 3
      box(s.group, [x, deck(x) + 0.14, 0.52 * d], [0.072, 0.32, 0.075], stone)
      rail.push([x, deck(x) + 0.24, 0.52 * d])
    }
    tube(s.group, rail, 0.044, stone)
    tube(
      s.group,
      Array.from({ length: 33 }, (_, i) => {
        const x = 2.34 * (i / 16 - 1)
        return [x, 1.36 * (1 - (x / 2.34) ** 2), d * 0.58]
      }),
      0.054,
      0x997c58,
    )
  }
  const flood = group(s.group)
  const water = box(flood, [0, 0.5, -1.63], [5.87, 1, 2.05], glass(0x54cadd, 0.71))
  const jets = holes.map(([x, y, r]) => {
    const path = Array.from({ length: 16 }, (_, i) => {
      const f = i / 15
      return [x, y * (1 - f * f), 0.41 + f * 1.76]
    })
    const jet = tube(flood, path, r * 0.73, glass(0x28a7df, 0.72))
    const foam = Array.from({ length: 16 }, () => ball(flood, [x, y, 0.58], 0.04, 0xc3faff, 8))
    return { jet, foam, x, y, r }
  })
  flood.visible = false
  let age = Infinity
  s.labels = [label(t("敞肩小拱 · 两边各两个", "Two small arches per side"), [-2.17, 1.96, 0], true), label(t("主拱", "Main arch"), [0, 0.66, 0.66])]
  s.easterEggHint = t("让洪水穿过四个小拱", "Send water through the little arches")
  s.onEasterEgg = () => {
    age = 0
    return t("四个小拱一起排水，帮大桥减轻压力！", "Four little arches let water through and ease the pressure!")
  }
  s.update = (t, dt) => {
    age += dt
    flood.visible = age < 5
    const h = Math.max(0, Math.min(1, age, 5 - age))
    water.scale.y = h * 1.22
    water.position.y = h * 0.61
    if (!flood.visible) return
    jets.forEach(({ jet, foam, x, y, r }, i) => {
      const flow = THREE.MathUtils.smoothstep(h * 1.22, y - r, y)
      jet.material.opacity = flow * 0.79
      jet.position.y = 0.024 * Math.sin(6 * t + i)
      foam.forEach((p, j) => {
        const f = (age * 1.72 + j / 16) % 1
        p.position.set(x + r * Math.sin(j * 4) * 0.56, y * (1 - f * f) + r * 0.63, 0.46 + f * 1.83)
        p.scale.setScalar(flow * (0.02 + f * 0.054))
      })
    })
  }
  return s
}

function changan() {
  const s = exhibit([0.76, 8.23, 6.98], [0, 0, 0])
  box(s.group, [0, -0.17, 0], [7.4, 0.34, 6.73], 0xcfa776)
  const wards = []
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 9; j++) {
      const x = (i - 5.5) * 0.55 + (i < 6 ? -0.16 : 0.16),
        z = j * 0.565 - 1.65
      wards.push([x, z])
    }
  instances(s.group, new THREE.BoxGeometry(0.47, 0.14, 0.48), 0xebe0b7, 108, (o, i) => {
    const [x, z] = wards[i]
    o.position.set(x, 0.07, z)
  })
  instances(s.group, new THREE.CylinderGeometry(0.09, 0.16, 0.125, 4), 0x5b716d, 432, (o, i) => {
    const [x, z] = wards[Math.floor(i / 4)]
    o.position.set(x + (i % 2 ? 0.11 : -0.11), 0.192, z + (i % 4 < 2 ? 0.117 : -0.117))
    o.rotation.y = Math.PI / 4
  })
  box(s.group, [0, 0.015, 0.61], [0.33, 0.024, 5.45], 0xffdf97)
  for (const d of [-1, 1]) {
    const x = 1.535 * d
    box(s.group, [x, 0.27, 0.61], [1.05, 0.24, 1.07], 0xb2522d)
    roof(s.group, [x, 0.4, 0.61], 1.2, 1.2, 0.25, 0xca9239)
    s.labels.push(label(d < 0 ? t("西市", "West Market") : t("东市", "East Market"), [x, 0.91, 0.61]))
  }
  for (const [x, z, w, name] of [
    [0, -2.54, 2.48, t("宫城 · 皇城", "Palace and Imperial City")],
    [2.19, -2.83, 1.55, t("大明宫", "Daming Palace")],
  ]) {
    box(s.group, [x, 0.27, z], [w, 0.54, 0.95], 0xad3d27)
    roof(s.group, [x, 0.55, z], w + 0.23, 1.2, 0.44, 0xdb9a2a)
    s.labels.push(label(name, [x, 1.34, z]))
  }
  for (let i = 0; i < 7; i++) {
    const w = 0.61 - i * 0.052
    box(s.group, [1.32, 0.33 + i * 0.19, 2.36], [w, 0.19, w], 0xe5c493)
    box(s.group, [1.32, 0.43 + i * 0.19, 2.36], [w + 0.09, 0.048, w + 0.09], 0x956240)
  }
  s.labels.push(label(t("大雁塔", "Giant Wild Goose Pagoda"), [1.32, 1.97, 2.36]), label(t("朱雀大街", "Zhuque Avenue"), [0, 0.12, 2.43], true))
  return s
}

function inventions() {
  const s = exhibit([1.21, 6.19, 6.94], [0, 0.55, 0]),
    table = group(s.group)
  table.add(makeMuseumPedestal(3, 0.36, 0x93512e))
  for (const a of [0, Math.PI / 2]) box(table, [0, 0.37, 0], [5.9, 0.026, 0.037], 0x975d30).rotation.y = a
  const vat = group(table, [-1.17, 0.39, -1.18])
  box(vat, [0, 0.23, 0], [1.55, 0.45, 1.26], 0x976641)
  box(vat, [0, 0.47, 0], [1.4, 0.041, 1.12], 0xefe1ba)
  const screen = group(vat, [0, 0.79, 0])
  screen.rotation.x = 0.68
  for (let i = 0; i < 18; i++) box(screen, [i * 0.068 - 0.58, 0, 0], [0.056, 0.05, 1.02], 0xd1a256)
  for (const d of [-1, 1]) box(screen, [0, 0, d * 0.49], [1.34, 0.08, 0.09], 0x8f552c)
  const tray = group(table, [1.17, 0.39, -1.18])
  box(tray, [0, 0.07, 0], [1.76, 0.14, 1.36], 0x73432a)
  Array.from(t("日月星辰天地山水风雨春秋", "SUNMOONSTARS")).forEach((ch, i) => {
    const tile = group(tray, [((i % 4) - 1.5) * 0.4, 0.22, (Math.floor(i / 4) - 1) * 0.41])
    box(tile, [0, 0, 0], [0.36, 0.26, 0.37], 0xc3794e)
    const map = texture((c) => {
      c.scale(-1, 1)
      c.fillStyle = '#512c16'
      c.font = 'bold 102px serif'
      c.fillText(ch, -116, 100)
    }, 128)
    mesh(
      tile,
      new THREE.PlaneGeometry(0.34, 0.34),
      finish(0xffffff, { map, transparent: true }),
      [0, 0.131, 0],
    ).rotation.x = -Math.PI / 2
  })
  const compass = group(table, [-1.15, 0.4, 1.16])
  box(compass, [0, 0.1, 0], [1.58, 0.19, 1.57], 0x517361)
  drum(compass, [0, 0.21, 0], 0.71, 0.71, 0.05, 0xd5a454)
  for (let i = 0; i < 24; i++) {
    const tick = group(compass)
    tick.rotation.y = (i * Math.PI) / 12
    box(tick, [0, 0.25, 0.62], [0.031, 0.018, 0.12], 0x463226)
  }
  const spoon = group(compass, [0, 0.35, 0])
  ball(spoon, [-0.16, 0, 0], [0.25, 0.097, 0.18], 0x29383c)
  rod(spoon, [0, 0, 0], [0.56, 0.08, 0], 0.045, 0x29383c)
  const rocket = group(table, [1.22, 0.39, 1.13])
  drum(rocket, [0, 0.53, 0], 0.19, 0.19, 1.06, 0xb12f23)
  drum(rocket, [0, 1.22, 0], 0, 0.23, 0.39, 0xffb73b)
  rod(rocket, [0.2, 0, 0], [0.2, 1.12, 0], 0.033, 0x884526)
  const sparks = Array.from({ length: 32 }, (_, i) =>
    ball(rocket, [0, 0, 0], 0.057, lit(i % 2 ? 0xff3b23 : 0xffb304), 8),
  )
  let age = Infinity
  s.labels = [
    label(t("造纸", "Papermaking"), [0, 1.47, 0], false, vat),
    label(t("活字", "Movable type"), [0, 0.95, 0], false, tray),
    label(t("司南", "Compass"), [0, 0.52, 0.87], true, compass),
    label(t("火药", "Gunpowder"), [0, 0.24, 0.92], false, rocket),
  ]
  s.onEasterEgg = () => {
    age = 0
    return t("司南转起来，小烟花开花啦！", "The compass spins and a firework blooms!")
  }
  s.update = (t, dt) => {
    table.rotation.y = 0.13 * t
    age += dt
    spoon.rotation.y = Math.min(3, age) ** 0.5 * 11
    sparks.forEach((p, i) => {
      p.visible = age < 2.3
      if (!p.visible) return
      const u = Math.max(0, age - 0.61)
      p.position.set(
        Math.sin(i * 4) * u,
        1.36 + Math.min(age, 0.61) * 1.8 + u * ((i % 5) * 0.43) - u * u,
        Math.cos(i * 4) * u,
      )
      p.scale.setScalar(0.055 * (1 - age / 2.3))
    })
  }
  return s
}

function rainbowBridge() {
  const s = exhibit([3.37, 3.64, 9.79], [0, 0.94, 0])
  river(s)
  const arch = (x) => 1.69 - 0.185 * x * x
  for (let i = 0; i < 39; i++) {
    const x = i * 0.142 - 2.7
    box(s.group, [x, arch(x), 0], [0.155, 0.093, 1.35], i % 2 ? 0xbd7e45 : 0xa16333).rotation.z = Math.atan(
      -0.37 * x,
    )
    if (i % 2 === 0)
      for (const d of [-1, 1])
        rod(s.group, [x, arch(x), d * 0.65], [x, arch(x) + 0.38, d * 0.65], 0.034, 0x803721)
  }
  for (const d of [-1, 1]) {
    tube(
      s.group,
      Array.from({ length: 13 }, (_, i) => [i * 0.45 - 2.7, arch(i * 0.45 - 2.7) + 0.34, d * 0.65]),
      0.042,
      0x9f4024,
    )
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 6; i++) {
        const x = i * 0.81 - 2.43,
          z = d * (0.58 - 0.15 * j)
        rod(
          s.group,
          [x - 0.18, arch(x) - 0.17, z],
          [x + 0.96, arch(x + 0.81) - 0.17, z],
          0.089,
          j % 2 ? 0x7c3d21 : 0xb5773f,
        )
      }
    for (const z of [-1.63, 1.64]) {
      const house = group(s.group, [d * 3.13, 0.34, z])
      box(house, [0, 0.49, 0], [1.07, 0.98, 1.29], 0xffdfa6)
      roof(house, [0, 1, 0], 1.43, 1.59, 0.54, 0x43545a)
      for (const side of [-1, 1]) {
        box(house, [side * 0.39, 0.5, 0.66], [0.07, 1, 0.07], 0x832a16)
        ball(house, [side * 0.39, 0.83, 0.77], [0.124, 0.17, 0.124], lit(0xff6321))
        glow(house, [side * 0.39, 0.83, 0.78], 0.6, 0xff9923)
      }
    }
  }
  const boats = [-1, 1].map((d) => {
    const boat = group(s.group, [d * 0.81, 0.07, 0])
    ball(boat, [0, 0, 0], [0.36, 0.17, 0.96], 0x864020)
    rod(boat, [0, 0.1, 0], [0, 1.18, 0], 0.026, 0x703821)
    box(boat, [0, 0.72, 0], [0.61, 0.76, 0.045], 0xffe6b4).rotation.y = 0.37
    return boat
  })
  s.labels = [label(t("虹桥 · 无水中桥墩", "Rainbow Bridge · No river piers"), [0, 2.56, 0], true), label(t("汴河", "Bian River"), [-1, 0.07, 2.21])]
  s.update = (t) =>
    boats.forEach((b, i) => {
      b.position.z = (i ? 1 : -1) * 1.84 * Math.sin(t * 0.48)
    })
  return s
}
export async function buildExhibit(exhibitId, ctx) {
  return {
    zhaozhou_bridge: zhaozhou,
    changan_grid: changan,
    four_inventions: inventions,
    qingming_river: rainbowBridge,
  }[exhibitId](ctx)
}
