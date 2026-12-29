import { t } from '../i18n.js'
import {
  SPACE,
  exhibit,
  group,
  ball,
  rod,
  box,
  loadGLB,
  label,
  glow,
  lit,
  arc,
  globe,
  globePoint,
  displayScan,
  makeMuseumPedestal,
  place,
} from './stage.js'

async function motor() {
  return displayScan(await loadGLB('./assets/models/davenport_motor.glb'))
}

async function flyer() {
  return displayScan(await loadGLB('./assets/models/spirit_of_st_louis.glb'), 3.6, 0.56)
}

async function apollo() {
  const [rocket, capsule] = await Promise.all([
    loadGLB('./assets/models/saturn_v.glb'),
    loadGLB('./assets/models/apollo11_cm.glb'),
  ])
  const s = exhibit([1.2, 3.7, 10.6], [0, 2.8, 0])
  s.group.add(makeMuseumPedestal(2.87, 0.28))
  rocket.scale.setScalar(5.4)
  capsule.scale.setScalar(2.65)
  place(s.group, rocket, [-1.32, 0.28, 0])
  place(s.group, capsule, [1.08, 0.28, 0])
  s.labels = [
    label(t('土星五号', 'Saturn V'), [-1.32, 5.95, 0]),
    label(t('哥伦比亚号 · 放大展示', 'Columbia · enlarged'), [1.08, 2.1, 0], true),
  ]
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
  if (exhibitId === 'steam_engine') return displayScan(await loadGLB('./assets/models/steam_engine.glb'), 2.2, 0.52)
  return { davenport_motor: motor, wright_flyer: flyer, apollo_space: apollo, internet_earth: internet }[
    exhibitId
  ](ctx)
}
