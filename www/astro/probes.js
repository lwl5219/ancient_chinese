import { tr } from './i18n.js';
import * as T from 'three';
import { world, globe, tau, vec, label, focus } from './view.js';
import { missions } from './data.js';
import {
  graphite,
  silver,
  white,
  gold,
  metal,
  part,
  box,
  rod,
  mark,
  panel,
  foil,
  mount,
  ring,
  antenna,
  sides,
  cylinder,
} from './parts.js';

function generator(root, x, y, z) {
  const rtg = mount(root, x, y, z, 'RTG');
  cylinder(rtg, 0x10141e, 0.19, 0.19, 1.21, 0, 0, 0);
  for (let i = 0; i < 6; i++)
    box(rtg, graphite, [0.61, 1.14, 0.021], 0, 0, 0).rotation.y = (tau * i) / 12;
  for (const s of sides) cylinder(rtg, silver, 0.2, 0.2, 0.047, 0, s * 0.57, 0);
  return rtg;
}
function horizons(root) {
  root.rotation.set(-0.18, -0.43, 0.13);
  cylinder(root, foil(), 1.36, 1.36, 0.78, 0, -0.28, 0, 3);
  cylinder(root, graphite, 1.39, 1.39, 0.055, 0, 0.12, 0, 3);
  cylinder(root, white, 0.22, 0.36, 0.33, 0, 0.25, 0);
  antenna(root, missions.newhorizons.dish, 0, 0.44, 0).rotation.x = -tau / 4;
  rod(root, silver, 0.1, [0.65, -0.23, -0.58], [1.55, -0.23, -0.58]);
  generator(root, 1.77, -0.23, -0.58).rotation.z = tau / 4;
  for (let i = 0; i < 3; i++) {
    const block = mount(root, 0.19 + i * 0.27, -0.26, 1.03 - i * 0.47);
    block.rotation.y = 1.04;
    box(block, graphite, [0.4, 0.43, 0.14], 0, 0, 0);
    box(block, i === 1 ? silver : foil(), [0.36, 0.39, 0.14], 0, 0, 0.02);
    rod(block, graphite, 0.093, [0, 0, 0.09], [0, 0, 0.14], 18);
  }
  const camera = mount(root, -0.55, -0.22, 0.6, 'LORRI');
  rod(camera, white, 0.19, [0, 0, -0.56], [0, 0, 0.27], 40);
  rod(camera, graphite, 0.17, [0, 0, 0.27], [0, 0, 0.29], 32);
  ring(camera, silver, 0.18, 0.014, 0, 0, 0.292);
  mark(camera, 'LORRI', [0, 0, 0.24], 1.8, 43);
  mark(root, tr('2.1 m 天线'), [0, 0.85, 0], 4, -48);
  mark(root, tr('核电池'), [2, -0.22, -0.58], 2.7, 43);
  const pluto = globe(world, 9, 1.53);
  pluto.position.set(-3.64, -1.15, -6);
  pluto.sun.set(0.82, 0.38, 0.52).normalize();
}
function cassini(root) {
  root.position.x = -1.46;
  root.rotation.z = -0.15;
  cylinder(root, foil(), 1.24, 1.19, 4.21, 0, -0.23, 0, 12);
  for (const y of [-2.37, -1.46, 0.43, 1.73]) cylinder(root, silver, 1.28, 1.28, 0.16, 0, y, 0, 12);
  cylinder(root, white, 0.42, 1.16, 0.5, 0, 2, 0);
  antenna(root, missions.cassini.dish, 0, 2.24, 0).rotation.x = -tau / 4;
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12;
    box(
      root,
      i % 3 === 0 ? white : graphite,
      [0.54, 0.71, 0.33],
      1.23 * Math.sin(a),
      1.04,
      1.23 * Math.cos(a),
    ).rotation.y = a;
    rod(
      root,
      silver,
      0.029,
      [1.24 * Math.sin(a), 0.5, 1.24 * Math.cos(a)],
      [1.24 * Math.sin(a), -2.24, 1.24 * Math.cos(a)],
    );
  }
  for (let i = 0; i < 3; i++) {
    const a = (tau * i) / 3;
    generator(root, 1.28 * Math.sin(a), -2.55, 1.28 * Math.cos(a)).rotation.set(
      0.45 * Math.cos(a),
      0,
      -0.45 * Math.sin(a),
    );
  }
  const lander = mount(root, -0.42, -0.39, 1.21, 'huygens');
  lander.rotation.y = -0.34;
  rod(lander, foil(), 1.28, [0, 0, 0], [0, 0, 0.47], 64);
  ring(lander, silver, 1.24, 0.075, 0, 0, 0.48);
  const cap = part(lander, new T.SphereGeometry(1.2, 48, 24), foil(), [0, 0, 0.46]);
  cap.scale.z = 0.37;
  mark(lander, tr('惠更斯号'), [0, 0, 0.7], 5, 64);
  const boom = mount(root, 1, 0.65, 0, 'magnetometer');
  boom.rotation.z = 0.18;
  for (const s of sides) rod(boom, silver, 0.025, [0, s * 0.11, 0], [9, s * 0.11, 0]);
  for (let i = 0; i < 22; i++)
    rod(
      boom,
      gold,
      0.017,
      [i * 0.4, (-1) ** i * 0.11, 0],
      [(i + 1) * 0.4, (-1) ** (i + 1) * 0.11, 0],
    );
  box(boom, graphite, [0.38, 0.39, 0.42], 9, 0, 0);
  mark(boom, tr('磁强计'), [9, 0, 0], 4);
  const saturn = globe(world, 6, 5.5);
  saturn.position.set(7, -7, -13);
  saturn.tilted.rotation.x = 0.08;
}
function parker(root) {
  // The shield normal points to the centre of the Sun.
  const sun = globe(world, 0, 8);
  sun.position.set(-11, -0.4, -4.8);
  root.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), sun.position.clone().normalize());
  const radius = missions.parker.shield / 2;
  cylinder(root, graphite, radius, radius, 0.14, 0, 1.1, 0, 6);
  cylinder(root, metal(white, 0.1), radius, radius, 0.046, 0, 1.19, 0, 6).name = 'TPS';
  cylinder(root, foil(), 0.69, 0.4, 1.58, 0, -0.15, 0, 8);
  for (let i = 0; i < 8; i++) {
    const a = (tau * i) / 8,
      x = Math.cos(a),
      z = Math.sin(a);
    rod(root, silver, 0.032, [x * 0.61, 0.44, z * 0.61], [x * 0.89, 1.09, z * 0.89]);
    box(root, i % 2 ? white : graphite, [0.27, 0.4, 0.23], x * 0.59, 0.14, z * 0.59).rotation.y =
      -a;
    if (i % 2) rod(root, gold, 0.015, [0.42 * x, -0.7, 0.42 * z], [1.32 * x, -3.34, 1.32 * z]);
  }
  for (const s of sides) {
    const wing = mount(root, 0.63 * s, 0.32, 0);
    wing.rotation.z = -s * 0.89;
    panel(wing, 1.15, 0.62, 0.59 * s, 0, 0).rotation.x = tau / 4;
  }
  antenna(root, 0.62, 0, -0.47, 0.56);
  const shield = mount(root, 0, 1.12, 0);
  label(shield, tr('热防护盾 TPS'), () => focus(shield, 4.5, vec(-0.55, 0.4, 0.8)), -62).className =
    'arm';
  mark(root, tr('电场天线'), [0, -2.72, 0], 5, 54);
}
export function deepProbe(root, key) {
  ({ newhorizons: horizons, cassini, parker })[key](root);
}
