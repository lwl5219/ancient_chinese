import { t } from '../i18n.js'
import * as THREE from 'three'
import {
  SPACE,
  TAU,
  exhibit,
  group,
  place,
  ball,
  glow,
  tube,
  finish,
  lit,
  glass,
  label,
  texture,
  drum,
} from './stage.js'

const random = Math.random
const sky = (eye = [0, 1, 8]) => exhibit(eye, [0, 0, 0], SPACE)
function stars(parent, count, size, sample) {
  const xyz = [],
    rgb = []
  for (let i = 0; i < count; i++) {
    const [x, y, z, color] = sample(i)
    xyz.push(x, y, z)
    rgb.push(...new THREE.Color(color).toArray())
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3))
  const map = texture((c) => {
    c.fillStyle = 'white'
    c.beginPath()
    c.arc(16, 16, 15, 0, TAU)
    c.fill()
  }, 32)
  return place(
    parent,
    new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        size,
        map,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    ),
  )
}

function bigBang() {
  const s = sky()
  const dust = stars(s.group, 1800, 0.068, () => {
    const p = new THREE.Vector3().randomDirection().multiplyScalar(2.45 * Math.cbrt(random()))
    return [...p.toArray(), random() > 0.3 ? 0xffffff : 0xffda99]
  })
  const core = glow(s.group, [0, 0, 0], 4, 0xffdc90)
  const orange = new THREE.Color(0xff8d3b),
    blue = new THREE.Color(0x86cfff)
  let age = 0
  s.update = (t, dt) => {
    age += dt
    const u = 1 - Math.exp(-age * 0.48)
    dust.scale.setScalar(0.012 + u)
    dust.rotation.y = t * 0.065
    dust.material.color
      .set(0xfff5cf)
      .lerp(orange, Math.min(1, u * 2))
      .lerp(blue, Math.max(0, 2 * u - 1))
    core.scale.setScalar(0.45 + 5 * Math.exp(-age * 1.6))
    core.material.opacity = 1 - 0.75 * u
  }
  s.easterEggHint = t("再看一次宇宙膨胀", "Watch space expand again")
  s.onEasterEgg = () => {
    age = 0
    return t("一闪！小光点之间的距离变大啦！", "Flash! The little points of light moved farther apart!")
  }
  return s
}

function cmb() {
  const s = sky()
  // Layer bands of correlated noise on a sphere so the seam and poles match.
  const map = texture(
    (c, w, h) => {
      const pixels = c.createImageData(w, h)
      const waves = Array.from({ length: 52 }, (_, i) =>
        new THREE.Vector3().randomDirection().multiplyScalar(9 + i * 2.8),
      )
      const palette = [
        [18, 45, 140],
        [44, 167, 235],
        [221, 243, 212],
        [255, 186, 51],
        [186, 33, 19],
      ]
      for (let j = 0; j < h; j++) {
        const a = (Math.PI * j) / h
        for (let i = 0; i < w; i++) {
          const b = (TAU * i) / w,
            x = Math.sin(a) * Math.cos(b),
            y = Math.cos(a),
            z = Math.sin(a) * Math.sin(b)
          let v = 0
          for (const wave of waves) v += Math.sin(wave.x * x + wave.y * y + wave.z * z)
          const f = THREE.MathUtils.clamp(2 + v * 0.19, 0, 3.999),
            k = Math.floor(f)
          const offset = (j * w + i) * 4
          for (let n = 0; n < 3; n++)
            pixels.data[offset + n] = THREE.MathUtils.lerp(palette[k][n], palette[k + 1][n], f - k)
          pixels.data[offset + 3] = 255
        }
      }
      c.putImageData(pixels, 0, 0)
    },
    768,
    384,
  )
  const photo = ball(s.group, [0, 0, 0], 2.1, lit(0xffffff, { map }), 96)
  glow(s.group, [0, 0, 0], 6.8, 0x71caff)
  s.labels = [label(t("38 万岁 · 温差示意", "Temperature at 380,000 years"), [0, 2.42, 0], true)]
  s.update = (t) => {
    photo.rotation.y = t * 0.055
  }
  return s
}

