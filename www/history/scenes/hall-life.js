import { t } from '../i18n.js'
import * as THREE from 'three'
import {
  OCEAN,
  IVORY,
  exhibit,
  group,
  ball,
  drum,
  rod,
  tube,
  place,
  glass,
  glow,
  label,
  finish,
  lit,
} from './stage.js'

const seabed = () => {
  const s = exhibit([1.2, 4.1, 8.62], [0, 1.23, 0], OCEAN)
  drum(s.group, [0, -0.19, 0], 3, 2.87, 0.38, 0x93846d, 64)
  for (let i = 0; i < 54; i++) {
    const a = i * 2.4,
      r = 1.3 + 1.52 * Math.random()
    ball(
      s.group,
      [r * Math.sin(a), 0.02, r * Math.cos(a)],
      [0.18, 0.09, 0.15],
      i % 2 ? 0xb79b75 : 0x696d63,
      8,
    )
  }
  return s
}

function vents() {
  const s = seabed(),
    smoke = []
  for (const [x, z, h] of [
    [-0.95, 0, 1.9],
    [-0.32, -0.65, 1.32],
    [-1.65, 0.54, 0.84],
  ]) {
    for (let j = 0; j < 8; j++) {
      drum(
        s.group,
        [x, (h * (j + 0.5)) / 8, z],
        0.36 - j * 0.029,
        0.44 - j * 0.034,
        h / 8,
        j % 2 ? 0x576465 : 0x43454b,
        9,
      )
    }
    glow(s.group, [x, h, z], 0.9, 0xff9f46)
    for (let i = 0; i < 16; i++)
      smoke.push({ x, z, h, p: ball(s.group, [x, h, z], 0.15, glass(0x121a26, 0.65), 10) })
  }
  const rna = group(s.group, [1.18, 1.76, 0])
  rna.rotation.z = -0.28
  const path = Array.from({ length: 65 }, (_, i) => [
    0.33 * Math.sin(i * 0.22),
    i * 0.038 - 1.22,
    0.33 * Math.cos(i * 0.22),
  ])
  tube(rna, path, 0.048, lit(0x59ffda))
  path.forEach(([x, y, z], i) => {
    if (i % 2) return
    rod(rna, [x, y, z], [-x * 0.4, y + 0.04, -z * 0.4], 0.034, [0xff857d, 0xffd96e, 0x82afff][i % 3])
  })
  place(s.group, new THREE.PointLight(0xff8f3a, 5, 4), [-0.65, 1.9, 0.45])
  s.labels = [label(t("热液喷口", "Hydrothermal vent"), [-1.2, 1.12, 0.63]), label(t("RNA · 示意", "RNA model"), [1.4, 3.35, 0], true)]
  s.update = (t) => {
    rna.rotation.y = t * 0.7
    rna.position.y = 1.73 + 0.13 * Math.sin(t)
    smoke.forEach(({ x, z, h, p }, i) => {
      const u = (t * 0.43 + i / 16) % 1
      p.position.set(x + u * 0.32 * Math.sin(i), h + u * 1.96, z + 0.22 * u * Math.cos(i))
      p.scale.setScalar(0.13 + 0.31 * u)
      p.material.opacity = 0.74 * (1 - u)
    })
  }
  return s
}

function oxygen() {
  const s = seabed(),
    bubbles = []
  place(s.group, new THREE.DirectionalLight(0xafffff, 2), [-1, 6, 2])
  for (let j = 0; j < 8; j++) {
    const x = 1.86 * Math.sin(j * 2.4),
      z = 1.33 * Math.cos(j * 2.4),
      h = 0.57 + (j % 3) * 0.27
    for (let k = 0; k < 7; k++) {
      const r = 0.67 * Math.sqrt(1 - (k / 7) ** 2)
      ball(s.group, [x, (h * k) / 7, z], [r, 0.14, r], [0x548673, 0xc4bd7d, 0x88ae6c][k % 3])
    }
    for (let k = 0; k < 10; k++) {
      const bubble = ball(
        s.group,
        [x, h, z],
        0.035 + 0.03 * Math.random(),
        finish(0xa4f1ff, { roughness: 0.1, emissive: 0x376685, transparent: true, opacity: 0.78 }),
        12,
      )
      bubbles.push({ bubble, x, h, z })
    }
  }
  s.labels = [label(t("蓝细菌 · 叠层石", "Cyanobacteria in stromatolites"), [-1.5, 0.65, 1.52]), label(t("氧气泡", "Oxygen bubbles"), [1.4, 2.82, 0], true)]
  s.update = (t) =>
    bubbles.forEach(({ bubble, x, h, z }, i) => {
      const u = (t * 0.38 + i * 0.131) % 1
      bubble.position.set(x + 0.11 * Math.sin(i + t * 3), h + u * 2.74, z + 0.12 * Math.cos(i))
      bubble.material.opacity = Math.min(0.84, (1 - u) * 4)
    })
  return s
}

