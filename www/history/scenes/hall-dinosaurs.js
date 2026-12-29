import { t } from '../i18n.js'
import * as THREE from 'three'
import {
  SPACE,
  exhibit,
  group,
  place,
  ball,
  box,
  rod,
  tube,
  drum,
  ring,
  glass,
  lit,
  label,
  glow,
  globe,
  globePoint,
  loadGLB,
  makeMuseumPedestal,
} from './stage.js'

const lengths = { trex: 12.3, triceratops: 9, diplodocus: 25, stegosaurus: 7 }
const heads = {
  trex: ['skull', /^(skull|snout|jaw|tooth|eye|pupil)/],
  diplodocus: ['dip_head', /^(dip_head|eye)/],
  stegosaurus: ['steg_head', /^steg_head/],
  triceratops: ['head', /^(head|frill|beak|brow|eye|nose)/],
}
async function dinosaur(id, length) {
  const model = await loadGLB('./assets/models/' + id + '.glb')
  const size = new THREE.Box3().setFromObject(model, true).getSize(new THREE.Vector3())
  model.scale.setScalar(length / size.x)
  return model
}
async function portrait(id) {
  const s = exhibit([2.25, 2.63, 6.62], [0, 1.09, 0])
  const animal = await dinosaur(id, 5)
  s.group.add(makeMuseumPedestal(2.72, 0.31, 0xb98a5c))
  animal.position.y = 0.31
  s.group.add(animal)
  const [name, parts] = heads[id],
    head = animal.getObjectByName(name)
  // A scan is a rigid specimen without an articulated skull.
  const pivot = head ? group(head.parent, head.position) : animal
  if (head) {
    pivot.position.x -= 0.18
    for (const part of [...head.parent.children]) if (parts.test(part.name)) pivot.attach(part)
  }
  const jaw = animal.getObjectByName('jaw')
  const jawAngle = jaw?.rotation.z
  const meter = 5 / lengths[id],
    ruler = group(s.group, [-2.5, 0.31, 0.66])
  box(ruler, [0, 0, 0], [5, 0.035, 0.085], 0x774522).position.x = 2.5
  for (let i = 0; i <= lengths[id]; i++)
    box(ruler, [i * meter, 0.06, 0], [0.025, i % 5 ? 0.12 : 0.24, 0.05], 0x966525)
  s.labels = [
    label(t("身长约 ", "About ") + lengths[id] + t(" 米", " m long"), [0, 0.18, 1.97], true),
    label(t("1 米", "1 m"), [meter, 0.46, 0], false, ruler),
  ]
  let nod = 0
  s.easterEggHint = t("跟它打个招呼", "Say hello")
  s.onEasterEgg = () => {
    nod = 2.4
    return jaw ? t("嗷呜！霸王龙张开大嘴啦！", "Roar! T. rex opens wide!") : t("转个角度，仔细看看它的头骨！", "Turn around for a closer look at the skull!")
  }
  const scale = animal.scale.y
  s.update = (t, dt) => {
    nod = Math.max(0, nod - dt)
    const action = Math.sin(nod * 5.2) * Math.sin((Math.PI * nod) / 2.4)
    if (head) animal.scale.y = scale * (1 + 0.012 * Math.sin(t * 1.8))
    pivot.rotation.y = 0.088 * Math.sin(t * 0.77) + action * 0.24
    if (head) pivot.rotation.z = 0.034 * Math.sin(t * 1.4) + action * 0.32
    if (jaw) jaw.rotation.z = jawAngle - 0.45 * Math.abs(action)
  }
  return s
}

