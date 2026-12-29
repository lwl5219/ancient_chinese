import { tr } from './i18n.js';
import * as T from 'three';
import {
  world,
  setup,
  group,
  globe,
  label,
  orbit,
  mesh,
  vec,
  tau,
  motes,
  glow,
  limitZoom,
} from './view.js';
import { gasMap, glowMap, noiseMap } from './textures.js';
import { trappist } from './data.js';

const { sin, cos, random } = Math;
const scatter = () => random() + random() + random() - 1.5;
const front = (aspect) => vec(0, 0, Math.max(10.4, 11 / aspect));

export function exoplanets(state, select) {
  let days = 0;
  const planets = [];
  setup(
    (aspect) =>
      vec(0, 0.88, 0.64)
        .normalize()
        .multiplyScalar(Math.max(15.4, 16.1 / aspect)),
    (dt) => {
      if (state.play) days += dt * 0.12;
      planets.forEach(({ body, ring, data }, i) => {
        const a = i * 2.37 - (tau * days) / data.period;
        body.position.set(74 * data.au * cos(a), 0, 74 * data.au * sin(a));
        body.sun.copy(body.position).negate().normalize();
        body.spin.rotation.y = -a;
        body.userData.priority = state.selected === data.key ? 2 : 1;
        ring.material.opacity = state.selected === data.key ? 0.91 : 0.25;
      });
    },
  );
  const sun = globe(world, 'red', 0.49);
  label(sun, 'TRAPPIST-1');
  const zone = mesh(
    world,
    new T.RingGeometry(1.9, 3.84, 180),
    new T.MeshBasicMaterial({
      transparent: true,
      color: 0x38da88,
      side: T.DoubleSide,
      depthWrite: false,
      opacity: 0.084,
    }),
  );
  zone.rotation.x = -Math.PI / 2;
  trappist.planets.forEach((data, i) => {
    const body = globe(world, 'proximaB', 0.13 * data.ratio);
    body.spin.material.uniforms.tint.value.set(
      [0xff7445, 0xf8ae6c, 0xffdeae, 0x75bdff, 0x93e5d6, 0xa2c8ff, 0xe2faff][i],
    );
    body.spin.material.uniforms.fill.value = 0.46;
    body.spin.material.uniforms.gain.value = 2.6;
    const ring = orbit(world, 74 * data.au, data.habitable ? 0x75ffbd : 0xd1ddff, 0.3);
    planets.push({ body, ring, data });
    label(body, data.key, select ? () => select(data) : null);
  });
}

function crab(root) {
  // Broken ribbons of swept-up ejecta on a corrugated ellipsoid.
  const filaments = Array.from({ length: 128 }, () => {
    const a = vec().randomDirection();
    const b = vec().randomDirection().cross(a).normalize();
    return { a, b, length: 0.33 + random() * 1.16, phase: random() * tau };
  });
  motes(
    root,
    36500,
    (i) => {
      const { a, b, length, phase } = filaments[i % filaments.length];
      const u = random() * length;
      const p = a.clone().multiplyScalar(cos(u)).addScaledVector(b, sin(u));
      p.multiplyScalar(
        2.23 +
          0.21 * sin(phase + u * 8) +
          0.09 * cos(phase * 5 + u * 21) +
          0.04 * sin(u * 65) +
          scatter() * 0.11,
      );
      const hot = phase < 2;
      return [
        p.x * 1.22,
        p.y * 0.86,
        p.z,
        hot ? 0x69dbff : random() < 0.25 ? 0xffcc8b : 0xff502c,
        0.025 + random() ** 3 * 0.159,
        0.238,
      ];
    },
    glowMap(),
  );
  motes(
    root,
    5400,
    () => {
      const p = vec()
        .randomDirection()
        .multiplyScalar(random() ** 0.45 * 2.5);
      return [
        p.x * 1.28,
        p.y * 0.87,
        p.z,
        p.length() > 1.95 ? 0xc23131 : 0x348fe7,
        0.25 + random() * 0.72,
        0.031,
      ];
    },
    gasMap(),
  );
  root.rotation.z = 0.42;
  const star = glow(root, 0xecfcff, 0.26, 4);
  glow(root, 0x83d2ff, 1.15, 0.8);
  const torus = group(root);
  torus.rotation.x = 0.47;
  for (const r of [0.31, 0.47, 0.66]) orbit(torus, r, 0x9ceaff, 0.47);
  label(star, tr('脉冲星'), null, -51);
  return (t) => (star.material.opacity = 3.4 + 1.65 * sin(t * 7));
}