function trilobite(parent, shell = false) {
  const g = group(parent)
  for (let i = 0; i < 12; i++) {
    const w = 0.52 * Math.sqrt(1 - (i / 12) ** 2)
    const color = shell ? 0xffdfac : i % 2 ? 0x7999aa : 0x48637d
    ball(g, [0.51 - i * 0.115, 0.14, 0], [0.11, 0.13, w], color)
    ball(g, [0.51 - i * 0.115, 0.22, 0], [0.125, 0.1, w * 0.36], color)
    for (const d of [-1, 1])
      rod(g, [0.51 - i * 0.115, 0.1, d * w * 0.74], [0.39 - i * 0.115, 0.01, d * (w + 0.09)], 0.024, color)
  }
  ball(g, [0.67, 0.17, 0], [0.39, 0.2, 0.53], shell ? 0xffdfac : 0x708b99)
  if (!shell)
    for (const d of [-1, 1]) {
      ball(g, [0.78, 0.315, 0.24 * d], 0.092, 0x121d31)
      tube(
        g,
        [
          [0.91, 0.19, 0.22 * d],
          [1.2, 0.22, 0.26 * d],
          [1.45, 0.13, 0.41 * d],
        ],
        0.017,
        0xffbc77,
      )
    }
  return g
}

function cambrian() {
  const s = seabed(),
    bug = trilobite(s.group),
    shell = trilobite(s.group, true)
  bug.position.set(-0.88, 0, 1.04)
  shell.position.set(0.95, 0.01, 0.42)
  shell.rotation.y = -0.65
  shell.visible = false
  const shrimp = group(s.group),
    fins = []
  for (let i = 0; i < 12; i++) {
    const x = 0.91 - i * 0.21,
      w = 0.42 - i * 0.026
    ball(shrimp, [x, 0, 0], [0.33, w * 0.78, w], i % 2 ? 0xd96538 : 0xf59a51)
    for (const d of [-1, 1]) {
      const joint = group(shrimp, [x, 0, d * w * 0.62])
      ball(joint, [-0.12, 0, d * w], [0.21, 0.052, w * 1.32], 0xffad61).rotation.y = -d * 0.41
      fins.push({ joint, i, d })
    }
  }
  for (const d of [-1, 1]) {
    rod(shrimp, [1, 0.13, d * 0.2], [1.24, 0.4, d * 0.57], 0.058, 0xbc632f)
    ball(shrimp, [1.24, 0.4, d * 0.57], 0.14, 0x132230)
    tube(
      shrimp,
      [
        [1.04, 0, d * 0.2],
        [1.5, -0.23, d * 0.24],
        [1.46, -0.56, d * 0.21],
        [1.24, -0.7, d * 0.21],
      ],
      0.093,
      0xfd803d,
    )
    for (let i = 0; i < 5; i++)
      rod(
        shrimp,
        [1.47, -0.18 - i * 0.1, d * 0.22],
        [1.23, -0.26 - i * 0.1, d * 0.22],
        0.039,
        0xffce84,
        0.004,
      )
    ball(shrimp, [-1.53, 0, d * 0.18], [0.43, 0.065, 0.14], 0xf57742).rotation.y = d * 0.63
  }
  s.labels = [label(t("奇虾", "Anomalocaris"), [0, 0.84, 0], true, shrimp), label(t("三叶虫", "Trilobite"), [-1.04, 0.7, 1.14])]
  s.easterEggHint = t("寻找蜕下的旧壳", "Find the cast-off shell")
  s.onEasterEgg = () => {
    shell.visible = true
    return t("找到一件旧盔甲！三叶虫又长大了。", "An empty suit of armor! The trilobite grew bigger.")
  }
  s.update = (t) => {
    shrimp.position.set(0.55 * Math.sin(t * 0.59), 1.99 + 0.21 * Math.sin(t), -0.28)
    shrimp.rotation.y = 0.38 * Math.cos(t * 0.59)
    fins.forEach(({ joint, i, d }) => {
      joint.rotation.x = d * 0.56 * Math.sin(t * 5 - i * 0.63)
    })
    bug.position.x = -0.9 + 0.19 * Math.sin(t * 0.73)
    if (shell.visible) shell.position.y = 0.06 + 0.06 * Math.sin(t * 4)
  }
  return s
}

