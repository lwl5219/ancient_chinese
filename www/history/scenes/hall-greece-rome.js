import * as THREE from 'three'
import {
  exhibit,
  group,
  box,
  drum,
  ball,
  ring,
  rod,
  slab,
  tube,
  label,
  mesh,
  instances,
  lit,
  makeMuseumPedestal,
  TAU,
} from './stage.js'

const marble = 0xfff5d9
function parthenon() {
  const s = exhibit([5.8, 4.42, 8.74], [0, 1.23, 0])
  drum(s.group, [0, -0.27, 0], 4.04, 3.86, 0.51, 0xc3a57a, 13)
  for (let i = 0; i < 3; i++)
    box(s.group, [0, 0.076 + 0.15 * i, 0], [4.12 - i * 0.19, 0.153, 6.9 - i * 0.19], marble)
  box(s.group, [0, 1.21, 0], [2.07, 1.56, 4.46], 0xd7c7ab)
  box(s.group, [0, 1.06, 2.24], [0.72, 1.28, 0.06], 0x735433)
  const points = []
  for (const d of [-1, 1]) {
    for (let j = 0; j < 8; j++) points.push([(j - 3.5) * 0.469, 3.04 * d])
    for (let j = 1; j < 16; j++) points.push([1.6415 * d, (j - 8) * 0.38])
    const gable = group(s.group, [0, 2.41, 3.1 * d])
    slab(
      gable,
      [
        [-2, 0],
        [2, 0],
        [0, 0.66],
      ],
      0.23,
      0xe6d6b6,
    )
    for (const side of [-1, 1])
      rod(gable, [0, 0.68, 0.136 * d], [side * 2.12, -0.02, 0.136 * d], 0.066, marble)
  }
  const shaft = new THREE.CylinderGeometry(0.143, 0.17, 1.48, 100, 12),
    p = shaft.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      y = p.getY(i)
    const factor = 0.987 + 0.036 * Math.cos(Math.atan2(x, z) * 20) + 0.035 * (1 - (y / 0.74) ** 2)
    p.setX(i, x * factor)
    p.setZ(i, z * factor)
  }
  shaft.computeVertexNormals()
  for (const [geo, y] of [
    [shaft, 1.19],
    [new THREE.CylinderGeometry(0.205, 0.14, 0.14, 24), 1.99],
    [new THREE.BoxGeometry(0.37, 0.085, 0.37), 2.09],
  ]) {
    instances(s.group, geo, marble, points.length, (o, i) => o.position.set(points[i][0], y, points[i][1]))
  }
  box(s.group, [0, 2.27, 0], [3.94, 0.29, 6.52], marble)
  for (const d of [-1, 1])
    box(s.group, [1.04 * d, 2.73, 0], [2.24, 0.11, 6.69], 0xbd7650).rotation.z = -d * 0.32
  const olive = group(s.group, [2.69, 0, 1.85])
  tube(
    olive,
    [
      [0, 0, 0],
      [0.09, 0.65, 0],
      [-0.12, 1.24, 0],
    ],
    0.11,
    0x81522b,
  )
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4
    const end = [0.47 * Math.sin(a), 1.24 + 0.36 * Math.sin(i), 0.49 * Math.cos(a)]
    rod(olive, [0, 0.59, 0], end, 0.055, 0x825627, 0.024)
    ball(olive, end, [0.37, 0.31, 0.38], i % 2 ? 0xe1ad37 : 0xbbae35, 9)
  }
  s.labels = [label('多立克柱', [0.12, 1.62, 3.26], true), label('三角山花', [0, 3.55, 2.94])]
  return s
}