function pillars(root) {
  // Dust absorbs the blue background. A hot ionization front traces
  // the exposed flank of each column and curls around its cap.
  motes(
    root,
    3700,
    () => {
      const x = scatter() * 4,
        y = scatter() * 4;
      return [x, y, -2 + scatter(), y > 1 ? 0x245ea8 : 0x229496, 0.8 + random() * 1.8, 0.074];
    },
    gasMap(),
  );
  for (const [x, y, w, z] of [
    [-1.37, 2.25, 0.91, -0.45],
    [0.24, 1.38, 0.62, 0.21],
    [1.57, 0.55, 0.54, 0.51],
  ]) {
    const tower = group(root);
    tower.position.set(x, y, z);
    tower.rotation.z = 0.19;
    const h = y + 3.9;
    const edge = (u) =>
      w *
      (0.38 + u * 0.79 + 0.12 * sin(u * 18 + x * 3) + 0.063 * sin(u * 66) + 0.041 * sin(u * 145));
    motes(
      tower,
      6900,
      () => {
        const u = random(),
          a = random() * tau,
          r = edge(u) * Math.sqrt(random());
        return [
          r * cos(a) + 0.19 * sin(u * 11 + x) + 0.072 * sin(u * 31),
          -u * h + 0.15 * scatter(),
          r * sin(a),
          random() < 0.65 ? 0x1b1720 : 0x62372b,
          0.32 + random() * 0.43,
          0.83,
        ];
      },
      gasMap(),
      false,
    ).renderOrder = 1;
    motes(
      tower,
      3800,
      () => {
        const u = random() ** 1.33,
          a = random() * tau,
          r = edge(u) + 0.047 * scatter();
        const cap = u < 0.025;
        return [
          r * cos(a) + 0.19 * sin(u * 11 + x) + 0.072 * sin(u * 31),
          -u * h + (cap ? 0.24 * sin(a) : 0),
          r * sin(a),
          random() < 0.12 ? 0xffebad : 0xff742b,
          0.14 + random() * 0.31,
          (1 - u) * 0.079,
        ];
      },
      gasMap(),
    ).renderOrder = 2;
    for (let i = 0; i < 7; i++) {
      const star = glow(tower, i % 3 ? 0xffc087 : 0xecfcff, i ? 0.16 : 0.45, 2.7);
      star.position.set(w * scatter() * 0.53, scatter() * 0.27, w * 0.53);
      star.renderOrder = 3;
    }
  }
}
export function nebula(key) {
  let pulse;
  setup(front, (dt, t) => {
    world.rotation.y = 0.14 * sin(t * 0.14);
    pulse?.(t);
  });
  if (key === 'crab') pulse = crab(world);
  else pillars(world);
}

// Link nearby density peaks with bowed filaments. A repeatable field
// keeps the same voids and knots when moving between scales.
function web(root, local) {
  let seed = 6205;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const axis = () => rand() * 2 - 1;
  const knots = Array.from({ length: local ? 52 : 155 }, () =>
    vec(axis(), axis(), axis())
      .normalize()
      .multiplyScalar(3.04 * rand() ** 0.39),
  );
  const strands = [];
  knots.forEach((p, i) => {
    const near = knots
      .slice()
      .sort((a, b) => p.distanceToSquared(a) - p.distanceToSquared(b))
      .slice(1, 5);
    near.forEach((q) => {
      if (knots.indexOf(q) < i) return;
      const bend = p
        .clone()
        .lerp(q, 0.5)
        .addScaledVector(vec(axis(), axis(), axis()), 0.24);
      strands.push(new T.QuadraticBezierCurve3(p, bend, q));
    });
  });
  const palette = local ? [0xff9c42, 0xffde95, 0xe25a3c] : [0x6c9bff, 0x9868f3, 0x4dceff];
  motes(
    root,
    local ? 24000 : 48000,
    (i) => {
      const u = rand(),
        p = strands[i % strands.length].getPoint(u);
      const width = 0.012 + 0.14 * rand() ** 3;
      p.addScaledVector(vec(axis(), axis(), axis()), width);
      return [
        p.x * 1.31,
        p.y,
        p.z,
        palette[i % 3],
        0.019 + rand() ** 4 * 0.114,
        0.16 + rand() * 0.42,
      ];
    },
    glowMap(),
  );
  knots.forEach((p, i) => {
    const star = glow(root, i % 3 ? 0xacdfff : 0xffbd64, 0.14 + rand() ** 2 * 0.46, 1.46);
    star.position.copy(p);
    star.position.x *= 1.31;
  });
}
function localGroup() {
  for (const [name, x, y, z, r, tilt] of [
    [tr('银河系'), -1.27, -0.32, 0.03, 0.55, 0.64],
    [tr('仙女座 M31'), 1.21, 0.57, 0.46, 1.05, 0.32],
    [tr('三角座 M33'), 1.48, -0.54, -0.16, 0.32, 1.13],
    [tr('大麦哲伦星云'), -1.69, 0.28, 0.19, 0.17, 0.9],
  ]) {
    const disk = group(world);
    disk.rotation.set(tilt, 0.34, 0);
    disk.position.set(x, y, z);
    glow(disk, 0xffcd94, r * 1.15, 2.3);
    motes(
      disk,
      4100,
      (i) => {
        const d = random(),
          a = (i % 2) * Math.PI + 2.86 * Math.log(d + 0.001) + scatter() * 0.63;
        return [
          r * d * cos(a),
          scatter() * 0.064,
          r * d * sin(a),
          d > 0.37 ? 0x8ac2ff : 0xffc37a,
          0.042,
          0.62,
        ];
      },
      glowMap(),
    );
    label(disk, name, null, y > 0 ? -43 : 40);
  }
  motes(
    world,
    96,
    () => [
      ...vec()
        .randomDirection()
        .multiplyScalar(random() * 2.7)
        .toArray(),
      0xa3caff,
      0.11,
      0.64,
    ],
    glowMap(),
  );
}
export function cosmicWeb(scale) {
  setup(
    (aspect) => vec(0, 0, Math.max(11.65, 13.6 / aspect)),
    (dt) => (world.rotation.y += dt * 0.044),
  );
  if (scale === 'local') return localGroup();
  const field = group(world);
  web(field, scale === 'laniakea');
  if (scale === 'observable') {
    field.scale.x = 1 / 1.31;
    const sphere = mesh(
      world,
      new T.SphereGeometry(3.16, 96, 64),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.BackSide,
        vertexShader: `varying float rim;void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        rim=1.-abs(dot(normalMatrix*normal,normalize(-p.xyz)));
        gl_Position=projectionMatrix*p;
      }`,
        fragmentShader: `varying float rim;void main(){gl_FragColor=vec4(.23,.46,.92,.74*pow(rim,3.));}`,
      }),
    );
    sphere.renderOrder = -1;
    const observer = glow(world, 0xffb750, 0.6, 2);
    label(observer, tr('观测者 · 地球'), null, -30);
  }
}

