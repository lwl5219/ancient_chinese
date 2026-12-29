import { tr } from './i18n.js';
import * as T from 'three';
import { vec, tau, label, line, focus, onPick } from './view.js';
import { rockets, personHeight } from './data.js';
import {
  graphite,
  silver,
  white,
  metal,
  part,
  box,
  rod,
  mount,
  ring,
  sides,
  cylinder,
} from './parts.js';

const black = 0x10121b,
  red = 0xc2291c,
  blue = 0x004596;
function band(g, color, r, y, h) {
  cylinder(g, color, r, r, h, 0, y, 0, 72);
}
function bell(g, x, z, r, h) {
  const nozzle = cylinder(g, graphite, r * 0.43, r, h, x, h / 2, z);
  for (let i = 0; i < 5; i++)
    ring(g, silver, r * (1 - i * 0.115), r * 0.026, x, h * (0.03 + i * 0.2), z).rotation.x =
      tau / 4;
  return nozzle;
}
function longMarch(g) {
  const { diameter, boosterDiameter, boosters, height } = rockets.cz5,
    r = diameter / 2,
    b = boosterDiameter / 2;
  band(g, white, r, 23, 43);
  for (const s of sides) bell(g, s, 0, 0.95, 1.8);
  for (const y of [2, 3, 32, 34, 44.25]) band(g, blue, r + 0.03, y, 0.45);
  for (let i = 0; i < boosters; i++) {
    const a = (i * tau) / boosters + 0.36;
    const booster = mount(g, (r + b) * Math.cos(a), 0, (r + b) * Math.sin(a), 'booster');
    band(booster, white, b, 13.75, 25);
    cylinder(booster, white, 0.09, b, 4.9, 0, 28.7, 0);
    for (const y of [1.64, 2.5, 23, 25.8]) band(booster, blue, b + 0.025, y, 0.54);
    box(booster, red, [1.14, 0.77, 0.08], 0, 19, b);
    for (const s of sides) bell(booster, s * 0.72, 0, 0.65, 1.29);
  }
  band(g, white, 2.6, 48.25, 7.5);
  cylinder(g, white, 1.77, 2.6, 2.8, 0, 53.4, 0);
  cylinder(g, white, 0, 1.77, height - 54.8, 0, (height + 54.8) / 2, 0);
  box(g, red, [2.41, 1.58, 0.07], 0, 48, 2.6);
  box(g, 0xffda51, [0.42, 0.41, 0.08], -0.76, 48.28, 2.65).rotation.z = 0.78;
  for (const s of sides) box(g, silver, [0.19, 14, 0.14], s * 1.93, 36, 1.63);
}
function saturn(g) {
  const r = rockets.saturn5.diameter / 2;
  for (let i = 0; i < rockets.saturn5.engines; i++) {
    const a = (i * tau) / 4 + 0.55,
      d = i === 0 ? 0 : 4.01;
    bell(g, d * Math.cos(a), d * Math.sin(a), 1.83, 3.64).name = 'F-1';
  }
  band(g, white, r, 32.8, 58.4);
  for (const y of [4, 21, 41, 43, 61.4]) band(g, black, r + 0.04, y, 1.26);
  for (const [y, h] of [
    [11, 14],
    [38, 6],
    [58, 6],
  ]) {
    for (let i = 0; i < 4; i++) {
      const paint = new T.CylinderGeometry(
        r + 0.03,
        r + 0.03,
        h,
        14,
        1,
        true,
        (tau * i) / 4 - 0.48,
        tau / 8,
      );
      part(g, paint, black, [0, y, 0]);
    }
  }
  for (let i = 0; i < 4; i++) {
    const a = (i * tau) / 4 + 0.54;
    box(g, silver, [0.3, 33, 0.23], r * Math.sin(a), 21, r * Math.cos(a)).rotation.y = a;
    const fin = part(g, new T.ConeGeometry(2.4, 6, 3), white, [
      r * Math.sin(a),
      6.6,
      r * Math.cos(a),
    ]);
    fin.scale.z = 0.35;
    fin.rotation.y = a + tau / 4;
  }
  cylinder(g, white, 3.3, r, 6, 0, 65, 0);
  band(g, white, 3.3, 76, 16);
  for (const y of [68.4, 81, 83.4]) band(g, black, 3.34, y, 0.76);
  cylinder(g, white, 2, 3.3, 6, 0, 87, 0);
  band(g, silver, 2, 92.14, 4.3);
  cylinder(g, white, 0.43, 2, 3.62, 0, 96.1, 0);
  for (const s of sides) {
    rod(g, white, 0.106, [s * 1.25, 96, 0], [s * 0.35, 102, 0]);
    for (let j = 0; j < 3; j++)
      rod(
        g,
        white,
        0.061,
        [s * (1.25 - j * 0.3), 96 + j * 2, 0],
        [-s * (0.95 - j * 0.3), 98 + j * 2, 0],
      );
  }
  band(g, white, 0.37, 105.35, 6.7);
  cylinder(g, white, 0, 0.37, 1.9, 0, 109.65, 0);
}
export function launchPad(root) {
  root.position.y = -54;
  box(root, 0x363f50, [98, 2.5, 26], 0, -1.34, 0);
  box(root, silver, [98, 0.18, 26], 0, -0.09, 0);
  for (const [id, x] of [
    ['cz5', -19],
    ['saturn5', 19],
  ]) {
    const craft = mount(root, x, 0, 0, id);
    (id === 'cz5' ? longMarch : saturn)(craft);
    ring(root, 0xf6be50, 8.4, 0.13, x, 0.02, 0).rotation.x = tau / 4;
    const center = mount(craft, 0, rockets[id].height * 0.5, 0);
    label(
      mount(craft, 0, rockets[id].height, 0),
      rockets[id].name,
      () => focus(center, rockets[id].height * 1.8),
      -21,
    );
  }
  const human = mount(root, -7, 0, 1, 'human');
  const suit = metal(0xff9e16, 0.08);
  part(human, new T.SphereGeometry(0.146, 20, 16), suit, [0, personHeight - 0.146, 0]);
  cylinder(human, suit, 0.235, 0.17, 0.63, 0, 1.155, 0);
  for (const s of sides) {
    rod(human, black, 0.084, [s * 0.085, 0.91, 0], [s * 0.169, 0.035, 0]);
    rod(human, suit, 0.066, [s * 0.18, 1.38, 0], [s * 0.32, 0.86, 0]);
  }
  const scale = mount(human, 0, 0.9, 0);
  const close = () => focus(scale, 5, vec(-0.42, 0.13, 1));
  onPick(human, close);
  label(scale, tr('人 · ') + personHeight + ' m', close, -39);
  for (const height of [0, rockets.cz5.height, rockets.saturn5.height]) {
    line(root, [vec(-51, height, -1), vec(48, height, -1)], 0xfad395, 0.74).name = 'height-guide';
    label(mount(root, -46, height, 0), height + ' m', null, -15).className = 'belt';
  }
}
