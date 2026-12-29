import * as THREE from 'three'
import { exhibit, group, ball, drum, box, rod, glow, label, lit, finish, instances } from './stage.js'

function pyramids() {
  const s = exhibit([3.88, 4.76, 9.35], [0, 0.72, 0])
  box(s.group, [0, -0.25, 0], [7.95, 0.49, 5.47], 0xe1b16b)
  box(s.group, [0, 0.01, 2.16], [7.94, 0.06, 0.86], 0x248eb1)
  const stone = finish(0xe2ac57, { transparent: true })
  const tomb = group(s.group, [-2.16, 0, -1.12])
  for (const [i, x, z, w, name] of [
    [0, -2.16, -1.12, 2.94, '胡夫'],
    [1, 0.63, -0.38, 2.52, '哈夫拉'],
    [2, 2.83, 0.29, 1.54, '孟卡拉'],
  ]) {
    const h = w * 0.72
    const pyramid = drum(s.group, [x, h / 2, z], 0, w / Math.SQRT2, h, i ? 0xd49f54 : stone, 4)
    pyramid.rotation.y = Math.PI / 4
    drum(s.group, [x, h * 0.944, z], 0, w * 0.081, h * 0.115, i === 1 ? 0xfff0c3 : 0xf7c878, 4).rotation.y =
      Math.PI / 4
    s.labels.push(label(name, [x, h + 0.39, z], i === 0))
  }
  box(tomb, [0.03, 0.71, 0], [0.47, 0.29, 0.48], lit(0xff901f))
  for (let i = 0; i < 4; i++)
    box(tomb, [0.03, 0.88 + i * 0.076, 0], [0.63 - 0.075 * i, 0.052, 0.51], 0xfadd8b)
  rod(tomb, [0.03, 0.64, 0], [0.03, 0.18, 1.28], 0.052, lit(0xffdc58))
  const aura = glow(tomb, [0.03, 0.68, 0.25], 1.95, 0xffae22)
  tomb.visible = false
  const sphinx = group(s.group, [0.06, 0, 1.19])
  sphinx.rotation.y = 1.12
  ball(sphinx, [0, 0.21, 0], [0.31, 0.24, 0.68], 0xc68e43)
  for (const d of [-1, 1]) {
    ball(sphinx, [d * 0.23, 0.11, 0.64], [0.104, 0.11, 0.51], 0xf3c473)
    ball(sphinx, [d * 0.19, 0.61, 0.42], [0.11, 0.29, 0.19], 0xc9934b)
    ball(sphinx, [d * 0.072, 0.71, 0.639], 0.025, 0x533c2b)
  }
  ball(sphinx, [0, 0.68, 0.49], [0.19, 0.24, 0.17], 0xe3ad5e)
  drum(sphinx, [0, 0.83, 0.44], 0.23, 0.28, 0.19, 0xf3c576, 8)
  s.labels.push(label('狮身人面像', [0.49, 1.23, 1.33]))
  let reveal = 0
  s.easterEggHint = '看看国王墓室'
  s.onEasterEgg = () => {
    reveal = 7
    return '胡夫金字塔里面，亮起一间小小的墓室！'
  }
  s.update = (t, dt) => {
    reveal = Math.max(0, reveal - dt)
    tomb.visible = reveal > 0
    stone.opacity = 1 - 0.85 * Math.min(1, reveal)
    stone.depthWrite = !reveal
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
  s.labels = [label('楔形文字泥板', [-2.61, 2.87, 1.06], true), label('乌尔塔庙', [0, 3.65, -0.74])]
  s.update = (t) => {
    tablet.rotation.y = t * 0.44
    tablet.position.y = 1.85 + 0.09 * Math.sin(t * 1.5)
  }
  return s
}
export async function buildExhibit(exhibitId, ctx) {
  return { pyramids, ziggurat }[exhibitId](ctx)
}