function galaxy() {
  const s = sky([0, 6.7, 5.7]),
    disk = group(s.group)
  const twist = (r) => 1.93 * Math.log(r / 0.5)
  stars(disk, 2400, 0.063, (i) => {
    const r = 0.45 + random() * 2.6
    const a = twist(r) + ((i % 4) * Math.PI) / 2 + (random() - 0.5) * 0.32
    return [
      Math.cos(a) * r,
      (random() - 0.5) * (0.35 - 0.08 * r),
      Math.sin(a) * r,
      r < 1 ? 0xffcc89 : random() < 0.4 ? 0x98bcff : 0xfff9e8,
    ]
  })
  stars(disk, 520, 0.05, () => [
    (random() - 0.5) * 1.72,
    (random() - 0.5) * 0.23,
    (random() - 0.5) * 0.38,
    0xffdea4,
  ])
  glow(disk, [0, 0, 0], 2.55, 0xffc47c)
  const r = 3 * 0.52,
    a = twist(r) + Math.PI
  const sun = group(disk, [r * Math.cos(a), 0.14, r * Math.sin(a)])
  ball(sun, [0, 0, 0], 0.065, lit(0xffe86e))
  const halo = glow(sun, [0, 0, 0], 0.5, 0xffb02a)
  const tag = label(t("太阳 · 距银心约 2.6 万光年", "Sun · 26,000 light-years from center"), [0, 0.55, 0], true, sun)
  s.labels = [tag]
  let pulse = 0
  s.update = (t, dt) => {
    disk.rotation.y = 0.047 * t
    pulse = Math.max(0, pulse - dt)
    tag.hidden = pulse === 0
    halo.scale.setScalar((pulse ? 1.32 : 0.52) * (1 + 0.27 * Math.sin(t * 6)))
  }
  s.easterEggHint = t("找找太阳的小角落", "Find the Sun")
  s.onEasterEgg = () => {
    pulse = 6
    return t("找到啦！太阳住在银河的小旋臂上。", "There it is! The Sun lives on a little spiral arm.")
  }
  return s
}

function nebula() {
  const s = sky([0, 4.2, 7.4])
  ball(s.group, [0, 0, 0], 0.54, lit(0xffefab))
  glow(s.group, [0, 0, 0], 3.7, 0xff9a37)
  const dust = stars(s.group, 4100, 0.033, () => {
    const a = random() * TAU,
      r = 0.68 + random() * 2.54
    return [Math.sin(a) * r, (random() - 0.5) * 0.16, Math.cos(a) * r, r < 1.7 ? 0xff9850 : 0xebceab]
  })
  const rocks = Array.from({ length: 38 }, (_, i) => {
    const orbit = group(s.group)
    const rock = ball(orbit, [0.88 + i * 0.058, random() * 0.12, 0], 0.1, i % 2 ? 0xc28b62 : 0xaf9987, 7)
    return { orbit, rock }
  })
  s.labels = [label(t("原始太阳", "Young Sun"), [0, 0.9, 0], true), label(t("尘埃盘", "Dust disk"), [2.3, 0.3, 0.8])]
  s.update = (t) => {
    dust.rotation.y = t * 0.21
    rocks.forEach(({ orbit, rock }, i) => {
      orbit.rotation.y = i * 2.4 + t / rock.position.x ** 1.5
      rock.scale.setScalar(0.04 + 0.09 * (1 - Math.exp(-t * 0.28)) * (0.5 + (i % 4) * 0.25))
    })
  }
  return s
}

