import { tr } from './i18n.js';
import * as T from 'three';
import { vec, mesh, line, tau, label, focus } from './view.js';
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
  grid,
  sides,
  cylinder,
} from './parts.js';
import { telescopes, stations } from './data.js';

export function optical(root, key) {
  const scope = telescopes[key],
    h = key === 'hubble',
    r = h ? 1.54 : 1.48,
    end = scope.length / 2;
  root.rotation.set(0.58, -0.84, -0.12, 'ZXY');
  const tube = (color, radius, start, stop) =>
    rod(root, color, radius, [0, 0, start], [0, 0, stop], 80);
  tube(foil(silver), 2.1, -end, -1.6);
  tube(silver, 1.84, -1.6, -0.9);
  tube(foil(h ? silver : white), r, -0.9, 2.95);
  for (const z of [-end + 0.12, -end + 1, -3.6, -1.7, -1, 0.1, 1.9, 2.9])
    ring(root, z < -1.6 ? silver : graphite, z < -1.6 ? 2.1 : r, 0.055, 0, 0, z);
  for (let i = 0; i < 16; i++) {
    const a = (i * tau) / 16,
      x = Math.sin(a),
      y = Math.cos(a);
    const hatch = box(root, i % 3 ? silver : graphite, [0.69, 0.09, 1.86], 2.1 * x, 2.1 * y, -2.7);
    hatch.rotation.z = -a;
    rod(root, white, 0.022, [r * x, r * y, -0.8], [r * x, r * y, 2.9]);
  }
  // Sloping rim leaves a longer sunward lip on the survey telescope.
  const shell = new T.CylinderGeometry(r, r, end - 2.95, 96, 1, true);
  const p = shell.attributes.position;
  if (!h)
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setY(i, p.getY(i) - 1 + p.getZ(i) / r);
  shell.computeVertexNormals();
  part(root, shell, foil(silver), [0, 0, (end + 2.95) / 2]).rotation.x = tau / 4;
  const lining = shell.clone().scale(0.976, 1, 0.976);
  part(root, lining, 0x101721, [0, 0, (end + 2.95) / 2]).rotation.x = tau / 4;
  tube(graphite, r * 0.97, 2.95, 3);
  const mirror = tube(metal(0x93defe, 0.68, 0.15), scope.diameter / 2, 3, 3.12);
  mirror.name = 'primary-mirror';
  ring(root, white, scope.diameter / 2, 0.035, 0, 0, 3.13);
  tube(graphite, 0.21, 3.1, 3.4);
  for (let i = 1; i <= 4; i++) ring(root, graphite, r * 0.97, 0.035, 0, 0, 3 + i * 0.48);
  for (const s of sides) {
    rod(root, silver, 0.13, [s * 1.4, 0, -0.46], [s * 3.3, 0, -0.46]);
    const wing = panel(root, h ? 7.1 : 6.4, h ? 2.58 : 3.3, s * (h ? 6.57 : 6.28), 0, -0.46);
    wing.rotation.x = -0.16;
    if (h) {
      rod(root, silver, 0.075, [0, s * 2, -4.95], [0, s * 4.95, -4.95]);
      antenna(root, 1.58, 0, s * 4.95, -4.95).rotation.y = 0.46;
    }
  }
  if (h) {
    ring(root, silver, r, 0.07, 0, 0, end);
    rod(root, graphite, 0.14, [-0.7, r, end], [0.7, r, end]);
    const door = mount(root, 0, r, end, 'aperture-door');
    door.rotation.x = -0.82;
    rod(door, foil(silver), r, [0, r, 0], [0, r, 0.13], 80);
    ring(door, white, r, 0.046, 0, r, 0.14);
    rod(door, graphite, r * 0.91, [0, r, 0.13], [0, r, 0.16], 80);
    mark(door, tr('舱门'), [0, r * 1.6, 0], 7);
  } else {
    tube(graphite, 1.69, -end - 0.3, -end);
    ring(root, gold, 1.41, 0.18, 0, 0, -end - 0.3).name = 'docking-ring';
    for (let i = 0; i < 8; i++)
      box(
        root,
        silver,
        [0.38, 0.38, 0.3],
        1.42 * Math.cos((i * tau) / 8),
        1.42 * Math.sin((i * tau) / 8),
        -end - 0.42,
      );
    const dock = mount(root, 0, 0, -end);
    label(dock, tr('对接环'), () => focus(dock, 9, vec(0.4, 0.1, -1)), -54);
  }
  const target = mount(root, 0, 0, 3.12);
  label(
    target,
    scope.diameter.toFixed(1) + tr(' m 主镜'),
    () => focus(target, 7, vec(0, 0, 1).transformDirection(root.matrixWorld)),
    65,
  );
  mark(root, tr('太阳翼'), [7, 1, 0], 10);
}

