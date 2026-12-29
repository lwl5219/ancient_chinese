import * as THREE from 'three'
import {
  exhibit,
  group,
  mesh,
  ball,
  box,
  drum,
  ring,
  rod,
  texture,
  finish,
  lit,
  glow,
  label,
  makeMuseumPedestal,
  loadGLB,
  playGentleChime,
} from './stage.js'

// Stroke paths are centered on each inscription, independent of installed fonts.
const glyphs = [
  'M0 -70 C85 -70 85 70 0 70 C-85 70 -85 -70 0 -70 Z M-6 0 H6',
  'M-30 -75 Q100 0 -30 75 Q24 0 -30 -75 Z M-10 0 H27',
  'M-70 -38 V52 H70 V-38 M0 -84 V75',
  'M0 -82 C50 -26 -50 26 0 82 M-61 -56 L-38 -27 M-60 24 L-38 57 M45 -64 L64 -29 M44 24 L62 57',
  'M-66 -38 L-25 -67 L17 -58 V14 H69 L54 73 M-14 -55 V15 L-38 72 M4 18 L0 75 M17 -48 L54 -31 M17 -27 L52 -9 M-28 -63 L-24 -84 M-42 -43 L-39 -41',
  'M-88 0 H88 M-65 -50 V50 M65 -50 V50 M-35 -34 H35 V34 H-35 Z M0 -86 V88 M-39 78 H39',
]
function boneMap(bright) {
  return texture(
    (c, w, h) => {
      c.fillStyle = '#eac891'
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#93623866'
      c.lineWidth = 5
      c.stroke(
        new Path2D(
          'M512 0 V1536 M0 360 L375 420 512 355 680 420 1024 360 M0 783 L380 720 512 793 690 720 1024 783 M0 1130 L400 1190 512 1100 710 1190 1024 1130 M223 0 L147 276 208 549 137 780 199 1055 122 1320 M801 0 L888 280 816 549 895 790 821 1055 899 1360',
        ),
      )
      for (let i = 0; i < 26000; i++) {
        c.fillStyle = i % 2 ? '#79351121' : '#fff2ba47'
        c.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 5, Math.random() * 9)
      }
      glyphs.forEach((path, i) => {
        c.save()
        c.translate(352 + (i % 2) * 320, 486 + Math.floor(i / 2) * 300)
        c.scale(1.12, 1.12)
        c.lineCap = 'round'
        c.strokeStyle = bright ? '#fff27b' : '#612f19'
        c.shadowColor = bright ? '#ff6700' : '#ffefbf'
        c.shadowBlur = bright ? 35 : 4
        c.lineWidth = 12
        c.stroke(new Path2D(path))
        c.restore()
      })
    },
    1024,
    1536,
  )
}
function oracle() {
  const s = exhibit([0.48, 2.68, 7.14], [0, 2.12, 0])
  s.group.add(makeMuseumPedestal(1.59, 0.23))
  const plastron = group(s.group, [0, 2.21, 0])
  plastron.rotation.x = -0.13
  const geo = new THREE.SphereGeometry(1, 88, 58),
    p = geo.attributes.position,
    uv = geo.attributes.uv
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i),
      x = p.getX(i) * (1 + 0.12 * Math.cos(8 * y) - 0.22 * Math.exp(-((y - 0.51) ** 2) / 0.025))
    p.setXYZ(i, x * 1.53, y * 1.98, p.getZ(i) * 0.29)
    uv.setXY(i, 0.5 + x * 0.44, 0.5 + y * 0.5)
  }
  geo.computeVertexNormals()
  const normal = boneMap(false),
    bright = boneMap(true)
  const mat = finish(0xffffff, { map: normal, emissiveMap: bright, emissive: 0xffb22c, emissiveIntensity: 0 })
  mesh(plastron, geo, mat)
  s.labels = [
    label('日　月', [-1.92, 3.34, 0]),
    label('山　水', [2.05, 2.22, 0]),
    label('马　车', [-1.98, 1.18, 0]),
  ]
  let timer = 0
  s.easterEggHint = '点亮六个象形字'
  s.onEasterEgg = () => {
    timer = 5
    return '日月山水，还有马和车！你认出几个？'
  }
  s.update = (t, dt) => {
    timer = Math.max(0, timer - dt)
    mat.map = timer ? bright : normal
    mat.emissiveIntensity = timer ? 0.26 + 0.13 * Math.sin(t * 4) : 0
  }
  s.dispose = () => {
    if (mat.map !== normal) normal.dispose()
  }
  return s
}