function china() {
  const s = exhibit([2, 3.52, 8.67], [0, 1.52, 0])
  s.group.add(makeMuseumPedestal(3.2, 0.23, 0xb36f46))
  // Ochre outcrops and fern fronds around the edge leave the silhouettes clear.
  for (let i = 0; i < 18; i++) {
    const a = 0.18 + i * 0.165,
      x = 2.73 * Math.cos(a),
      z = -2.73 * Math.sin(a)
    ball(
      s.group,
      [x, 0.23, z],
      [0.26, 0.16 + 0.2 * Math.sin(a * 4) ** 2, 0.25],
      i % 2 ? 0xbb6e41 : 0xc18f5e,
      8,
    )
    if (i % 3 === 0)
      for (let j = -2; j <= 2; j++) {
        ball(s.group, [x + j * 0.083, 0.57, z], [0.061, 0.34, 0.083], 0x6b9141, 10).rotation.z = -j * 0.36
      }
  }
  const animals = [
    [t("马门溪龙", "Mamenchisaurus"), -0.87, -0.86, 1.1, 0x698d73, 2.42],
    [t("禄丰龙", "Lufengosaurus"), 1.35, 0.57, 0.83, 0xb27542, 1.06],
    [t("中华龙鸟", "Sinosauropteryx"), -0.93, 1.5, 0.58, 0xd05a2c, 0.61],
  ]
  animals.forEach(([name, x, z, k, color, neck], i) => {
    const g = group(s.group, [x, 0.23, z])
    g.scale.setScalar(k)
    if (i === 1) g.rotation.y = Math.PI
    ball(g, [0, 0.79, 0], [0.71, 0.39, 0.36], color)
    const tip = [0.77 + neck * 0.43, 0.8 + neck, 0]
    tube(
      g,
      [[0.38, 0.87, 0], [0.7, 1.05, 0], [tip[0] - 0.14, tip[1] - 0.05, 0], tip],
      i === 2 ? 0.095 : 0.133,
      color,
    )
    ball(g, tip, [0.29, 0.17, 0.16], color)
    for (const d of [-1, 1]) {
      ball(g, [tip[0] + 0.09, tip[1] + 0.04, 0.145 * d], 0.037, 0x2b1e14)
      rod(g, [-0.25, 0.73, 0.21 * d], [-0.32, 0.09, 0.21 * d], 0.14, color, 0.1)
      ball(g, [-0.24, 0.08, 0.21 * d], [0.21, 0.085, 0.13], color)
      rod(g, [0.42, 0.8, 0.22 * d], [0.48, i ? 0.43 : 0.02, 0.22 * d], i ? 0.074 : 0.12, color)
    }
    for (let j = 0; j < 14; j++) {
      const point = (n) => [
        -0.48 - n * 0.108,
        0.82 + n * 0.015 + 0.1 * Math.sin(n * 0.32),
        0.15 * Math.sin(n * 0.24),
      ]
      rod(g, point(j), point(j + 1), 0.19 - j * 0.012, i === 2 && j % 2 ? 0xffebc3 : color, 0.178 - j * 0.012)
    }
    if (i === 2)
      for (let j = 0; j < 19; j++) {
        rod(g, [0.58 - j * 0.065, 1, 0], [0.42 - j * 0.065, 1.38 - 0.015 * j, 0], 0.069, 0xf7a549, 0.009)
      }
    s.labels.push(label(name, [0, i === 0 ? 3.31 : 1.43 + neck, 0], i === 2, g))
  })
  return s
}
function reptiles() {
  const s = exhibit([1, 2.12, 8], [0, 1.76, 0])
  drum(s.group, [0, 0.54, 0], 2.83, 2.83, 1.08, glass(0x208fc4, 0.36), 72)
  const swimmer = group(s.group, [0, 0.53, 0]),
    flyer = group(s.group, [0, 2.86, 0])
  ball(swimmer, [0, 0, 0], [1, 0.34, 0.42], 0x28888d)
  tube(
    swimmer,
    [
      [0.66, 0, 0],
      [1.22, 0.23, 0],
      [1.56, 0.92, 0],
      [2, 1, 0],
    ],
    0.125,
    0x439d99,
  )
  ball(swimmer, [2, 1, 0], [0.28, 0.16, 0.16], 0x367b81)
  rod(swimmer, [-0.76, 0, 0], [-1.73, 0.08, 0], 0.19, 0x367b81, 0.02)
  ball(flyer, [0, 0, 0], [0.24, 0.21, 0.68], 0xb45633)
  ball(flyer, [0, 0.21, 0.65], 0.2, 0xbd7142)
  rod(flyer, [0, 0.2, 0.71], [0, 0.1, 1.66], 0.135, 0xf3b74c, 0)
  rod(flyer, [0, 0.25, 0.62], [0, 0.62, -0.06], 0.14, 0xbb4523, 0)
  const wings = []
  for (const d of [-1, 1]) {
    ball(swimmer, [2.07, 1.08, d * 0.13], 0.038, 0x14110f)
    for (const x of [-0.48, 0.48])
      ball(swimmer, [x, 0, d * 0.65], [0.25, 0.079, 0.6], 0x5eb7aa).rotation.y = -d * 0.55
    const wing = group(flyer)
    const path = [
      [0, 0, 0.36],
      [1.1 * d, 0, 0.22],
      [2.75 * d, 0, -0.58],
      [1.1 * d, 0, -0.34],
      [0, 0, -0.54],
    ]
    const geo = new THREE.BufferGeometry().setFromPoints(path.map((p) => new THREE.Vector3(...p)))
    geo.setIndex([0, 1, 3, 1, 2, 3, 0, 3, 4])
    geo.computeVertexNormals()
    wing.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xeeab65, side: THREE.DoubleSide })))
    tube(wing, path.slice(0, 3), 0.048, 0x984b2c)
    wings.push(wing)
  }
  s.labels = [
    label(t("不是恐龙！无齿翼龙 · 空中爬行动物", "Pteranodon · Flying reptile, not a dinosaur"), [0, 0.77, 0], true, flyer),
    label(t("不是恐龙！蛇颈龙 · 海洋爬行动物", "Plesiosaur · Marine reptile, not a dinosaur"), [0, -0.28, 1.58], true, swimmer),
  ]
  s.update = (t) => {
    flyer.rotation.x = 0.39
    flyer.rotation.y = 0.51 + 0.25 * Math.sin(t * 0.7)
    wings.forEach((wing, i) => {
      wing.rotation.z = (i ? 1 : -1) * 0.24 * Math.sin(t * 2)
    })
    swimmer.rotation.y = 0.35 * Math.sin(t * 0.76)
  }
  return s
}