export function fast(root) {
  // In metres. The illuminated patch is steered within the 500 m spherical cap.
  const sag = (r) => 300 - Math.sqrt(90000 - r * r);
  const rim = sag(250);
  root.position.y = -80;
  const profile = Array.from(
    { length: 61 },
    (_, i) => new T.Vector2((i * 250) / 60, sag((i * 250) / 60)),
  );
  const bowl = part(root, new T.LatheGeometry(profile, 144), metal(0xc2d3dd, 0.34, 0.6), [0, 0, 0]);
  bowl.name = 'reflector';
  const wire = new T.WireframeGeometry(bowl.geometry);
  bowl.add(
    new T.LineSegments(
      wire,
      new T.LineBasicMaterial({ color: 0x243749, transparent: true, opacity: 0.42 }),
    ),
  );
  ring(root, white, 250, 2, 0, rim, 0).rotation.x = tau / 4;
  const landscape = new T.PlaneGeometry(1080, 1080, 220, 220).rotateX(-tau / 4);
  const v = landscape.attributes.position,
    colors = [];
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      z = v.getZ(i),
      r = Math.hypot(x, z);
    const ridge = Math.sin(x * 0.026 + Math.cos(z * 0.04)) + Math.cos(z * 0.033 + x * 0.01);
    const rough = Math.sin(x * 0.37 + z * 0.17) * Math.cos(z * 0.41) + 0.45 * Math.sin(x * 11 + z);
    const edge = T.MathUtils.smoothstep(r, 255, 380);
    const y = rim - 2 + edge * (23 + ridge * 38 + rough * 3) - Math.max(0, 253 - r) * 3;
    v.setY(i, y);
    colors.push(
      ...new T.Color(0x133f2b)
        .lerp(new T.Color(0x618341), 0.43 + 0.23 * rough + 0.15 * ridge)
        .toArray(),
    );
  }
  landscape.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  landscape.computeVertexNormals();
  mesh(root, landscape, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  const cabin = mount(root, 0, 155, 0, 'feed-cabin');
  cylinder(cabin, white, 12, 7, 9, 0, 0, 0, 6);
  cylinder(cabin, graphite, 6, 3, 6, 0, -7, 0);
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6 + 0.25,
      x = 290 * Math.cos(a),
      z = 290 * Math.sin(a);
    cylinder(root, white, 2, 5, 130, x, rim + 35, z).name = 'support-tower';
    cylinder(root, 0xef4b2c, 2.5, 2.5, 7, x, rim + 98, z);
    for (const s of sides) {
      const b = a + s * 0.44;
      rod(root, graphite, 0.54, [x, rim + 95, z], [Math.cos(b) * 11, 158, Math.sin(b) * 11]);
      line(root, [vec(x, rim + 91, z), vec(x * 1.24, rim, z * 1.24 + s * 33)], white, 0.8);
    }
  }
  mark(root, tr('500 m 反射面'), [150, 40, 10], 550, 55);
  mark(cabin, tr('馈源舱'), [0, 0, 0], 92, -48);
}