function shore() {
  const s = seabed()
  s.bg = IVORY
  ball(s.group, [1.22, -0.24, 0], [1.83, 1, 1.97], 0x649343, 40)
  drum(s.group, [0, 0.12, 0], 3, 3, 0.22, glass(0x48bcd9, 0.66), 64)
  for (let j = 0; j < 8; j++) {
    const fern = group(s.group, [0.71 + j * 0.28, 0.45, -0.85 + 0.48 * Math.sin(j)])
    fern.rotation.z = 0.55 * Math.sin(j * 4)
    rod(fern, [0, 0, 0], [0, 1.66, 0], 0.036, 0x517f32, 0.012)
    for (let i = 0; i < 8; i++)
      for (const d of [-1, 1]) {
        const w = 0.34 - i * 0.03
        ball(
          fern,
          [d * w * 0.71, 0.43 + i * 0.16, 0],
          [w, 0.045, 0.107],
          i % 2 ? 0x91bb3c : 0x39824b,
        ).rotation.z = d * 0.48
      }
  }
  for (let i = 0; i < 42; i++) {
    const x = 0.44 + (i % 7) * 0.32,
      z = -1.32 + Math.floor(i / 7) * 0.46
    const h = 1 - ((x - 1.22) / 1.83) ** 2 - (z / 1.97) ** 2
    if (h > 0.33)
      ball(s.group, [x, Math.sqrt(h) - 0.27, z], [0.135, 0.061, 0.093], i % 2 ? 0x89ac43 : 0x517a32, 8)
  }
  const fish = group(s.group),
    fins = []
  ball(fish, [0, 0, 0], [1, 0.34, 0.44], 0x9a8e53)
  ball(fish, [0.81, 0.03, 0], [0.63, 0.215, 0.5], 0xb4a46a)
  rod(fish, [-0.53, 0, 0], [-2, 0.05, 0], 0.31, 0x897d41, 0.045)
  ball(fish, [-1.72, 0.08, 0], [0.47, 0.23, 0.052], 0xb78946)
  for (const d of [-1, 1]) {
    ball(fish, [0.92, 0.205, 0.23 * d], 0.082, 0x181a0e)
    const fin = group(fish, [0.46, 0, 0.32 * d])
    rod(fin, [0, 0, 0], [0.04, -0.32, 0.36 * d], 0.135, 0x726936)
    ball(fin, [-0.11, -0.33, 0.46 * d], [0.34, 0.06, 0.21], 0xb9934a)
    fins.push(fin)
  }
  s.labels = [label(t("肉鳍鱼", "Lobe-finned fish"), [0.9, 0.62, 0], true, fish), label(t("早期陆生植物", "Early land plants"), [1.7, 2.48, -1])]
  s.update = (t) => {
    const a = (1 - Math.cos(t * 0.57)) / 2
    fish.position.set(-1.29 + 2.38 * a, 0.52 + 0.51 * a + 0.05 * Math.sin(t * 5), 0.7)
    fish.rotation.z = 0.24 - 0.13 * a
    fins.forEach((f, i) => {
      f.rotation.y = 0.65 * Math.sin(t * 5 + i * Math.PI)
    })
  }
  return s
}

function extinctions() {
  const s = exhibit([1, 3.8, 8], [0, 1.6, 0], OCEAN)
  const names = [t("奥陶纪末", "End Ordovician"), t("晚泥盆世", "Late Devonian"), t("二叠纪末 · 2.52 亿年前", "End Permian · 252 million years ago"), t("三叠纪末", "End Triassic"), t("白垩纪末", "End Cretaceous")]
  const light = glow(s.group, [0, 3, 0], 2.6, 0xff571a)
  ;[1.88, 1.48, 2.85, 1.76, 1.57].forEach((h, i) => {
    const x = (i - 2) * 1.22
    for (let k = 0; k < 9; k++)
      drum(
        s.group,
        [x, ((k + 0.5) * h) / 9, 0],
        0.49,
        0.51,
        h / 9 - 0.009,
        k === 8 ? lit(i === 2 ? 0xff6b17 : 0x80eeff) : [0x467889, 0xa18869, 0x82a8a2][k % 3],
        8,
      )
    glow(s.group, [x, h, 0], 1.25, 0x64efff)
    s.labels.push(label(names[i], [x, h + 0.47, 0], i === 2))
  })
  drum(s.group, [0, 3, 0], 0.17, 0.51, 0.33, 0x7a3823, 9)
  for (let i = 0; i < 7; i++)
    rod(s.group, [0, 3.17, 0], [0.52 * Math.sin(i), 2.82, 0.52 * Math.cos(i)], 0.033, lit(0xff9222))
  s.labels.push(label(t("西伯利亚大规模火山活动", "Vast eruptions in Siberia"), [0, 1.5, 0.7]))
  s.update = (t) => {
    light.material.opacity = 0.78 + 0.22 * Math.sin(t * 5)
  }
  return s
}
const builds = {
  hydrothermal_life: vents,
  great_oxidation: oxygen,
  cambrian,
  land_colonization: shore,
  mass_extinctions: extinctions,
}
export async function buildExhibit(exhibitId, ctx) {
  return builds[exhibitId](ctx)
}
