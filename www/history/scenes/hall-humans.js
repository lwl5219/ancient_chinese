import { t, localizeMigrationSite } from '../i18n.js'
import * as THREE from 'three'
import { MIGRATION_SITES } from '../data/entries-cosmos-life.js'
import {
  exhibit,
  group,
  ball,
  drum,
  rod,
  glow,
  label,
  globe,
  globePoint,
  arc,
  place,
  mesh,
  texture,
  finish,
  lit,
  makeMuseumPedestal,
} from './stage.js'

function migration(ctx) {
  const s = exhibit([0, 1.28, 8.21]),
    earth = globe(s.group, true)
  const sites = new Map()
  for (const { id, name, lat, lon } of MIGRATION_SITES.map(localizeMigrationSite)) {
    const pos = globePoint(lat, lon, 2.04)
    const pin = ball(earth, pos, 0.065, lit(0xff5c17))
    const tag = label(name, pos.clone().multiplyScalar(1.17).toArray(), id === 'arabia', earth)
    s.labels.push(tag)
    sites.set(id, { pin, tag, pos })
  }
  const paths = [
    ['irhoud', 'skhul'],
    ['skhul', 'arabia'],
    ['skhul', 'bacho'],
    ['arabia', 'tianyuan'],
    ['arabia', 'sahul'],
    ['tianyuan', 'beringia'],
    ['beringia', 'monte_verde'],
  ]
  for (const [a, b] of paths) arc(earth, sites.get(a).pos, sites.get(b).pos, 0xffaa18)
  const direction = new THREE.Vector3(),
    view = new THREE.Vector3(),
    eye = ctx.camera?.position || new THREE.Vector3(...s.cameraPos)
  s.update = (t) => {
    earth.rotation.y = -0.88 - t * 0.115
    earth.updateMatrixWorld()
    view.copy(eye).normalize()
    for (const { pin, tag, pos } of sites.values()) {
      pin.scale.setScalar(0.071 + 0.027 * Math.sin(t * 4 + pos.x))
      tag.hidden = direction.copy(pos).transformDirection(earth.matrixWorld).dot(view) < 0.18
    }
  }
  return s
}

function lineup() {
  const s = exhibit([1.8, 2.19, 6.66], [0, 1.12, 0])
  const people = [t("露西 · 1.1 米", "Lucy · 1.1 m"), t("能人", "Homo habilis"), t("直立人 · 北京人", "Homo erectus · Peking Man"), t("尼安德特人", "Neanderthal"), t("智人", "Homo sapiens")]
  let flame
  people.forEach((name, i) => {
    const x = (i - 2) * 1.22,
      base = 0.13 + i * 0.044,
      h = [1.1, 1.31, 1.58, 1.64, 1.76][i]
    place(s.group, makeMuseumPedestal(0.57, base), [x, 0, 0])
    const g = group(s.group, [x, base, 0])
    g.scale.setScalar(h)
    const skin = [0x915030, 0x9f5937, 0xb36842, 0xd59364, 0x894c31][i],
      bulk = i === 3 ? 1.26 : 1
    const lean = 0.12 - 0.026 * i
    ball(g, [0, 0.57, lean / 2], [0.137 * bulk, 0.219, 0.103], skin).rotation.x = lean * 2
    drum(g, [0, 0.436, 0], 0.117 * bulk, 0.16, 0.164, i < 2 ? 0x714027 : 0x965e38, 10)
    ball(g, [0, 0.868, lean], [0.09 + i * 0.004, 0.102 + i * 0.007, 0.09 + i * 0.008], 0x4a2d23)
    ball(g, [0, 0.834, lean + 0.064], [0.086, 0.091, 0.073], skin)
    ball(g, [0, 0.806, lean + 0.128], [0.054, 0.038, 0.046 - i * 0.006], skin)
    for (const d of [-1, 1]) {
      ball(g, [d * 0.038, 0.858, lean + 0.13], 0.011, 0x251c17)
      const knee = [d * 0.067, 0.23, 0.064 - i * 0.011]
      rod(g, [d * 0.064, 0.46, 0], knee, 0.066 * bulk, skin, 0.049)
      rod(g, knee, [d * 0.08, 0.045, 0], 0.046 * bulk, skin, 0.031)
      ball(g, [d * 0.08, 0.032, 0.036], [0.046, 0.034, 0.082], skin)
      const elbow = [d * 0.19, 0.53, lean]
      const hand = i === 2 && d === 1 ? [0.26, 0.65, 0.22] : [d * 0.19, 0.27 + i * 0.032, 0.084]
      rod(g, [d * 0.095, 0.713, lean], elbow, 0.052 * bulk, skin, 0.038)
      rod(g, elbow, hand, 0.039 * bulk, skin, 0.029)
      ball(g, hand, 0.038, skin)
    }
    if (i === 2) {
      rod(g, [0.26, 0.52, 0.22], [0.28, 0.882, 0.22], 0.022, 0x58311f)
      flame = drum(g, [0.28, 0.96, 0.22], 0, 0.061, 0.17, lit(0xff7819))
      glow(g, [0.28, 0.92, 0.22], 0.45, 0xffb32e)
    }
    s.labels.push(label(name, [x, base + h + 0.24, 0], i === 2))
  })
  s.update = (t) => {
    flame.scale.y = 1 + 0.18 * Math.sin(t * 13)
  }
  return s
}