function module(parent, start, end, r, name) {
  const g = mount(parent, ...start, name),
    axis = vec(...end).sub(vec(...start)),
    len = axis.length();
  g.quaternion.setFromUnitVectors(vec(0, 0, 1), axis.normalize());
  rod(g, white, r, [0, 0, 0.4], [0, 0, len - 0.4], 32);
  for (const z of [0.31, len * 0.28, len * 0.68, len - 0.31]) {
    rod(g, silver, r * 1.03, [0, 0, z - 0.21], [0, 0, z + 0.21], 32);
    ring(g, graphite, r * 1.03, 0.05, 0, 0, z);
  }
  for (let i = 0; i < 6; i++) {
    const a = (tau * i) / 6;
    box(
      g,
      i % 2 ? gold : silver,
      [r * 0.18, 0.09, len * 0.48],
      r * Math.sin(a),
      r * Math.cos(a),
      len * 0.5,
    ).rotation.z = -a;
  }
  for (const z of [0, len]) rod(g, graphite, r * 0.76, [0, 0, z - 0.19], [0, 0, z + 0.19], 32);
  return g;
}
function tiangong(root, single) {
  const { modules, ships } = stations.tiangong;
  const identify = (name, x, z, dy) => {
    if (single) mark(root, name, [x, 1, z], 21, dy);
  };
  module(root, [0, 0, -8], [0, 0, 6], 2.1, modules[0]);
  part(root, new T.SphereGeometry(2.46, 32, 24), silver, [0, 0, -8]);
  identify(modules[0], 0, 0, 53);
  for (const s of sides) {
    const name = modules[s < 0 ? 1 : 2];
    module(root, [s * 2, 0, -8], [s * 19.5, 0, -8], 2.07, name);
    identify(name, s * 12, -8, -57);
    rod(root, silver, 0.47, [s * 19, 0, -8], [s * 24, 0, -8]);
    for (const sign of sides) {
      const g = mount(root, s * 23.35, 0, -8 + sign * 13.8);
      g.rotation.x = tau / 4;
      g.rotation.y = -0.35;
      panel(g, 8.1, 23.5, 0, 0, 0);
      rod(g, gold, 0.13, [0, -13.8, 0], [0, 13.8, 0]);
    }
    rod(root, silver, 0.11, [0, 0, 3], [s * 5, 0, 3]);
    panel(root, 10, 3.2, s * 9, 0, 3).rotation.x = -0.86;
  }
  // Elbow and wrist of the robotic arm.
  const joints = [
    [2, 0, 1],
    [5, 3, 4],
    [9, 4, 1],
    [9, 3, -1],
  ];
  joints.forEach((p, i) => {
    part(root, new T.SphereGeometry(0.44, 16, 12), graphite, p);
    if (i) rod(root, white, 0.28, joints[i - 1], p);
  });
  module(root, [0, 0, -10], [0, 0, -14], 1.25, ships[0]);
  rod(root, foil(silver), 1.45, [0, 0, -14], [0, 0, -16.3], 24);
  module(root, [0, 0, -16.3], [0, 0, -18.5], 1.36, tr('推进舱'));
  module(root, [0, 0, 6], [0, 0, 14], 1.78, ships[1]);
  module(root, [0, 0, 14], [0, 0, 18.5], 1.37, tr('货船推进舱'));
  for (const s of sides)
    for (const z of [-17.4, 16]) {
      rod(root, silver, 0.1, [s, 0, z], [s * 3, 0, z]);
      panel(root, 5.5, 2.1, s * 5, 0, z).rotation.x = -0.8;
    }
  identify(ships[0], 0, -15, -85);
  identify(ships[1], 0, 15, 48);
}
function iss(root, single) {
  const half = stations.iss.span / 2;
  const lattice = [];
  for (const s of sides)
    for (const t of sides) {
      rod(root, silver, 0.32, [-half, s * 2, t * 2], [half, s * 2, t * 2]);
      for (let i = 0; i < 28; i++) {
        const x = -half + (i * stations.iss.span) / 28;
        lattice.push(
          vec(x, s * 2, t * 2),
          vec(x + stations.iss.span / 28, -s * 2, t * 2),
          vec(x, s * 2, t * 2),
          vec(x + stations.iss.span / 28, s * 2, -t * 2),
        );
      }
    }
  grid(root, lattice, white);
  for (const s of sides) {
    for (const x of [12, 26, 38, 52]) box(root, silver, [1.3, 4.5, 4.5], s * x, 0, 0);
    for (const t of sides) {
      const radiator = mount(root, s * 19, t * 12, 0, 'radiator');
      radiator.rotation.x = 0.25;
      for (let i = -3; i <= 3; i++) box(radiator, white, [9, 2.66, 0.19], 0, i * 2.82, 0);
      for (const x of [33, 47]) {
        const wing = mount(root, s * x, t * 2, 0, 'array-pair');
        wing.rotation.x = -0.44;
        rod(wing, gold, 0.33, [0, 0, 0], [0, t * 34, 0]);
        for (const k of sides) panel(wing, 5.7, 32, k * 3.33, t * 18, 0, true);
      }
    }
    module(root, [0, 0, 6], [s * 11, 0, 6], 2.2, tr('实验舱'));
    module(root, [0, s * 2, 0], [0, s * 8, 0], 2, tr('节点舱'));
  }
  for (let i = 0; i < 7; i++) module(root, [0, 0, i * 7 - 22], [0, 0, i * 7 - 15], 2.27, tr('加压舱'));
  for (const s of sides) panel(root, 8, 3.6, s * 6, 0, 23).rotation.x = -0.72;
  if (single) {
    mark(root, tr('太阳翼'), [-40, 18, -8], 50, -47);
    mark(root, tr('散热板'), [19, 14, 3], 36, -38);
    mark(root, tr('加压舱'), [0, 0, 11], 28, 65);
  }
}
export function station(root, key) {
  const compare = key === 'stations';
  for (const id of compare ? ['tiangong', 'iss'] : [key]) {
    const g = mount(root, compare ? (id === 'iss' ? 34 : -61) : 0, 0, 0, id);
    (id === 'iss' ? iss : tiangong)(g, !compare);
    if (compare)
      mark(
        g,
        stations[id].short + ' · ' + stations[id].span + ' m',
        [0, 0, 0],
        stations[id].span * 2,
        -90,
      );
  }
  if (!compare) root.rotation.z = -0.18;
}