function person(parent, x, h, color) {
  const g = group(parent, [x, 0.03, 6.2])
  g.scale.setScalar(h)
  ball(g, [0, 0.888, 0], 0.112, 0xeaaf77)
  ball(g, [0, 0.942, -0.009], [0.113, 0.063, 0.109], 0x412f26)
  for (const d of [-1, 1]) ball(g, [d * 0.042, 0.891, 0.104], 0.011, 0x281910, 8)
  box(g, [0, 0.61, 0], [0.28, 0.34, 0.18], color)
  let arm
  for (const d of [-1, 1]) {
    rod(g, [d * 0.077, 0.46, 0], [d * 0.089, 0, 0], 0.056, 0x31455b)
    arm = group(g, [d * 0.145, 0.73, 0])
    rod(arm, [0, 0, 0], [d * 0.055, -0.31, 0], 0.042, 0xebac71)
  }
  return arm
}
async function compare(ctx) {
  const s = exhibit([1, 17, 31], [0, 2.31, 0])
  const ids = ['diplodocus', 'trex', 'triceratops']
  const models = await Promise.all(ids.map((id) => dinosaur(id, lengths[id])))
  box(s.group, [0, -0.24, 0], [27, 0.48, 15], 0xc59967)
  const tagPos = [
    [-5, 8.37, -5.7],
    [-10.1, 4.5, -1.75],
    [-8.1, 0.07, 4.18],
  ]
  models.forEach((model, i) => {
    const z = i * 3.95 - 5.7,
      x = -12.5 + lengths[ids[i]] / 2
    place(s.group, model, [x, 0, z])
    s.labels.push(label([t("梁龙 25 米", "Diplodocus · 25 m"), t("霸王龙 12.3 米", "T. rex · 12.3 m"), t("三角龙 9 米", "Triceratops · 9 m")][i], tagPos[i]))
  })
  const bus = group(s.group, [6.1, 0, 0.16])
  box(bus, [0, 1.92, 0], [12, 2.59, 2.46], 0xffbc0b)
  for (const d of [-1, 1]) {
    for (let j = 0; j < 10; j++) box(bus, [5.34 - j * 1.18, 2.34, 1.24 * d], [1, 0.99, 0.03], 0x27475a)
    box(bus, [0, 1.29, 1.24 * d], [12, 0.14, 0.05], 0x322819)
    for (const x of [-4.15, 4.15]) {
      rod(bus, [x, 0.63, d], [x, 0.63, d * 1.34], 0.63, 0x222225)
      rod(bus, [x, 0.63, d * 1.34], [x, 0.63, d * 1.36], 0.29, 0xeee2cf)
    }
  }
  person(s.group, 1.8, 1.75, 0x1d9286)
  const hand = person(s.group, 3, 1.15, 0xe7482d)
  const ruler = group(s.group, [3.55, 0, 6.2])
  box(ruler, [0, 0.575, 0], [0.12, 1.15, 0.08], 0xffbe13)
  for (let i = 0; i < 12; i++) box(ruler, [0, i * 0.1, 0.05], [0.09, 0.016, 0.02], 0x622817)
  s.labels.push(
    label(t("校车 12 米", "School bus · 12 m"), [6, 3.95, 0]),
    label(t("大人 1.75 米", "Adult · 1.75 m"), [1.21, 2.94, 6.2]),
    label(t("6 岁 Lucca · 1.15 米", "Lucca, age 6 · 1.15 m"), [3, -0.85, 7.21], true),
  )
  const [adultTag, childTag] = s.labels.slice(-2)
  let wave = 0
  s.easterEggHint = t("让小朋友来当尺子", "Measure with Lucca")
  s.onEasterEgg = () => {
    ctx.focus?.([3, 2.35, 11], [2.68, 1, 6.2])
    wave = 5
    return t("嗨！我有 1.15 米高，你呢？", "Hi! I’m 1.15 meters tall. How tall are you?")
  }
  s.update = (t, dt) => {
    wave = Math.max(0, wave - dt)
    const close = ctx.controls?.getDistance() < 12
    childTag.pos[1] = close ? 1.86 : -0.85
    childTag.pos[2] = close ? 6.2 : 7.21
    adultTag.pos[1] = close ? 2.18 : 2.94
    hand.rotation.z = wave ? 2.4 + 0.4 * Math.sin(t * 9) : 0
    ruler.rotation.z = wave ? 0.19 * Math.sin(t * 7) : 0
  }
  return s
}