function mural(c, w, h) {
  c.fillStyle = '#bb8050'
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < 50000; i++) {
    c.fillStyle = i % 2 ? '#622b131a' : '#ffe8ad27'
    c.fillRect(Math.random() * w, Math.random() * h, Math.random() * 11, Math.random() * 8)
  }
  c.lineCap = 'round'
  for (const [x, y, k] of [
    [760, 392, 1],
    [1360, 677, 0.71],
  ]) {
    c.save()
    c.translate(x, y)
    c.scale(k, k)
    c.fillStyle = '#8c351e'
    c.strokeStyle = '#402a20'
    c.lineWidth = 15
    const bison = new Path2D(
      'M-295 -33 Q-258 -140 -105 -136 Q45 -243 129 -142 L233 -99 Q316 -41 284 39 L173 70 122 130 84 95 -100 84 -217 65 Z',
    )
    c.fill(bison)
    c.stroke(bison)
    c.stroke(
      new Path2D(
        'M208 -85 Q295 -128 261 -179 M157 -111 Q182 -184 148 -195 M-270 -65 Q-355 -85 -361 65 M-193 51 L-156 133 -203 199 M-100 73 L-95 181 M91 91 L42 213 M139 79 L145 184 M223 -28 l7 2',
      ),
    )
    c.restore()
  }
  c.strokeStyle = c.fillStyle = '#862d1d'
  for (const [x, y] of [
    [310, 680],
    [1500, 265],
    [1740, 330],
    [486, 810],
  ]) {
    c.beginPath()
    c.ellipse(x, y, 40, 52, 0, 0, Math.PI * 2)
    c.fill()
    c.lineWidth = 17
    for (let j = -2; j <= 2; j++) {
      c.beginPath()
      c.moveTo(x + j * 15, y)
      c.lineTo(x + j * 31, y - 126 + Math.abs(j) * 24)
      c.stroke()
    }
  }
}
function cave() {
  const s = exhibit([0.47, 2.62, 8.34], [0, 1.42, 0])
  const geo = new THREE.PlaneGeometry(6.65, 3.78, 72, 40),
    p = geo.attributes.position
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getX(i) ** 2 * 0.088 + Math.random() * 0.058)
  geo.computeVertexNormals()
  mesh(s.group, geo, finish(0xffffff, { map: texture(mural, 2048, 1024) }), [0, 1.8, -1.42])
  drum(s.group, [0, -0.17, 0], 3.32, 3.1, 0.34, 0x9e7147, 48)
  const fire = group(s.group, [0, 0.05, 1.39])
  for (let i = 0; i < 7; i++) {
    rod(fire, [0.6 * Math.sin(i), 0, 0.6 * Math.cos(i)], [0, 0.27, 0], 0.085, 0x58341f)
    drum(
      fire,
      [0.15 * Math.sin(i), 0.45, 0.15 * Math.cos(i)],
      0,
      0.16,
      0.5 + 0.42 * Math.random(),
      lit(i % 2 ? 0xff6011 : 0xffc637),
      7,
    )
  }
  glow(fire, [0, 0.44, 0], 2.45, 0xff6a14)
  const light = place(fire, new THREE.PointLight(0xff7819, 11, 6), [0, 0.82, 0])
  s.update = (t) => {
    fire.scale.y = 1 + 0.15 * Math.sin(11 * t) + 0.09 * Math.cos(19 * t)
    light.intensity = 13 * fire.scale.y
  }
  return s
}
export async function buildExhibit(exhibitId, ctx = {}) {
  return { out_of_africa: migration, human_lineup: lineup, cave_fire: cave }[exhibitId](ctx)
}
