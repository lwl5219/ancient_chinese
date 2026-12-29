import { tr } from './i18n.js';
import * as T from 'three';
import { vec, mesh, line, glow, tau } from './view.js';
import {
  graphite,
  silver,
  white,
  gold,
  part,
  box,
  rod,
  mark,
  panel,
  foil,
  mount,
  antenna,
  sides,
  cylinder,
} from './parts.js';

function regolith(root, mars, size, shadows) {
  const land = mount(root);
  land.scale.setScalar(size);
  const geo = new T.PlaneGeometry(26, 26, 224, 224).rotateX(-tau / 4);
  const v = geo.attributes.position,
    colors = [];
  let seed = 37;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pits = Array.from({ length: mars ? 16 : 64 }, () => {
    const a = random() * tau,
      d = 4 + random() * 8;
    return [Math.sin(a) * d, Math.cos(a) * d, 0.32 + random() ** 3 * 1.7];
  });
  function elevation(x, z) {
    const d = Math.hypot(x, z);
    let h =
      (0.22 * Math.sin(2 * x + 0.71 * z) +
        0.12 * Math.cos(z * 3.4) +
        0.065 * Math.sin(6 * x - z * 4)) *
      T.MathUtils.smoothstep(d, 3, 11);
    for (const [a, b, r] of pits) {
      const q = ((x - a) ** 2 + (z - b) ** 2) / (r * r);
      if (q < 2) h += r * (0.12 * Math.exp(-14 * (q - 0.89) ** 2) - 0.32 * Math.max(0, 1 - q));
    }
    return h;
  }
  const soil = new T.Color(mars ? 0xb75831 : 0x8a8885);
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      z = v.getZ(i),
      y = elevation(x, z);
    v.setY(i, y + (random() - 0.5) * 0.038);
    let light = 0.72 + random() * 0.41 + y * 0.4;
    for (const [a, b, r] of shadows)
      light *= 1 - 0.86 * Math.exp((-1.8 * ((x * size - a) ** 2 + (z * size - b) ** 2)) / (r * r));
    colors.push(...soil.clone().multiplyScalar(Math.max(0.035, light)).toArray());
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  mesh(land, geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  const stones = new T.InstancedMesh(
    new T.DodecahedronGeometry(1),
    new T.MeshStandardMaterial({ color: mars ? 0x86442e : 0x656366, flatShading: true }),
    600,
  );
  const tmp = new T.Object3D();
  for (let i = 0; i < stones.count; i++) {
    const a = tau * random(),
      d = 2.3 + random() * 10,
      x = Math.cos(a) * d,
      z = Math.sin(a) * d;
    tmp.position.set(x, elevation(x, z), z);
    tmp.rotation.set(random(), a, random());
    tmp.scale.set(1, 0.4, 0.7).multiplyScalar(0.023 + random() ** 4 * 0.24);
    tmp.updateMatrix();
    stones.setMatrixAt(i, tmp.matrix);
  }
  land.add(stones);
}
function lander(root, eagle, sampler) {
  const base = mount(root, 0, 0, 0, 'descent-stage');
  cylinder(base, foil(), 2.1, 2.1, 1.68, 0, 2.02, 0, 8).rotation.y = tau / 16;
  cylinder(base, graphite, 0.41, 0.79, 0.91, 0, 0.75, 0);
  for (let i = 0; i < 4; i++) {
    const leg = mount(base, 0, 0, 0, 'landing-leg');
    leg.rotation.y = (tau * i) / 4;
    cylinder(leg, foil(), 0.38, 0.48, 0.16, 0, 0.09, 4);
    rod(leg, silver, 0.13, [0, 0.17, 4], [0, 2.72, 2]);
    rod(leg, foil(), 0.19, [0, 1.22, 3.17], [0, 2.5, 2.2]);
    for (const s of sides) {
      rod(leg, gold, 0.074, [s * 1.42, 1.51, 1.45], [0, 0.65, 3.61]);
      rod(leg, graphite, 0.06, [s * 1.36, 2.63, 1.45], [0, 2.71, 2.12]);
    }
    box(leg, graphite, [1.24, 0.38, 0.17], 0, 2.64, 1.96);
    if (i === 0 && eagle) {
      const rung = (y) => 4.26 - y * 0.73;
      for (const s of sides)
        rod(leg, silver, 0.035, [s * 0.36, 0.59, rung(0.59)], [s * 0.36, 3, rung(3)]);
      for (let j = 0; j < 9; j++) {
        const y = 0.65 + j * 0.27;
        rod(leg, white, 0.029, [-0.36, y, rung(y)], [0.36, y, rung(y)]);
      }
    }
  }
  if (eagle) {
    const cabin = mount(root, 0, 2.86, 0, 'ascent-stage');
    box(cabin, foil(silver), [3.44, 2.24, 1.55], 0, 1.35, -0.75);
    rod(cabin, silver, 1.68, [0, 1.62, -0.58], [0, 1.62, 1.32], 8);
    box(cabin, graphite, [1.23, 1.19, 0.29], 0, 0.73, 1.38);
    box(cabin, silver, [1.04, 1, 0.31], 0, 0.73, 1.42);
    for (let j = 0; j < 4; j++)
      box(cabin, graphite, [0.08, 0.17, 0.09], -0.34 + j * 0.22, 0.98, 1.56);
    for (const s of sides) {
      rod(cabin, white, 0.042, [s * 0.54, 0.29, 1.63], [s * 0.54, 1.35, 1.63]);
      rod(cabin, graphite, 0.063, [s * 0.86, 1.16, 1.34], [s * 1.06, 2.65, 1.34]);
      part(cabin, new T.DodecahedronGeometry(0.84), foil(silver), [s * 1.47, 1.3, 0.06]);
      const window = part(cabin, new T.ConeGeometry(0.61, 0.11, 3), 0x0c1d30, [
        s * 0.7,
        2.09,
        1.36,
      ]);
      window.rotation.set(tau / 4, s * 0.23, 0);
      box(cabin, graphite, [0.7, 0.31, 0.56], s * 1.8, 0.36, 0.42);
      cylinder(cabin, silver, 0.32, 0.14, 0.41, s * 1.8, 0.68, 0.42);
    }
    rod(cabin, graphite, 0.06, [0.72, 2, 0], [0.72, 3.6, 0]);
    antenna(cabin, 1.14, 0.72, 3.6, 0).rotation.set(-0.66, 0.65, 0);
    mark(cabin, tr('上升级'), [-1, 2, 0], 6, -51);
    mark(base, tr('下降级'), [2, 2, 0], 7, 49);
  } else {
    for (const s of sides) {
      rod(base, silver, 0.1, [0, 2.6, 0], [s * 3, 2.6, 0]);
      panel(base, 2.8, 2.4, s * 3.65, 2.66, 0).rotation.x = -1.17;
    }
    box(base, foil(), [2.1, 0.73, 2.32], 0, 3.18, 0);
    rod(base, white, 0.09, [1, 2, 0], [1, 4.52, 0]);
    antenna(base, 1.1, 1, 4.5, 0).rotation.x = -0.7;
    if (sampler) {
      cylinder(base, foil(), 0.88, 1.24, 1.54, 0, 4.21, 0, 8).name = 'sample-ascent';
      rod(base, silver, 0.08, [-1, 3.12, 1], [-2, 3.72, 2]);
      rod(base, gold, 0.1, [-2, 3.72, 2], [-2, 0.05, 3]);
    }
  }
}
function rover(root, type) {
  const whiteBody = type === 'perseverance',
    mars = type === 'tianwen1';
  const body = mount(root, 0, 0, 0, 'rover');
  box(body, whiteBody ? white : foil(), [1.4, 0.57, 2.04], 0, 0.92, 0);
  box(body, silver, [1.53, 0.12, 2.11], 0, 1.23, 0);
  for (const s of sides) {
    for (const z of [-1.04, 0, 1.04]) {
      const x = s * 0.98;
      rod(body, silver, 0.061, [s * 0.58, 0.84, z * 0.66], [x, 0.28, z]);
      const wheel = mount(body, x, 0.27, z, 'wheel');
      rod(wheel, graphite, 0.267, [-0.12, 0, 0], [0.12, 0, 0], 32);
      rod(wheel, silver, 0.182, [-0.131, 0, 0], [0.131, 0, 0], 20);
      rod(wheel, graphite, 0.082, [-0.153, 0, 0], [0.153, 0, 0], 16);
      for (let i = 0; i < 12; i++) {
        const a = (tau * i) / 12;
        box(
          wheel,
          0x646572,
          [0.264, 0.022, 0.038],
          0,
          0.266 * Math.cos(a),
          0.266 * Math.sin(a),
        ).rotation.x = a;
      }
    }
    rod(body, graphite, 0.05, [s * 0.89, 0.62, -0.99], [s * 0.89, 0.62, 0.99]);
    if (!whiteBody) {
      for (const z of mars ? sides : [0]) {
        const wing = mount(body, s * 0.66, 1.26, z * 0.41);
        wing.rotation.set(0, -s * z * 0.24, s * (mars ? 0.15 : 0.32));
        panel(wing, 1.33, mars ? 0.86 : 1.78, s * 0.73, 0, 0).rotation.x = tau / 4;
      }
    }
  }
  // Navigation cameras, insulated electronics boxes and cable runs.
  for (const s of sides) {
    box(body, graphite, [0.29, 0.104, 0.06], s * 0.52, 1.19, 1.075);
    for (const offset of sides)
      rod(
        body,
        silver,
        0.04,
        [s * 0.52 + offset * 0.07, 1.19, 1.09],
        [s * 0.52 + offset * 0.07, 1.19, 1.14],
      );
    for (let i = 0; i < 3; i++) {
      const z = -0.63 + i * 0.63;
      box(body, whiteBody ? silver : graphite, [0.06, 0.38, 0.54], s * 0.71, 0.94, z);
      box(body, whiteBody ? white : foil(), [0.07, 0.32, 0.45], s * 0.72, 0.94, z);
    }
    rod(body, graphite, 0.028, [s * 0.7, 1.14, -0.95], [s * 0.7, 1.14, 0.95]);
  }
  const mast = mount(body, 0.35, 1.24, 0.72, 'camera-mast');
  cylinder(mast, silver, 0.078, 0.099, 0.97, 0, 0.48, 0);
  box(mast, whiteBody ? white : gold, [0.64, 0.3, 0.3], 0, 1, 0);
  for (const s of sides) {
    rod(mast, graphite, 0.123, [s * 0.174, 1, 0.14], [s * 0.174, 1, 0.33], 24);
    rod(mast, 0x428ac4, 0.073, [s * 0.174, 1, 0.33], [s * 0.174, 1, 0.34], 18);
  }
  antenna(body, 0.46, -0.36, 1.54, -0.6).rotation.x = -1.05;
  for (let i = 0; i < 4; i++)
    box(body, i % 2 ? white : graphite, [0.23, 0.17, 0.33], 0.48 - i * 0.32, 1.37, -0.06);
  if (whiteBody) {
    const rtg = mount(body, 0, 0.97, -1.46, 'RTG');
    rtg.rotation.x = 0.29;
    rod(rtg, graphite, 0.31, [0, 0, -0.55], [0, 0, 0.55], 32);
    for (let i = 0; i < 8; i++)
      box(rtg, silver, [1, 0.027, 1], 0, 0, 0).rotation.z = (i * tau) / 16;
    const arm = [
      [0.42, 0.77, 1.06],
      [1.02, 1.36, 1.28],
      [1.15, 0.62, 1.92],
      [1.03, 0.41, 2.11],
    ];
    arm.forEach((p, i) => {
      part(body, new T.SphereGeometry(0.135, 18, 12), graphite, p);
      if (i) rod(body, white, 0.091, arm[i - 1], p);
    });
    cylinder(body, silver, 0.21, 0.22, 0.31, 1.03, 0.28, 2.11, 8);
    mark(mast, 'Mastcam-Z', [0, 1, 0], 2, -42);
    mark(rtg, tr('核电池'), [0, 0, -0.42], 3, -45);
  } else mark(mast, mars ? tr('祝融号') : tr('玉兔二号'), [0, 1, 0], 5, -38);
}
function helicopter(root) {
  const heli = mount(root, 1.87, 2.07, -0.42, 'ingenuity');
  box(heli, foil(), [0.29, 0.29, 0.29], 0, 0, 0);
  for (const x of sides)
    for (const z of sides)
      rod(heli, graphite, 0.012, [0.08 * x, 0.07, 0.08 * z], [0.28 * x, -0.31, 0.28 * z]);
  rod(heli, silver, 0.024, [0, 0.11, 0], [0, 0.56, 0]);
  panel(heli, 0.39, 0.26, 0, 0.57, 0).rotation.x = tau / 4;
  const rotors = sides.map((s) => box(heli, graphite, [1.38, 0.023, 0.106], 0, 0.36 + s * 0.08, 0));
  mark(heli, tr('机智号'), [0, 0.45, 0], 2.7, -39);
  return (dt, t) => {
    heli.position.y = 2.07 + 0.075 * Math.sin(2 * t);
    rotors.forEach((blade, i) => (blade.rotation.y = (i * tau) / 4 + sides[i] * t * 10));
  };
}
function relay(root) {
  const start = vec(-2, 2, 0),
    end = vec(2.3, 4, -1.2);
  const satellite = mount(root, ...end.toArray(), 'queqiao');
  box(satellite, foil(), [0.36, 0.41, 0.33], 0, 0, 0);
  antenna(satellite, 0.66, 0, 0.2, 0.06).rotation.y = -0.63;
  for (const s of sides) panel(satellite, 0.76, 0.33, s * 0.56, 0, 0);
  glow(satellite, 0x62dfff, 2, 0.55);
  mark(satellite, tr('鹊桥 · 地月 L2'), [0, 0.41, 0], 3, -33);
  const arc = new T.QuadraticBezierCurve3(start, vec(-0.6, 4.6, -1), end);
  line(root, arc.getPoints(60), 0x73e8ff, 1);
  const pulse = glow(root, 0x42ffff, 0.66, 1);
  return (dt, t) => pulse.position.copy(arc.getPoint((t * 0.33) % 1));
}
export function surfaceMission(root, key) {
  if (key === 'apollo11') {
    root.position.y = -3.02;
    regolith(root, false, 1.43, [
      [0.65, 0, 3.6],
      [4, 0, 0.73],
      [-4, 0, 0.73],
      [0, 4, 0.73],
      [0, -4, 0.73],
    ]);
    lander(root, true, false);
  } else if (key.startsWith('change')) {
    root.position.y = -1.77;
    const pair = key === 'change4';
    regolith(root, false, 1, [[pair ? -1.65 : 0.2, 0, 2.19], ...(pair ? [[2, 1.27, 1]] : [])]);
    const base = mount(root, pair ? -1.98 : 0, 0, 0);
    base.scale.setScalar(pair ? 0.51 : 0.85);
    lander(base, false, !pair);
    mark(base, pair ? tr('嫦娥四号') : tr('采样与上升组件'), [0, 3, 0], 6, -49);
    if (pair) {
      const yutu = mount(root, 1.94, 0, 1.27);
      yutu.scale.setScalar(0.68);
      rover(yutu, key);
      return relay(root);
    }
  } else {
    const duo = key === 'perseverance';
    root.position.y = -1.23;
    const x = duo ? -0.87 : 0;
    const shadows = [[x + 0.15, 0.1, 1.75]];
    for (const s of sides) for (const z of [-1.04, 0, 1.04]) shadows.push([x + s * 0.98, z, 0.36]);
    if (duo) shadows.push([2.2, -0.4, 0.52], [0.16, 2.11, 0.32]);
    regolith(root, true, 0.83, shadows);
    rover(mount(root, x, 0, 0), key);
    if (duo) return helicopter(root);
  }
}
