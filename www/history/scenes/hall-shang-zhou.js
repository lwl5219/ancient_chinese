import * as THREE from 'three'
import {
  exhibit,
  group,
  mesh,
  box,
  ring,
  texture,
  lit,
  glow,
  label,
  makeMuseumPedestal,
  loadGLB,
  playGentleChime,
} from './stage.js'

async function oracle() {
  const s = exhibit([0.48, 2.46, 7.6], [0, 1.94, 0])
  const bone = await loadGLB('./assets/models/oracle_bone.glb')
  bone.scale.setScalar(3.96)
  bone.position.y = 0.23
  s.group.add(bone, makeMuseumPedestal(1.59, 0.23))
  const inscription = bone.getObjectByName('oracle_bone').children.find(
    (part) => part.material.name === '503022',
  ).material
  inscription.emissive.set(0xffb22c)
  inscription.emissiveIntensity = 0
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
    const turn = Math.min(1, Math.max(0, (3 - timer) / 2.5))
    bone.rotation.y = timer ? Math.PI * (1 - Math.cos(Math.PI * turn)) : 0
    inscription.emissiveIntensity = timer ? 1.8 + 0.5 * Math.sin(t * 4) : 0
  }
  return s
}

async function ding(ctx) {
  const s = exhibit([3.25, 3.4, 6.43], [0, 1.91, 0])
  const model = await loadGLB('./assets/models/houmuwu_ding.glb')
  model.scale.setScalar(3.57)
  model.position.y = 0.29
  s.group.add(model, makeMuseumPedestal(2, 0.29))
  /* The source mesh has a flat top. Recess the center while preserving the
     Blender flanges, handles and relief bands around the outside. */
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

async function bells() {
  const s = exhibit([2.12, 2.42, 7.55], [0, 1.73, 0])
  const frame = await loadGLB('./assets/models/bianzhong.glb')
  frame.scale.setScalar(6.1)
  s.group.add(frame)
  frame.updateMatrixWorld(true)
  const rows = frame.children[0].children.filter((part) => /^(yong|niu)/.test(part.name))
  /* Select five bells across each of the three differently sized rows. */
  const bells = [0, 1, 2, 4, 5, 6, 8, 9, 10, 12, 13, 15, 17, 18, 20].map((index) => {
    const bell = rows[index]
    const bounds = new THREE.Box3().setFromObject(bell, true)
    const g = group(s.group, [(bounds.min.x + bounds.max.x) / 2, bounds.max.y, 0])
    g.attach(bell)
    const ripple = ring(g, [0, bounds.min.y - bounds.max.y, 0], 0.45, 0.031, lit(0xffbb31, { transparent: true }))
    ripple.visible = false
    return { g, ripple }
  })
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
      g.rotation.z = ripple.visible ? 0.045 * Math.sin(20 * u) * Math.exp(-3 * u) : 0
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
