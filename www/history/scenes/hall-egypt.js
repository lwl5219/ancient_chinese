import { t } from '../i18n.js'
import * as THREE from 'three'
import { exhibit, group, drum, box, rod, label, instances, displayScan, loadGLB } from './stage.js'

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
  if (exhibitId === 'giza_pyramid') return displayScan(await loadGLB('./assets/models/giza_pyramid.glb'), 4.6, 0.62)
  if (exhibitId === 'king_list') return displayScan(await loadGLB('./assets/models/king_list.glb'), 1.1, 0.48)
  if (exhibitId === 'shabti') return displayScan(await loadGLB('./assets/models/shabti.glb'), 1.0, 0.2)
  return { ziggurat }[exhibitId](ctx)
}