function impact() {
  const s = sky([0, 3, 8.5])
  ball(s.group, [0, 0, 0], 1.24, finish(0xc6461b, { emissive: 0x762100 }), 64)
  // Branching bands of incandescent melt follow the proto-Earth's curvature.
  const lava = group(s.group)
  for (let i = 0; i < 32; i++) {
    const start = new THREE.Vector3().randomDirection(),
      tangent = new THREE.Vector3().randomDirection()
    const fracture = Array.from({ length: 12 }, (_, j) => {
      const v = start.clone().addScaledVector(tangent, j * 0.073)
      return v.addScaledVector(new THREE.Vector3().randomDirection(), 0.038).setLength(1.246)
    })
    tube(lava, fracture, 0.011 + 0.013 * random(), lit(i % 3 ? 0xff9026 : 0xffdf65))
  }
  glow(s.group, [0, 0, 0], 4.9, 0xff651b)
  const theia = ball(s.group, [-3, 1, 0], 0.53, 0xeaa761)
  const flash = glow(s.group, [-1, 0.5, 0], 4, 0xffd063)
  const moon = ball(s.group, [0, 0, 0], 0.36, 0xffdfb9)
  const debris = stars(s.group, 1250, 0.045, () => {
    const r = 1.48 + random() * 0.99,
      a = random() * TAU
    return [r * Math.cos(a), random() * 0.19, r * Math.sin(a), random() < 0.6 ? 0xff9141 : 0xffde95]
  })
  const roughOrbit = debris.geometry.attributes.position.array.slice()
  s.labels = [label(t("忒伊亚", "Theia"), [0, 0.84, 0], false, theia), label(t("月球", "Moon"), [0, 1.65, 0], true, moon)]
  let age = 0
  s.update = (t, dt) => {
    age = (age + dt) % 14
    const u = age - 2,
      formed = THREE.MathUtils.smoothstep(u, 2, 7)
    theia.position.set(-3.35 + age * 1.15, 1.32 - 0.41 * age, 0)
    theia.visible = u < 0
    flash.material.opacity = Math.exp(-Math.abs(u) * 5)
    lava.rotation.y = t * 0.17
    debris.rotation.y = -u * 0.64
    debris.scale.setScalar(Math.min(1, 0.6 + Math.max(0, u) * 0.47))
    debris.visible = u >= 0 && formed < 1
    if (debris.visible) {
      const positions = debris.geometry.attributes.position
      for (let i = 0; i < positions.count; i++) {
        const x = roughOrbit[3 * i],
          z = roughOrbit[3 * i + 2]
        const angle = Math.atan2(z, x) * (1 - formed)
        const radius = THREE.MathUtils.lerp(Math.hypot(x, z), 2.53, formed)
        positions.setXYZ(
          i,
          radius * Math.cos(angle),
          THREE.MathUtils.lerp(roughOrbit[3 * i + 1], 0.21, formed),
          radius * Math.sin(angle),
        )
      }
      positions.needsUpdate = true
    }
    moon.position.set(2.53 * Math.cos(u * 0.64), 0.21, 2.53 * Math.sin(u * 0.64))
    moon.scale.setScalar(0.38 * formed)
    s.labels[0].hidden = !theia.visible
    s.labels[1].hidden = formed < 0.75
  }
  s.onEasterEgg = () => {
    age = 0
    return t("再看一次，碎片慢慢聚成了月亮！", "Look again! Pieces slowly gather into a moon.")
  }
  return s
}

function ocean() {
  const s = sky(),
    earth = group(s.group)
  const crust = finish(0x6b4735, { emissive: 0xe4440c })
  ball(earth, [0, 0, 0], 1.76, crust, 64)
  const water = ball(earth, [0, 0, 0], 1.7, 0x1878c2, 80)
  for (let i = 0; i < 52; i++) {
    const p = new THREE.Vector3().randomDirection()
    const island = group(earth, p.clone().multiplyScalar(1.68))
    island.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p)
    const h = 0.35 + random() * 0.32
    drum(island, [0, h / 2, 0], 0.082, 0.44, h, 0x794737, 9)
    drum(island, [0, h, 0], 0.074, 0.074, 0.02, lit(0xff8839), 9)
    if (i % 3 === 0)
      for (let j = 0; j < 4; j++)
        ball(island, [0.09 * j, h + 0.11 + j * 0.09, 0], 0.12 + j * 0.04, glass(0xf6ede2, 0.38), 10)
  }
  s.labels = [label(t("水汽凝结 · 海洋形成", "Steam cools into oceans"), [0, 2.51, 0])]
  s.update = (t) => {
    const u = 1 - Math.exp(-t * 0.32)
    crust.emissiveIntensity = 1 - u
    water.scale.setScalar(1.68 + 0.39 * u)
    earth.rotation.y = t * 0.12
  }
  return s
}

const builds = {
  bigbang: bigBang,
  cmb,
  milky_way: galaxy,
  solar_nebula: nebula,
  earth_moon_impact: impact,
  primordial_ocean: ocean,
}
export async function buildExhibit(exhibitId, ctx) {
  return builds[exhibitId](ctx)
}
