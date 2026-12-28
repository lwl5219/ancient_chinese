import * as T from 'three';
import {
  world,
  setup,
  vec,
  mesh,
  group,
  globe,
  label,
  focus,
  line,
  tau,
  limitZoom,
} from './view.js';
import { observatories, voyager } from './data.js';

const graphite = 0x293143,
  silver = 0xbcc9da,
  white = 0xf7f6ef,
  gold = 0xffba46;
const metal = (color, metalness = 0.47, roughness = 0.39) =>
  new T.MeshStandardMaterial({ color, metalness, roughness, side: T.DoubleSide });
function part(parent, geometry, color, position) {
  const p = mesh(parent, geometry, metal(color));
  p.position.set(...position);
  return p;
}
const box = (parent, color, size, ...pos) => part(parent, new T.BoxGeometry(...size), color, pos);
function rod(parent, color, r, a, b, sides = 12) {
  const start = vec(...a),
    end = vec(...b);
  const m = part(
    parent,
    new T.CylinderGeometry(r, r, start.distanceTo(end), sides),
    color,
    start.clone().lerp(end, 0.5).toArray(),
  );
  m.quaternion.setFromUnitVectors(vec(0, 1, 0), end.sub(start).normalize());
  return m;
}
function mark(parent, name, pos, distance, offset = -31) {
  const point = group(parent);
  point.position.set(...pos);
  label(point, name, () => focus(point, distance), offset).className = 'arm';
}

function probe(root) {
  // The paraboloid opens toward +z. Build its feed on a four-strut mount.
  const dish = group(root);
  dish.position.z = 0.52;
  dish.rotation.y = -0.54;
  const profile = Array.from({ length: 49 }, (_, i) => {
    const r = (voyager.dish * 0.5 * i) / 48;
    return new T.Vector2(r, 0.19 * r * r);
  });
  const bowl = part(dish, new T.LatheGeometry(profile, 112), white, [0, 0, 0]);
  bowl.rotation.x = Math.PI / 2;
  bowl.material.metalness = 0.13;
  part(dish, new T.TorusGeometry(1.85, 0.029, 8, 100), silver, [0, 0, 0.65]);
  rod(dish, graphite, 0.21, [0, 0, 0], [0, 0, 1.35]);
  rod(dish, white, 0.31, [0, 0, 1.35], [0, 0, 1.55]);
  for (let i = 0; i < 4; i++) {
    const a = (i * tau) / 4 + 0.47;
    rod(dish, graphite, 0.023, [1.53 * Math.cos(a), 1.53 * Math.sin(a), 0.44], [0, 0, 1.42]);
  }
  rod(root, graphite, 0.91, [0, 0, -1.12], [0, 0, 0], 10);
  rod(root, silver, 0.35, [0, 0, 0], [0, 0, 0.54]);
  for (let i = 0; i < 10; i++) {
    const a = (i * tau) / 10;
    box(
      root,
      i % 3 ? graphite : gold,
      [0.51, 0.13, 0.68],
      0.94 * Math.sin(a),
      0.94 * Math.cos(a),
      -0.68,
    ).rotation.z = -a;
  }
  // Magnetometer lattice, with alternating diagonal braces.
  const boom = group(root);
  boom.position.set(-0.7, 0.27, -0.87);
  boom.rotation.set(0, -0.73, 2.74);
  for (let i = 0; i < 3; i++) {
    const point = (x, j) => [x, 0.126 * Math.cos((j * tau) / 3), 0.126 * Math.sin((j * tau) / 3)];
    rod(boom, silver, 0.018, point(0, i), point(voyager.boom, i));
    for (let j = 0; j < 26; j++)
      line(boom, [vec(...point(j / 2, i)), vec(...point((j + 1) / 2, i + 1))], 0xd7dceb, 0.91);
  }
  for (const x of [6.5, 13]) box(boom, white, [0.3, 0.32, 0.32], x, 0, 0);
  mark(boom, '磁强计 · 13 m', [12.9, 0, 0], 5);
  const rtg = group(root);
  rtg.rotation.z = -0.47;
  rtg.position.z = -0.85;
  rod(rtg, silver, 0.085, [0, 0, 0], [3, 0, 0]);
  for (let i = 0; i < 3; i++) {
    const x = 2.8 + i * 0.61;
    rod(rtg, graphite, 0.27, [x, 0, 0], [x + 0.55, 0, 0], 24);
    for (let j = 0; j < 8; j++)
      box(rtg, silver, [0.52, 0.81, 0.019], x + 0.27, 0, 0).rotation.x = (j * tau) / 16;
  }
  mark(rtg, '核电池 RTG', [4, 0, 0], 4.7, 36);
  for (const y of [-0.17, 0.17]) rod(root, gold, 0.036, [0, y, -0.6], [3.38, 1.42 + y, -0.6]);
  box(root, graphite, [1, 0.79, 0.66], 3.45, 1.44, -0.56);
  for (const x of [3.21, 3.7]) {
    rod(root, white, 0.201, [x, 1.44, -0.26], [x, 1.44, 0.44]);
    rod(root, graphite, 0.169, [x, 1.44, 0.44], [x, 1.44, 0.5]);
  }
  mark(root, '科学扫描平台', [3.42, 1.48, 0], 4.8);
  const record = group(root);
  record.position.set(0.41, -1.02, -0.72);
  record.rotation.x = 1.05;
  rod(record, gold, 0.26, [0, 0, 0], [0, 0, 0.06], 64);
  for (const r of [0.04, 0.11, 0.15, 0.2, 0.24])
    part(record, new T.TorusGeometry(r, 0.004, 6, 58), 0x976421, [0, 0, 0.061]);
  label(record, '金唱片', () => focus(record, 1.56, vec(0, -1, 0.17)), 58).className = 'belt';
  mark(dish, '高增益天线', [0, 1.66, 0.5], 7.8);
}

