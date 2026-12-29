import { t } from '../i18n.js'
import * as THREE from 'three'
import {
  exhibit,
  group,
  box,
  ball,
  rod,
  drum,
  tube,
  label,
  glow,
  lit,
  loadGLB,
  instances,
  displayScan,
} from './stage.js'

async function guardian() {
  return displayScan(await loadGLB('./assets/models/winged_monster.glb'), 1.1)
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
    s.labels.push(label([t("长安", "Chang’an"), t("河西走廊", "Hexi Corridor"), t("敦煌", "Dunhuang"), t("撒马尔罕", "Samarkand"), t("罗马", "Rome")][i], [x, y + 0.46, z], i === 2))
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
  if (exhibitId === 'terracotta_archer') return displayScan(await loadGLB('./assets/models/terracotta.glb'), 1.4, 0.5)
  if (exhibitId === 'great_wall_scan') return displayScan(await loadGLB('./assets/models/great_wall.glb'), 4.2, 1.55)
  return { winged_beast: guardian, silk_road: silkRoad }[exhibitId](ctx)
}