function arena() {
  const s = exhibit([4.27, 6.81, 7.69], [0, 0.91, 0])
  const oval = group(s.group)
  oval.scale.z = 0.76
  drum(oval, [0, 0.035, 0], 3.55, 3.59, 0.16, 0xdcb375, 96)
  for (let i = 0; i < 12; i++) {
    const r = 1.36 + i * 0.129
    mesh(oval, new THREE.CylinderGeometry(r, r, 0.14 + i * 0.14, 80, 1, true), 0xad7950, [
      0,
      0.16 + i * 0.07,
      0,
    ])
    mesh(oval, new THREE.RingGeometry(r, r + 0.14, 80), 0xedd1a3, [0, 0.23 + i * 0.14, 0]).rotation.x =
      -Math.PI / 2
  }
  // One perforated voussoir panel, repeated tangentially around each gallery.
  const panel = new THREE.Shape()
  panel.moveTo(-0.31, 0)
  panel.lineTo(-0.203, 0)
  panel.lineTo(-0.203, 0.36)
  panel.absarc(0, 0.36, 0.203, Math.PI, 0, true)
  panel.lineTo(0.203, 0)
  panel.lineTo(0.31, 0)
  panel.lineTo(0.31, 0.67)
  panel.lineTo(-0.31, 0.67)
  panel.closePath()
  const geo = new THREE.ExtrudeGeometry(panel, {
    depth: 0.24,
    bevelEnabled: false,
    curveSegments: 9,
  }).translate(0, 0, -0.12)
  for (let j = 0; j < 3; j++) {
    for (const [geometry, offset, radius, color] of [
      [geo, 0, 3.31, 0xd6af84],
      [new THREE.CylinderGeometry(0.052, 0.067, 0.65, 9), 0.325, 3.45, marble],
    ]) {
      instances(oval, geometry, color, 36, (o, i) => {
        const a = ((i + (offset ? 0.5 : 0)) * TAU) / 36
        o.position.set(radius * Math.sin(a), 0.11 + j * 0.71 + offset, radius * Math.cos(a))
        o.rotation.y = a
      })
    }
    ring(oval, [0, 0.8 + j * 0.71, 0], 3.35, 0.125, 0xe8c699)
  }
  s.labels = [label('沙地竞技场', [0, 0.25, 0], true), label('三层拱廊', [2.96, 2.76, 0.25])]
  return s
}

function caesar() {
  const s = exhibit([2.28, 6.12, 8.56], [0, 0.92, 0])
  box(s.group, [0, -0.27, 0], [7.22, 0.53, 5.54], 0xcab47b)
  const river = Array.from({ length: 13 }, (_, i) => [i * 0.6 - 3.6, -0.031, 0.39 * Math.sin(i * 0.84)])
  tube(s.group, river, 0.39, 0x2484a1).scale.y = 0.14
  const route = [
    [-0.37, 0.11, 1.87],
    [-2.39, 0.11, -1.94],
    [2.81, 0.11, 1.86],
  ]
  tube(s.group, route, 0.042, lit(0xfff1a9))
  route.forEach((p, i) => {
    ball(s.group, p, 0.139, 0xc93923)
    s.labels.push(label(['罗马', '高卢', '埃及'][i], [p[0], 0.55, p[2]]))
  })
  const standard = group(s.group, [-1, 0, 0])
  rod(standard, [0, 0, 0], [0, 2.71, 0], 0.063, 0x864528)
  rod(standard, [-0.59, 2.18, 0], [0.59, 2.18, 0], 0.052, 0xe3b343)
  slab(
    standard,
    [
      [-0.45, 2.17],
      [0.45, 2.17],
      [0.45, 1.37],
      [0, 1.18],
      [-0.45, 1.37],
    ],
    0.056,
    0xb01d1b,
  )
  ball(standard, [0, 2.8, 0], [0.182, 0.32, 0.165], 0xecae2c)
  ball(standard, [0, 3.13, 0.04], 0.146, 0xffdc69)
  rod(standard, [0, 3.13, 0.1], [0.24, 3.08, 0.21], 0.082, 0xda8622, 0)
  for (const d of [-1, 1])
    for (let i = 0; i < 6; i++) {
      ball(
        standard,
        [d * (0.21 + 0.088 * i), 2.84 + 0.064 * i, 0],
        [0.111, 0.36 - i * 0.025, 0.056],
        i % 2 ? 0xffdf58 : 0xdba127,
      ).rotation.z = -d * 0.87
    }
  const base = placeWreath(s.group)
  s.labels.push(
    label('卢比孔河', [2.45, 0.35, -0.23], true),
    label('金鹰军旗', [0, 3.67, 0], false, standard),
  )
  s.update = (t) => {
    standard.position.z = 1.33 * Math.sin(t * 0.56)
    base.rotation.y = t * 0.34
  }
  return s
}
function placeWreath(parent) {
  const g = group(parent, [1.64, 0, -1.49])
  g.add(makeMuseumPedestal(0.98, 0.53))
  for (let i = 0; i < 24; i++) {
    const a = 0.44 + i * 0.234
    ball(g, [0.68 * Math.sin(a), 0.61, 0.68 * Math.cos(a)], [0.114, 0.077, 0.24], 0xffc63c).rotation.y =
      a + (a < Math.PI ? 0.61 : -0.61)
  }
  return g
}

export async function buildExhibit(exhibitId, ctx) {
  return { parthenon, colosseum: arena, caesar_rome: caesar }[exhibitId](ctx)
}