function impact() {
  const s = exhibit([0, 0.5, 8.6], [0, 0, 0], SPACE),
    earth = globe(s.group)
  earth.rotation.y = 1.22
  const hit = globePoint(21, -89, 2.02)
  const meteor = group(earth)
  ball(meteor, [0, 0, 0], 0.16, lit(0xffeb85))
  glow(meteor, [0, 0, 0], 1.2, 0xff5621)
  const approach = new THREE.Vector3(0.15, 1, 1)
  rod(meteor, [0, 0, 0], approach, 0.13, lit(0xff842c), 0)
  const shock = ring(earth, hit, 0.58, 0.027, lit(0xffcd54))
  shock.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), hit.clone().normalize())
  const birds = Array.from({ length: 7 }, (_, i) => {
    const g = group(s.group)
    for (const d of [-1, 1])
      tube(
        g,
        [
          [0, 0, 0],
          [d * 0.15, 0.13, 0],
          [d * 0.32, 0.07, 0],
        ],
        0.028,
        lit([0xffbf42, 0xff7773, 0x6fffe6][i % 3]),
      )
    return g
  })
  s.labels = [label(t("尤卡坦半岛", "Yucatán Peninsula"), hit.toArray(), false, earth), label(t("鸟类也是恐龙！", "Birds are dinosaurs too!"), [0, 2.59, 0], true)]
  s.update = (t) => {
    const u = (t % 9) - 2
    meteor.visible = u < 0
    meteor.position.copy(hit).addScaledVector(approach, -u)
    shock.visible = u > 0 && u < 2
    shock.scale.setScalar(Math.max(0.01, u * 2))
    s.labels[1].hidden = u < 1
    birds.forEach((b, i) => {
      b.visible = u > 1
      b.position.set(
        (i - 3) * 0.7,
        Math.min(1.76, (u - 1) * 0.64) + 0.24 * Math.sin(i + t * 2),
        2.3 - 0.22 * Math.abs(i - 3),
      )
      b.scale.y = Math.sin(i + t * 6)
    })
  }
  return s
}
const builds = {
  dino_china: china,
  dino_not_dinos: reptiles,
  dino_size_compare: compare,
  dino_impact: impact,
}
export async function buildExhibit(exhibitId, ctx = {}) {
  return heads[exhibitId] ? portrait(exhibitId) : builds[exhibitId](ctx)
}