function backgroundRadiation(root) {
  const sky = mesh(
    root,
    new T.SphereGeometry(2.78, 88, 64),
    new T.ShaderMaterial({
      uniforms: { noise: { value: noiseMap() } },
      vertexShader: `varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform sampler2D noise;varying vec2 p;
    void main(){
      float f=texture2D(noise,p*vec2(7.,4.)).r;
      f+=.5*(texture2D(noise,p*vec2(24.,12.)).r-.5);
      vec3 c=mix(vec3(.02,.16,.58),vec3(.96,.89,.61),smoothstep(.2,.54,f));
      gl_FragColor=vec4(mix(c,vec3(.91,.11,.024),smoothstep(.54,.75,f)),1.);
    }`,
    }),
  );
  sky.scale.y = 0.69;
}
export function epoch(index) {
  const rootScale = index === 5 ? 0.81 : 1;
  setup(front, (dt, t) => {
    const k = 1 - Math.exp(-t * 3.4);
    world.scale.setScalar(rootScale * (0.08 + 0.92 * k));
    world.rotation.y += dt * 0.085;
  });
  limitZoom(3.6);
  if (index === 5) return web(world, false);
  if (index === 1) return backgroundRadiation(world);
  if (index === 0) {
    glow(world, 0xffefc1, 5, 4);
    motes(
      world,
      16500,
      () => {
        const p = vec()
          .randomDirection()
          .multiplyScalar(random() ** 0.68 * 3.1);
        return [...p.toArray(), p.length() < 1.57 ? 0xffe095 : 0xff5824, random() * 0.23, 0.49];
      },
      glowMap(),
    );
  } else if (index === 2) {
    motes(
      world,
      1550,
      () => [
        scatter() * 3.35,
        scatter() * 2.35,
        scatter() * 3,
        0xa0d9ff,
        0.035 + random() ** 16 * 0.58,
        1.65,
      ],
      glowMap(),
    );
  } else {
    const disk = group(world);
    disk.rotation.x = 0.57;
    const solar = index === 4;
    if (solar) globe(disk, 0, 0.66);
    else glow(disk, 0xffb679, 2.8, 1.8);
    motes(
      disk,
      25000,
      (i) => {
        const r = (solar ? 0.74 : 0) + random() ** 0.83 * (solar ? 2.6 : 3.2);
        const a = ((i % 3) * tau) / 3 + 2.6 * Math.log(r + 0.1) + scatter() * (solar ? 4 : 0.49);
        return [
          r * cos(a),
          scatter() * 0.29,
          r * sin(a),
          solar || r < 1 ? 0xffae66 : 0x78b3ff,
          0.1 + random() * 0.14,
          0.24,
        ];
      },
      gasMap(),
    );
  }
}
