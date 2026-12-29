import { t } from '../i18n.js'
import {
  exhibit,
  loadGLB,
  group,
  box,
  drum,
  ball,
  rod,
  slab,
  tube,
  label,
  lit,
  makeMuseumPedestal,
} from './stage.js'

async function parthenon() {
  const s = exhibit([5.8, 4.42, 8.74], [0, 0.93, 0])
  const temple = await loadGLB('./assets/models/parthenon.glb')
  temple.scale.setScalar(7)
  s.group.add(temple)
  drum(s.group, [0, -0.255, 0], 4.1, 3.86, 0.51, 0xc3a57a, 16)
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
  s.labels = [label(t("多立克柱", "Doric column"), [0.19, 1.24, 3.26], true), label(t("三角山花", "Pediment"), [0, 2.84, 3.3])]
  return s
}

async function arena() {
  const s = exhibit([4.13, 6.46, 7.37], [0, 0.73, 0])
  const arena = await loadGLB('./assets/models/colosseum.glb')
  arena.scale.setScalar(7.2)
  s.group.add(arena)
  s.labels = [label(t("沙地竞技场", "Sandy arena"), [0, 0.25, 0], true), label(t("三层拱廊", "Three rows of arches"), [2.96, 2.76, 0.25])]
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
    s.labels.push(label([t("罗马", "Rome"), t("高卢", "Gaul"), t("埃及", "Egypt")][i], [p[0], 0.55, p[2]]))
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
    label(t("卢比孔河", "Rubicon River"), [2.45, 0.35, -0.23], true),
    label(t("金鹰军旗", "Golden eagle standard"), [0, 3.67, 0], false, standard),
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
