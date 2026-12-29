import { t } from '../i18n.js'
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
  const inscription = bone
    .getObjectByName('Root')
    .children.find((part) => part.material?.name === 'BoneCrack').material
  inscription.emissive.set(0xffb22c)
  inscription.emissiveIntensity = 0
  s.labels = [label(t("卜兆", "Divination cracks"), [-0.54, 2.86, 0.32], true), label(t("甲骨", "Oracle bone"), [1.12, 1.2, 0])]
  let timer = 0
  s.easterEggHint = t("点亮卜兆", "Light up the cracks")
  s.onEasterEgg = () => {
    timer = 5
    return t("看看这些像树枝一样分叉的卜兆！", "Look how the cracks branch like little trees!")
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
  // The merged casting has a solid lid. Add a recessed inscription panel above it.
  const root = model.getObjectByName('Root')
  box(root, [0, 1.42, 0], [1.02, 0.01, 0.65], 0x203931)
  const map = texture(
    (c) => {
      c.font = 'bold 130px serif'
      c.textAlign = 'center'
      c.fillStyle = '#ffe079'
      c.fillText(t("后母戊", "Hou Mu Wu"), 256, 166, 480)
    },
    512,
    256,
  )
  const sign = mesh(
    root,
    new THREE.PlaneGeometry(0.72, 0.36),
    lit(0xffffff, { map, transparent: true }),
    [0, 1.43, 0],
  )
  sign.rotation.x = -Math.PI / 2
  const light = glow(root, [0, 1.45, 0], 1.29, 0xffb832)
  sign.visible = light.visible = false
  s.easterEggHint = t("找到内壁铭文", "Find the inscription")
  s.onEasterEgg = () => {
    sign.visible = light.visible = true
    ctx.focus?.([0, 6.3, 1.22], [0, 3.39, 0])
    return t("鼎里面藏着三个字：后母戊！", "Three characters hide inside the vessel. Hou Mu Wu!")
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
  const rows = frame.getObjectByName('Root').children.filter((part) => part.name.startsWith('Cone'))
  // Five bells per register, starting with the largest bells.
  const bells = [32, 30, 28, 26, 24, 23, 21, 18, 15, 13, 12, 9, 6, 3, 0].map((index) => {
    const bell = rows[index]
    const bounds = new THREE.Box3().setFromObject(bell, true)
    const g = group(s.group, [(bounds.min.x + bounds.max.x) / 2, bounds.max.y, 0])
    g.attach(bell)
    const ripple = ring(
      g,
      [0, bounds.min.y - bounds.max.y, 0],
      0.45,
      0.031,
      lit(0xffbb31, { transparent: true }),
    )
    ripple.visible = false
    return { g, ripple }
  })
  let time = Infinity,
    last = -1
  s.ownSound = true
  s.easterEggHint = t("敲响十五口编钟", "Ring all 15 bells")
  s.onEasterEgg = () => {
    time = 0
    last = 0
    playGentleChime(196)
    return t("叮咚！大钟低，小钟高。", "Ding dong! Big bells ring low and little ones ring high.")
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
