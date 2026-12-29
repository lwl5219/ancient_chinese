import { t } from '../i18n.js'
import * as THREE from 'three'
import { exhibit, group, drum, box, rod, glow, label, lit, loadGLB, instances } from './stage.js'

async function pyramids() {
  const s = exhibit([3.63, 4.5, 8.65], [0, 0.49, 0])
  const plateau = await loadGLB('./assets/models/giza_pyramids.glb')
  plateau.scale.setScalar(8)
  s.group.add(plateau)
  s.labels = [
    label(t("胡夫", "Khufu"), [-1.19, 1.76, 0.33], true),
    label(t("哈夫拉", "Khafre"), [0.89, 2.09, -0.31]),
    label(t("孟卡拉", "Menkaure"), [2.24, 1, -1.57]),
    label(t("狮身人面像", "Great Sphinx"), [1, 0.84, 1.48]),
  ]
  /* The stepped courses share materials across pyramids. Split at the gap west of Khafre. */
  const stones = []
  const site = plateau.getObjectByName('Root')
  for (const part of [...site.children]) {
    if (part.material.name !== 'GizaLimestone') continue
    const { index, attributes } = part.geometry
    const khufu = [],
      others = []
    for (let i = 0; i < index.count; i += 3) {
      const target = attributes.position.getX(index.getX(i)) < -0.1 ? khufu : others
      target.push(index.getX(i), index.getX(i + 1), index.getX(i + 2))
    }
    const stone = part.material.clone()
    stone.transparent = true
    site.add(new THREE.Mesh(part.geometry.clone().setIndex(khufu), stone))
    part.geometry.setIndex(others)
    stones.push(stone)
  }
  const tomb = group(s.group, [-1.19, 0.18, 0.33])
  tomb.scale.setScalar(0.82)
  box(tomb, [0.03, 0.71, 0], [0.47, 0.29, 0.48], lit(0xff901f))
  for (let i = 0; i < 4; i++)
    box(tomb, [0.03, 0.88 + i * 0.076, 0], [0.63 - 0.075 * i, 0.052, 0.51], 0xfadd8b)
  rod(tomb, [0.03, 0.64, 0], [0.03, 0.18, 1.28], 0.052, lit(0xffdc58))
  const aura = glow(tomb, [0.03, 0.68, 0.25], 1.95, 0xffae22)
  tomb.visible = false
  let reveal = 0
  s.easterEggHint = t("看看国王墓室", "Peek inside the King’s Chamber")
  s.onEasterEgg = () => {
    reveal = 7
    return t("胡夫金字塔里面，亮起一间小小的墓室！", "A tiny chamber lights up inside Khufu’s pyramid!")
  }
  s.update = (t, dt) => {
    reveal = Math.max(0, reveal - dt)
    tomb.visible = reveal > 0
    for (const stone of stones) {
      stone.opacity = 1 - 0.92 * Math.min(1, reveal)
      stone.depthWrite = !reveal
    }
    aura.material.opacity = 0.54 + 0.23 * Math.sin(t * 4)
  }
  return s
}

function ziggurat() {
  const s = exhibit([4, 4.52, 9.34], [0, 1, 0])
  box(s.group, [0, -0.21, 0], [7.45, 0.4, 5.73], 0xdeb076)
  for (let j = 0; j < 3; j++) {
    const w = 5.71 - 1.42 * j,
      depth = 3.43 - 0.84 * j,
      y = 0.41 + j * 0.8
    box(s.group, [0, y, -0.74], [w, 0.82, depth], 0xb36b3d)
    box(s.group, [0, y + 0.39, -0.74], [w + 0.12, 0.089, depth + 0.12], 0xf3c582)
    for (let i = 0; i < 6; i++)
      box(s.group, [0, y - 0.36 + i * 0.126, -0.74], [w + 0.02, 0.018, depth + 0.02], 0x975736)
    instances(s.group, new THREE.BoxGeometry(0.14, 0.79, 0.12), 0xc7844e, 13, (o, i) => {
      o.position.set(w * (i / 13 - 0.46), y, -0.74 + depth / 2)
    })
  }
  box(s.group, [0, 2.79, -0.74], [1.69, 0.76, 1.16], 0x2d7595)
  box(s.group, [0, 2.74, -0.14], [0.49, 0.66, 0.08], 0x573421)
  box(s.group, [0, 3.21, -0.74], [1.86, 0.13, 1.35], 0xffc362)
  for (const d of [-1, 0, 1]) {
    const stairs = group(s.group, [0, 0, 1.23])
    stairs.rotation.y = d * 1.41
    const run = d ? 2.76 : 1.58
    for (let i = 0; i < 18; i++) {
      const f = (i + 1) / 18
      box(stairs, [0, f * 0.44, run * (1 - f)], [0.74, 0.88 * f, run / 18 + 0.02], 0xd59154)
    }
    for (const side of [-1, 1]) rod(stairs, [side * 0.39, 0.18, run], [side * 0.39, 1.01, 0], 0.077, 0xffce89)
  }
  for (let i = 0; i < 17; i++)
    box(s.group, [0, 0.92 + 0.045 * i, 1.23 - i * 0.083], [0.84, 0.16 + 0.09 * i, 0.09], 0xdf9e62)
  const tablet = group(s.group, [-2.61, 1.84, 1.06])
  box(tablet, [0, 0, 0], [1.07, 1.47, 0.19], 0xecad68)
  for (const d of [-1, 1])
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 6; j++) {
        const mark = drum(
          tablet,
          [-0.41 + j * 0.164, 0.56 - i * 0.163, d * 0.1],
          0.042,
          0.002,
          0.139,
          0x723e20,
          3,
        )
        mark.rotation.z = (((i * j + i) % 3) * Math.PI) / 4
      }
  s.labels = [label(t("楔形文字泥板", "Cuneiform tablet"), [-2.61, 2.87, 1.06], true), label(t("乌尔塔庙", "Ziggurat of Ur"), [0, 3.65, -0.74])]
  s.update = (t) => {
    tablet.rotation.y = t * 0.44
    tablet.position.y = 1.85 + 0.09 * Math.sin(t * 1.5)
  }
  return s
}
export async function buildExhibit(exhibitId, ctx) {
  return { pyramids, ziggurat }[exhibitId](ctx)
}