function webb(root) {
  const mirror = group(root);
  mirror.position.y = 2.25;
  // Two hexagonal rings in axial coordinates. Leave the central aperture open.
  for (let q = -2; q <= 2; q++)
    for (let r = -2; r <= 2; r++) {
      if (Math.abs(q + r) > 2 || (!q && !r)) continue;
      const x = 1.31 * (q + r * 0.5),
        y = 1.135 * r;
      const segment = part(mirror, new T.CylinderGeometry(0.739, 0.739, 0.11, 6), gold, [
        x,
        y,
        0.013 * (x * x + y * y),
      ]);
      segment.rotation.set(Math.PI / 2 - y * 0.027, x * 0.027, 0, 'YXZ');
      segment.material.metalness = 0.69;
      segment.material.roughness = 0.31;
      segment.material.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
        vec3 reflected=reflect(-normalize(vViewPosition),normal);
        float band=smoothstep(-1.,1.,sin(16.*reflected.x+13.*reflected.y));
        outgoingLight+=vec3(1.,.52,.07)*(.07+.69*band);
        #include <opaque_fragment>
      `,
        );
      };
      segment.material.color.multiplyScalar(0.82 + 0.18 * Math.cos(q * 73 + r));
      segment.name = 'primary-segment';
      box(mirror, graphite, [1.18, 1.11, 0.33], x, y, -0.16);
    }
  rod(mirror, graphite, 0.47, [0, 0, -0.69], [0, 0, 0.52]);
  const secondary = [0, 0, 6.7];
  for (const p of [
    [0, 2.86, 0],
    [-2.46, -1.44, 0],
    [2.46, -1.44, 0],
  ])
    rod(mirror, graphite, 0.058, p, secondary);
  rod(mirror, silver, 0.39, secondary, [0, 0, 7], 32);
  mark(mirror, '次镜', secondary, 6, 32);
  mark(mirror, '18 块镀金镜片', [-1.2, 2.68, 0], 12.4);
  box(root, graphite, [2.3, 4, 1.4], 0, 1, -1.1);
  box(root, gold, [3, 1.75, 3.6], 0, -2.7, 0);
  for (let i = 0; i < observatories.jwst.layers; i++) {
    const h = -1.26 - i * 0.21;
    const outline = [
      [0, h + 0.94, 10.5],
      [7, h, -1.1],
      [0, h + 0.76, -10.5],
      [-7, h, -1.1],
    ];
    const points = [];
    for (let j = 0; j < 4; j++) {
      const a = vec(...outline[j]),
        b = vec(...outline[(j + 1) % 4]);
      for (let k = 0; k < 22; k++) {
        const rim = (u) =>
          a
            .clone()
            .lerp(b, u)
            .add(vec(0, 0.07 * Math.sin(u * 100 + i), 0));
        points.push(vec(0, h - 0.17, 0), rim(k / 22), rim((k + 1) / 22));
      }
    }
    const geo = new T.BufferGeometry().setFromPoints(points);
    geo.computeVertexNormals();
    const sheet = part(root, geo, i % 2 ? 0x8b88a3 : silver, [0, 0, 0]);
    sheet.name = 'sunshield-layer';
    sheet.material.roughness = 0.28;
    line(
      root,
      [...outline, outline[0]].map((p) => vec(...p)),
      0xffdfbc,
      0.7,
    );
  }
  mark(root, '五层遮阳板', [6, -1.6, -1], 13, 40);
}
function station(root, iss) {
  const span = iss ? 109 : 55;
  rod(root, silver, 1.46, [-span * 0.34, 0, 0], [span * 0.34, 0, 0]);
  for (const sign of [-1, 1]) {
    rod(root, white, 2.14, [sign * 2, 0, 0], [sign * 10, 0, 0], 32);
    for (const side of [-1, 1]) {
      const array = group(root);
      array.position.x = sign * span * 0.31;
      array.rotation.x = -0.43;
      const length = iss ? 34 : 17,
        width = iss ? 18 : 8;
      rod(array, gold, 0.28, [0, 0, 0], [0, side * length, 0]);
      for (const wing of [-1, 1]) {
        const x = wing * (width * 0.255 + 0.44);
        box(array, 0x193f80, [width * 0.48, length - 2, 0.24], x, side * (length / 2 + 1), 0);
        for (let n = 0; n <= 14; n++) {
          const y = side * (2 + (n * (length - 2)) / 14);
          line(
            array,
            [vec(x - width * 0.24, y, 0.16), vec(x + width * 0.24, y, 0.16)],
            0xf7d28a,
            0.9,
          );
        }
        for (const k of [-1, 1])
          rod(
            array,
            gold,
            0.105,
            [x + k * width * 0.24, side * 2, 0],
            [x + k * width * 0.24, side * length, 0],
          );
      }
    }
  }
  for (let i = 0; i < (iss ? 7 : 4); i++) {
    const z = i * 5 - 6;
    rod(root, i % 2 ? white : silver, 2.21, [0, 0, z], [0, 0, z + 4.8], 32);
    rod(root, graphite, 1.96, [0, 0, z + 4.8], [0, 0, z + 5]);
  }
  for (const z of [-6, 13.8]) {
    rod(root, graphite, 1.51, [0, 0, z - 0.21], [0, 0, z + 0.21], 24);
    rod(root, gold, 0.98, [0, 0, z - 0.24], [0, 0, z + 0.24], 24);
  }
  for (let i = 0; i < 14; i++) {
    box(root, i % 2 ? graphite : gold, [0.26, 0.92, 0.38], 2.12, 0, i - 4);
  }
  if (iss) for (const y of [-6, 6]) rod(root, white, 2, [0, y, 4], [0, 0, 4]);
  root.scale.setScalar(10 / span);
  root.rotation.z = -0.29;
}
export function spacecraft(key) {
  const orbiting = ['tiangong', 'iss'].includes(key);
  const distance = orbiting ? [17.5, 18] : key === 'jwst' ? [27, 32] : [16, 24];
  let earth, craft;
  setup(
    (aspect) =>
      vec(key === 'jwst' ? 0.71 : 0.12, orbiting ? 0.46 : 0.23, 1)
        .normalize()
        .multiplyScalar(Math.max(distance[0], distance[1] / aspect)),
    (dt, t) => {
      // The camera travels with the station. Earth's surface moves beneath
      // the orbit at the difference between orbital and sidereal rates.
      if (earth) {
        const swept = dt * 0.054;
        earth.rotation.z += swept;
        earth.spin.rotation.y += swept / observatories.stations.orbits;
      }
      craft.rotation.y = 0.22 * Math.sin(0.21 * t);
      if (orbiting) craft.position.y = 0.55;
    },
  );
  const rim = new T.DirectionalLight(0xb2dfff, 2.74);
  rim.position.set(3, 2, -4);
  const fill = new T.DirectionalLight(0xfff3d4, 2.12);
  fill.position.set(1, 2, 4);
  world.add(rim, fill);
  craft = group(world);
  if (key === 'voyager') {
    craft.position.set(1.9, -0.74, 0);
    probe(craft);
  } else if (key === 'jwst') webb(craft);
  else {
    station(craft, key === 'iss');
    earth = globe(world, 3, 22);
    earth.position.set(0, -23.5, -6);
    earth.sun.set(-0.56, 0.88, 0.64).normalize();
    limitZoom(6);
  }
}
