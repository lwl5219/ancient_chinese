import { t } from '../i18n.js'
import * as THREE from 'three'
import {
  SPACE,
  TAU,
  exhibit,
  group,
  mesh,
  ball,
  box,
  rod,
  drum,
  ring,
  label,
  texture,
  glow,
  glass,
  lit,
  finish,
  displayScan,
  loadGLB,
} from './stage.js'

function telescope() {
  const s = exhibit([1.42, 3.84, 8.8], [0, 1.96, 0], SPACE)
  const scope = group(s.group, [-1.36, 1.76, 0.5])
  const brass = finish(0xe0a743, { metalness: 0.46, roughness: 0.29 })
  for (let i = 0; i < 3; i++) {
    const a = (i * TAU) / 3
    rod(scope, [Math.sin(a), -1.76, Math.cos(a)], [0, 0, 0], 0.052, 0x974e22, 0.089)
  }
  drum(scope, [0, 0, 0], 0.22, 0.22, 0.29, brass)
  const barrel = group(scope, [0, 0.21, 0])
  barrel.rotation.z = 0.31
  barrel.rotation.y = 0.43
  rod(barrel, [-1.54, 0, 0], [1.48, 0, 0], 0.108, 0x965026, 0.204)
  for (const x of [-1.55, -1.07, -0.91, 0.34, 1.19, 1.42]) {
    const r = 0.193 + x * 0.033
    rod(barrel, [x - 0.075, 0, 0], [x + 0.075, 0, 0], r, brass)
  }
  rod(barrel, [1.49, 0, 0], [1.51, 0, 0], 0.205, 0x3f9bc2)
  const map = texture(
    (c, w, h) => {
      for (let y = 0; y < h; y += 6) {
        const a = (y / h) * 17
        c.fillStyle = ['#e7b67e', '#f7dfb8', '#bb7048', '#fff3d5', '#db9157'][Math.floor(a) % 5]
        c.fillRect(0, y, w, 7)
      }
      c.fillStyle = '#a64926'
      c.beginPath()
      c.ellipse(712, 320, 58, 24, 0, 0, TAU)
      c.fill()
    },
    1024,
    512,
  )
  const jupiter = group(s.group, [1.62, 3.03, -0.86])
  ball(jupiter, [0, 0, 0], 0.83, finish(0xffffff, { map }), 64)
  glow(jupiter, [0, 0, 0], 3.43, 0xffbd75)
  const moons = Array.from({ length: 4 }, (_, i) => {
    const r = 1.08 + i * 0.31
    ring(jupiter, [0, 0, 0], r, 0.008, lit(0x8c826d))
    return ball(jupiter, [0, 0, 0], 0.077 + i * 0.009, lit([0xffd474, 0xfffbda, 0xd7bb9a, 0xb7afa6][i]))
  })
  s.labels = [
    label(t("物镜", "Objective lens"), [1.51, 0.49, 0], false, barrel),
    label(t("目镜", "Eyepiece"), [-1.49, -0.44, 0], false, barrel),
    label(t("木星和四颗卫星", "Jupiter and four moons"), [1.66, 4.24, -0.86], true),
  ]
  s.update = (t) =>
    moons.forEach((moon, i) => {
      const a = (t * 0.88) / (1 + i * 0.47) + i * 1.64,
        r = 1.08 + i * 0.31
      moon.position.set(r * Math.cos(a), 0, r * Math.sin(a))
    })
  return s
}

function prism() {
  const s = exhibit([0.62, 3.01, 8.61], [0, 1.58, 0])
  box(s.group, [0, 1.55, -1.39], [8.83, 4.19, 0.16], 0x243349)
  const prism = group(s.group, [-0.66, 1.46, 0])
  const geo = new THREE.CylinderGeometry(1.08, 1.08, 1.52, 3)
  geo.rotateX(-Math.PI / 2)
  mesh(prism, geo, glass(0x96d7f9, 0.34))
  prism.add(
    new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0x449bbc })),
  )
  rod(s.group, [-3.52, 1.62, 0], [-1.2, 1.62, 0], 0.062, lit(0xffffff))
  rod(s.group, [-1.2, 1.62, 0], [-0.08, 1.54, 0], 0.052, lit(0xffffff))
  const colors = [0xff2631, 0xff8420, 0xffe243, 0x39de66, 0x1ccaff, 0x455aff, 0xb44aff]
  colors.forEach((color, i) => {
    const y = 1.43 - i * 0.201
    rod(s.group, [-0.09, 1.54 - i * 0.009, 0], [3.46, y, 0], 0.018, lit(color), 0.092)
    glow(s.group, [3.39, y, 0], 0.6, color)
  })
  const orbit = group(s.group, [1.56, 2.72, -0.09])
  ring(orbit, [0, 0, 0], 1.13, 0.016, 0xc7ac78)
  const apple = group(orbit),
    moon = ball(orbit, [0, 0, 0], 0.18, 0xd8d6ce)
  for (const d of [-1, 1]) ball(apple, [0.102 * d, 0, 0], [0.236, 0.28, 0.28], 0xffb716)
  rod(apple, [0, 0.2, 0], [0.05, 0.39, 0], 0.032, 0x70372a)
  ball(apple, [0.16, 0.34, 0], [0.14, 0.045, 0.07], 0x75b336)
  s.labels = [label(t("白光", "White light"), [-2.48, 2.14, 0]), label(t("七色光谱", "Visible spectrum"), [2.21, 0.04, 0], true)]
  s.update = (t) => {
    apple.position.set(-1.13 * Math.cos(t), 0, -1.13 * Math.sin(t))
    moon.position.copy(apple.position).negate()
  }
  return s
}

async function press() {
  return displayScan(await loadGLB('./assets/models/albion_press.glb'), 1.6, 0.68)
}

export async function buildExhibit(exhibitId, ctx) {
  return { galileo_telescope: telescope, newton_prism: prism, gutenberg_press: press }[exhibitId](ctx)
}
