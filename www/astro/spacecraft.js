import { tr } from './i18n.js';
import * as T from 'three';
import { world, setup, vec, group, globe, label, focus, line, tau, limitZoom } from './view.js';
import { graphite, silver, white, gold, part, box, rod, mark, panel, foil } from './parts.js';
import { telescopes, stations, voyager, samples } from './data.js';
import { optical, fast, station } from './observatories.js';
import { surfaceMission } from './landers.js';
import { deepProbe } from './probes.js';
import { launchPad } from './rockets.js';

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
  mark(boom, tr('磁强计 · 13 m'), [12.9, 0, 0], 5);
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
  mark(rtg, tr('核电池 RTG'), [4, 0, 0], 4.7, 36);
  for (const y of [-0.17, 0.17]) rod(root, gold, 0.036, [0, y, -0.6], [3.38, 1.42 + y, -0.6]);
  box(root, graphite, [1, 0.79, 0.66], 3.45, 1.44, -0.56);
  for (const x of [3.21, 3.7]) {
    rod(root, white, 0.201, [x, 1.44, -0.26], [x, 1.44, 0.44]);
    rod(root, graphite, 0.169, [x, 1.44, 0.44], [x, 1.44, 0.5]);
  }
  mark(root, tr('科学扫描平台'), [3.42, 1.48, 0], 4.8);
  const record = group(root);
  record.position.set(0.41, -1.02, -0.72);
  record.rotation.x = 1.05;
  rod(record, gold, 0.26, [0, 0, 0], [0, 0, 0.06], 64);
  for (const r of [0.04, 0.11, 0.15, 0.2, 0.24])
    part(record, new T.TorusGeometry(r, 0.004, 6, 58), 0x976421, [0, 0, 0.061]);
  label(record, tr('金唱片'), () => focus(record, 1.56, vec(0, -1, 0.17)), 58).className = 'belt';
  mark(dish, tr('高增益天线'), [0, 1.66, 0.5], 7.8);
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
      const frame = part(mirror, new T.CylinderGeometry(0.759, 0.759, 0.3, 6), graphite, [
        x,
        y,
        segment.position.z - 0.21,
      ]);
      frame.rotation.copy(segment.rotation);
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
  mark(mirror, tr('次镜'), secondary, 6, 32);
  mark(mirror, tr('18 块镀金镜片'), [-1.2, 2.68, 0], 12.4);
  box(root, graphite, [2.3, 4, 1.4], 0, 1, -1.1);
  box(root, foil(gold), [3, 1.75, 3.6], 0, -3.1, 0);
  for (let i = -1; i <= 1; i++) box(root, silver, [0.8, 0.58, 1.1], i, -3.1, -1.7);
  rod(root, silver, 0.1, [0, -3.5, 0], [0, -3.5, -4]);
  panel(root, 4.2, 3.5, 0, -3.5, -5).rotation.x = Math.PI / 2;
  for (let i = -1; i <= 1; i++) box(root, foil(silver), [0.68, 2, 0.6], i * 0.76, 2, -2);
  for (const side of [-1, 1]) rod(root, graphite, 0.09, [0, -2, 0], [side * 7, -1.85, -1.1]);
  for (let i = 0; i < telescopes.jwst.layers; i++) {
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
    const sheet = part(root, geo, i % 2 ? 0xe0abb8 : silver, [0, 0, 0]);
    sheet.name = 'sunshield-layer';
    sheet.material.roughness = 0.28;
    line(
      root,
      [...outline, outline[0]].map((p) => vec(...p)),
      0xffdfbc,
      0.7,
    );
  }
  mark(root, tr('五层遮阳板'), [6, -1.6, -1], 13, 40);
}
// Camera direction, vertical fit, horizontal fit. Spacecraft dimensions use
// metres within each exhibit. Distant scenery is independently scaled.
const views = {
  voyager: [[0.12, 0.23, 1], 16, 24],
  jwst: [[0.64, 0.28, 1], 24, 30],
  hubble: [[0, 0.23, 1], 28, 35],
  csst: [[0, 0.23, 1], 26, 34],
  fast: [[0.27, 0.81, 1], 838, 1050],
  tiangong: [[0.27, 1.25, 1], 84, 102],
  iss: [[0.19, 0.42, 1], 148, 197],
  stations: [[0, 0.82, 1], 144, 302],
  apollo11: [[0.55, 0.36, 1], 15.2, 16],
  change4: [[0.42, 0.43, 1], 12, 15],
  tianwen1: [[0.72, 0.6, 1], 6.8, 8.5],
  perseverance: [[0.7, 0.46, 1], 8.5, 11],
  newhorizons: [[0, 0.38, 1], 5.6, 8.3],
  cassini: [[0, 0.34, 1], 15, 27],
  parker: [[0, 0.42, 1], 8, 12],
  rockets: [[0, 0, 1], 201, 183],
};
export function spacecraft(key) {
  const [direction, height, width] = views[samples[key] ? 'change4' : key];
  let earth, animate;
  setup(
    (aspect) => vec(...direction).setLength(Math.max(height, width / aspect)),
    (dt, t) => {
      if (earth) {
        earth.rotation.z += dt * 0.022;
        earth.spin.rotation.y += (dt * 0.054) / stations.iss.orbits;
      }
      animate?.(dt, t);
    },
  );
  // Give metre-scale surfaces enough depth precision for narrow frame seams.
  world.userData.near = height * 0.002;
  world.userData.far = Math.max(1500, width * 10);
  const rim = new T.DirectionalLight(0xb2dfff, 2.3);
  rim.position.set(3, 2, -4);
  const fill = new T.DirectionalLight(0xfff3d4, 1.85);
  fill.position.set(1, 2, 4);
  world.add(rim, fill);
  const craft = group(world);
  craft.name = key;
  if (key === 'voyager') {
    craft.position.set(1.9, -0.74, 0);
    probe(craft);
  } else if (key === 'jwst') webb(craft);
  else if (key === 'fast') fast(craft);
  else if (key === 'rockets') launchPad(craft);
  else if (key === 'hubble' || key === 'csst' || stations[key] || key === 'stations') {
    if (telescopes[key]) optical(craft, key);
    else station(craft, key);
    const back = vec(...direction).normalize(),
      up = vec(0, 1, 0).addScaledVector(back, -back.y).normalize();
    earth = globe(world, 3, height * 1.23);
    earth.position
      .copy(up)
      .multiplyScalar(-1.44 * height)
      .addScaledVector(back, -height * 0.53);
    earth.sun.set(-0.56, 0.88, 0.64).normalize();
    limitZoom(height * 0.12);
  } else if (['newhorizons', 'cassini', 'parker'].includes(key)) deepProbe(craft, key);
  else animate = surfaceMission(craft, key);
}