async function ding(ctx) {
  const s = exhibit([3.25, 3.4, 6.43], [0, 1.91, 0])
  const model = await loadGLB('./assets/models/houmuwu_ding.glb')
  model.scale.setScalar(3.57)
  model.position.y = 0.29
  s.group.add(model, makeMuseumPedestal(2, 0.29))
  // The source mesh has a flat top. Recess the center while preserving the
  // Blender flanges, handles and relief bands around the outside.
  const body = model.getObjectByName('body'),
    root = body.parent
  const bronze = body.material
  model.traverse((o) => {
    if (o.material) {
      o.material.metalness = 0.36
      o.material.emissive.set(0x0b2118)
    }
  })
  for (const name of ['body', 'rim', 'hollow']) model.getObjectByName(name).visible = false
  box(root, [0, 0.96, 0], [1.46, 0.12, 1.02], bronze)
  for (const d of [-1, 1]) {
    box(root, [0, 1.36, 0.47 * d], [1.46, 0.8, 0.08], bronze)
    box(root, [0.69 * d, 1.36, 0], [0.08, 0.8, 0.9], bronze)
    box(root, [0, 1.77, 0.51 * d], [1.64, 0.1, 0.16], bronze)
    box(root, [0.74 * d, 1.77, 0], [0.16, 0.1, 0.88], bronze)
  }
  const map = texture(
    (c) => {
      c.font = 'bold 130px serif'
      c.textAlign = 'center'
      c.fillStyle = '#ffe079'
      c.fillText('后母戊', 256, 166)
    },
    512,
    256,
  )
  const sign = mesh(
    root,
    new THREE.PlaneGeometry(0.94, 0.47),
    lit(0xffffff, { map, transparent: true }),
    [0, 1.43, -0.426],
  )
  const light = glow(root, [0, 1.38, -0.38], 1.29, 0xffb832)
  sign.visible = light.visible = false
  s.easterEggHint = '找到内壁铭文'
  s.onEasterEgg = () => {
    sign.visible = light.visible = true
    ctx.focus?.([0, 5.43, 2.05], [0, 2.43, -0.31])
    return '鼎里面藏着三个字：后母戊！'
  }
  s.update = (t) => {
    light.material.opacity = 0.36 + 0.15 * Math.sin(t * 3)
  }
  return s
}

function bells() {
  const s = exhibit([2.12, 2.42, 7.55], [0, 1.73, 0]),
    bells = []
  const red = 0x872821,
    gold = 0xe7b958,
    bronze = finish(0x487565, { metalness: 0.38, roughness: 0.45 })
  for (const x of [-2.65, 2.65]) {
    box(s.group, [x, 1.85, 0], [0.21, 3.7, 0.25], red)
    box(s.group, [x, 0.12, 0], [0.49, 0.24, 1.02], 0x5f3425)
    ball(s.group, [x, 3.74, 0], 0.16, gold)
  }
  for (let j = 0; j < 3; j++) {
    const y = 1.3 + 1.09 * j
    box(s.group, [0, y, 0], [5.96, 0.17, 0.26], red)
    box(s.group, [0, y + 0.056, 0.132], [5.96, 0.026, 0.014], gold)
    for (let i = 0; i < 5; i++) {
      const g = group(s.group, [i - 2, y - 0.07, 0])
      g.scale.setScalar(1.04 - j * 0.135 - i * 0.046)
      rod(g, [0, 0, 0], [0, -0.24, 0], 0.056, gold)
      const shell = group(g, [0, -0.55, 0])
      shell.scale.z = 0.65
      drum(shell, [0, 0, 0], 0.295, 0.42, 0.66, bronze)
      for (const h of [-0.316, 0, 0.31]) ring(shell, [0, h, 0], 0.363 - h * 0.18, 0.022, gold)
      for (const x of [-0.18, 0, 0.18])
        for (const h of [-0.16, 0.15]) ball(shell, [x, h, 0.34 - Math.abs(x) * 0.32], 0.046, gold, 10)
      const ripple = ring(g, [0, -0.83, 0], 0.51, 0.031, lit(0xffbb31, { transparent: true }))
      ripple.visible = false
      bells.push({ g, ripple })
    }
  }
  let time = Infinity,
    last = -1
  s.ownSound = true
  s.easterEggHint = '敲响十五口编钟'
  s.onEasterEgg = () => {
    time = 0
    last = 0
    playGentleChime(196)
    return '叮咚！大钟低，小钟高。'
  }
  s.update = (t, dt) => {
    if (time > 6) return
    time += dt
    const step = Math.floor(time / 0.32)
    if (step !== last && step < bells.length) {
      playGentleChime([196, 220, 246.94, 293.66, 329.63][step % 5] * 2 ** Math.floor(step / 5))
      last = step
    }
    bells.forEach(({ g, ripple }, i) => {
      const u = time - i * 0.32
      ripple.visible = u >= 0 && u < 1.1
      g.rotation.z = ripple.visible ? 0.22 * Math.sin(20 * u) * Math.exp(-3 * u) : 0
      if (ripple.visible) {
        ripple.scale.setScalar(0.72 + u * 1.48)
        ripple.material.opacity = 1 - u / 1.1
      }
    })
  }
  return s
}

export async function buildExhibit(exhibitId, ctx = {}) {
  return { oracle_bone: oracle, bronze_ding: ding, bianzhong: bells }[exhibitId](ctx)
}
