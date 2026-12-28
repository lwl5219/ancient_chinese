import * as T from 'three';
import { gasMap, glowMap, surface } from './textures.js';
import { bodies } from './data.js';
import {
  vec,
  group,
  mesh,
  glow,
  orbit,
  line,
  particles,
  motes,
  reset,
  globe,
  tau,
  rad,
  setup,
  label,
  world,
  focus,
  camera,
  showLabels,
  onPick,
  zoom,
} from './view.js';
const { sin, cos, random, max } = Math;
const scatter = () => random() + random() + random() - 1.5;
const polar = (r, a, y = 0) => [r * cos(a), y, r * sin(a)];
const fit = (distance, width) => (aspect) =>
  vec(0, 0.58, 0.815).multiplyScalar(max(distance, width / aspect));
function belt(r, width, count, color) {
  const rocks = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshStandardMaterial({ roughness: 1, flatShading: true }),
    count,
  );
  const rock = new T.Object3D();
  for (let i = 0; i < count; i++) {
    const a = random() * tau,
      size = (0.014 + random() ** 4 * 0.057) * (r > 20 ? 1.24 : 1);
    rock.position.set(...polar(r + random() * width, a, scatter() * (r > 20 ? 1.15 : 0.64)));
    rock.rotation.set(random() * tau, a, random() * tau);
    rock.scale.set(size, size * (0.5 + random() * 0.6), size * (1 + random() * 0.8));
    rock.updateMatrix();
    rocks.setMatrixAt(i, rock.matrix);
    rocks.setColorAt(i, new T.Color(color).multiplyScalar(0.22 + random() * 0.94));
  }
  world.add(rocks);
  return rocks;
}
export function solar(state, select) {
  const radii = [0, 3.9, 5.8, 7.7, 9.3, 13.5, 16.9, 19.6, 22.7, 25.3, 0, 11.1, 26.4];
  const sizes = [2.42, 0.49, 0.74, 0.84, 0.61, 2.25, 1.82, 1.31, 1.2, 0.45, 0, 0.35, 0.43];
  const angles = [0, 2.76, -0.74, 0.39, 3.75, 2.84, -0.32, 4.14, 0.62, 5.08, 0, 1.23, 2.44];
  const nodes = {},
    paths = [],
    anchors = {};
  const home = (aspect) => vec(0, 0.54, 0.842).multiplyScalar(max(57, 80 / aspect));
  let cloud, shellLabel;
  setup(home, (dt) => {
    paths.forEach((l) => (l.visible = state.orbits));
    for (const k of ['main', 'kuiper']) nodes[k].visible = anchors[k].visible = state[k];
    cloud.visible = shellLabel.visible = state.oort;
    showLabels(state.labels);
    if (!state.play) return;
    nodes.main.rotation.y += dt * 0.019 * state.speed;
    nodes.kuiper.rotation.y += dt * 0.001 * state.speed;
    for (const { period, id } of bodies) {
      const obj = nodes[id];
      if (!obj) continue;
      obj.spin.rotation.y += dt * 0.075;
      if (period) angles[id] -= (dt * 0.057 * state.speed) / period;
      obj.position.set(...polar(radii[id], angles[id]));
    }
  });
  world.position.z = -5;
  shellLabel = group(world);
  shellLabel.position.set(-23, 24, 1);
  label(shellLabel, '奥尔特云 · 假想球壳', null, -26).className = 'arm';
  nodes.main = belt(10.05, 2.1, 4600, 0xe4c4a5);
  nodes.kuiper = belt(23.5, 4.1, 7600, 0x8bbfea);
  cloud = particles(
    world,
    8000,
    () => [
      ...vec()
        .randomDirection()
        .multiplyScalar(34 + random() * 8)
        .toArray(),
      0x96cbff,
    ],
    0.22,
    0.52,
  );
  for (const { id, name } of bodies) {
    if (id === 10) continue;
    const node = (nodes[id] = globe(world, id, sizes[id], true));
    node.position.set(...polar(radii[id], angles[id]));
    if (id) paths.push(orbit(world, radii[id], 0xa7cbfa, 0.29));
    label(node, name, () => select(id), [2, 4, 7, 9].includes(id) ? -23 : 23);
  }
  for (const [k, a, r, title] of [
    ['main', 2, 11, '主小行星带'],
    ['kuiper', 3.58, 25, '柯伊伯带'],
  ]) {
    const anchor = (anchors[k] = group(world));
    anchor.position.set(...polar(r, a));
    label(anchor, title, () => select(k), -28).className = 'belt';
    onPick(nodes[k], () => select(k));
  }
  return (id) => {
    const n = nodes[id];
    if (id === 'oort')
      return focus(
        world,
        state.oort ? max(128, 128 / camera.aspect) : home(camera.aspect).length(),
        home(camera.aspect),
      );
    if (id === 5) n.spin.rotation.y = -0.13;
    if (!n.radius) return focus(anchors[id], id === 'main' ? 14 : 23, vec(0.08, 0.67, 1));
    focus(
      n,
      (n.radius * (id === 6 ? 7.8 : id === 7 ? 6.6 : 4.65)) / Math.min(camera.aspect, 1),
      vec(0, id === 6 ? 0.39 : 0.11, 1),
    );
  };
}
export function detail(id) {
  let obj;
  const moons = [];
  const span = id === 5 ? 10.6 : id === 6 ? 11.6 : id === 7 ? 8 : 6.6;
  setup(
    (aspect) =>
      vec(0, id === 6 ? 0.46 : id === 4 ? 0.31 : 0.19, 1)
        .normalize()
        .multiplyScalar(max(6.6, span / aspect)),
    (dt, t) => {
      obj.spin.rotation.y += dt * (id === 5 ? 0.055 : 0.115);
      for (const [moon, r, a, speed] of moons) moon.position.set(...polar(r, a - t * speed));
    },
  );
  obj = globe(world, id, id === 6 || id === 7 ? 1.01 : id === 5 ? 1.38 : 1.6);
  if ([5, 6].includes(id)) label(obj, '').hidden = true;
  const satellites =
    id === 5
      ? [
          ['木卫一 Io', 1.87, 2.87, 0.21, 0xffb942, 0.093],
          ['木卫二 Europa', 2.37, 0.35, 0.12, 0xfce9ca, 0.084],
          ['木卫三 Ganymede', 2.97, 3.54, 0.08, 0xc2ac92, 0.135],
          ['木卫四 Callisto', 3.53, -0.49, 0.055, 0xa59684, 0.122],
        ]
      : id === 6
        ? [['土卫六 Titan', 3.07, 0.28, 0.09, 0xffad39, 0.144]]
        : [];
  for (const [name, r, a, speed, tint, size] of satellites) {
    const moon = globe(obj.tilted, 10, size);
    moon.spin.material.color.set(tint).multiplyScalar(1.7);
    orbit(obj.tilted, r, 0xb3d2ff, 0.26);
    moons.push([moon, r, a, speed]);
    label(
      moon,
      camera.aspect < 1.27 ? name.split(' ')[0] : name,
      () => focus(moon, size * 6),
      a > 3 || a < 0 ? -32 : 32,
    );
  }
  onPick(obj, () => zoom(0.78));
}
export function outer(id) {
  let system;
  setup(fit(25, 25), (dt) => (system.rotation.y += dt * 0.06));
  system = group(world);
  const cloud = id === 'cloud';
  const points = particles(
    system,
    8500,
    () => [
      ...vec()
        .randomDirection()
        .multiplyScalar(cloud ? 3 + random() * 4 : 6 + random() * 0.2)
        .toArray(),
      cloud ? 0xccddff : 0x78daff,
    ],
    0.16,
    0.6,
  );
  points.scale.x = cloud ? 1 : 1.35;
  globe(system, 0, 0.35);
  for (const r of [0.8, 1.25, 1.8]) orbit(system, r);
  label(system, cloud ? '太阳风层' : '太阳', null, 20);
  label(points, cloud ? '奥尔特云 · 假想球壳' : '太阳风层顶', null, -110);
}
export function compare(select) {
  const nodes = {},
    centers = {};
  // Shared scale and projection plane, with a separate row for each size group.
  const rows = [
    [5, 6, 7, 8],
    [3, 2, 4, 1],
    [10, 9, 12, 11],
  ];
  function arrange(aspect) {
    for (const n of Object.values(nodes)) n.visible = true;
    const tall = aspect < 1.44;
    const distance = tall ? max(36, 27 / aspect) : max(18.6, 29 / aspect);
    const unit = distance * 2 * Math.tan(camera.fov * rad / 2);
    nodes[0].position.set(tall ? 0 : -4, tall ? 0.2 * unit : 0, 0);
    rows.forEach((ids, i) => {
      const x = tall ? -0.072 * unit * aspect : 5.76,
        y = tall ? (-0.05 - i * 0.135) * unit : 2.54 - i * 2.54;
      centers[i].position.set(x, y, 0);
      ids.forEach((id, j) =>
        nodes[id].position.set(x + (j - 1.5) * (tall ? 0.196 * unit * aspect : 2.16), y, 0),
      );
    });
    return vec(0, 0, distance);
  }
  setup(
    (aspect) => (nodes[0] ? arrange(aspect) : vec(0, 0, 23)),
    (dt) => Object.values(nodes).forEach((n) => (n.spin.rotation.y += dt * 0.12)),
  );
  for (const id of [0, ...rows.flat()]) {
    const b = bodies[id];
    const obj = (nodes[id] = globe(world, id, b.diameter / 279640, true));
    if (id === 6) obj.rotation.x = 0.43;
    label(obj, b.name, () => select(id), id === 0 ? -24 : 18);
  }
  rows.forEach((ids, i) => {
    const center = (centers[i] = group(world));
    const r = nodes[ids[0]].radius;
    center.refit = () => {
      const grid = camera.aspect < 1.44;
      for (const [key, n] of Object.entries(nodes)) n.visible = ids.includes(+key);
      // Two rows on narrow screens leave room for Saturn's rings and the zoom buttons.
      ids.forEach((n, j) => {
        const x = grid ? (j % 2 ? 1 : -1) * 1.6 - (i === 0 ? 0.38 : 0) : (j - 1.5) * 3.15;
        const y = grid ? (j < 2 ? 1.38 : -1.38) : 0;
        nodes[n].position.copy(center.position).add(vec(x * r, y * r, 0));
      });
      const distance = grid ? max(8.6, 10 / camera.aspect) : max(5.4, 17 / camera.aspect);
      focus(center, r * distance, vec(0, 0, 1));
    };
  });
  reset();
  return (id, span) => {
    if (span) return centers[rows.findIndex((ids) => ids.includes(id))].refit();
    if (!nodes[id].visible) arrange(camera.aspect);
    focus(
      nodes[id],
      (nodes[id].radius * (id === 6 ? 8 : 5)) / Math.min(1, camera.aspect),
      vec(0, 0.1, 1),
    );
  };
}
export { stellar } from './stellar.js';
export function milky(state, select) {
  let galaxy;
  const beacons = [];
  const diskLight = [];
  setup(
    (aspect) => vec(0, 0.645, 0.764).multiplyScalar(max(24.7, 29 / aspect)),
    (dt, t) => {
      showLabels(state.labels !== false);
      // Near edge-on, many more stars project onto each pixel. Shorten
      // the exposure of the disk without dimming the spherical halo.
      const elevation = Math.abs(camera.getWorldDirection(vec()).y);
      const exposure = Math.min(1, 0.082 + 1.48 * elevation);
      for (const light of diskLight) light.value = exposure;
      if (state.play) galaxy.rotation.y += dt * 0.027;
      beacons.forEach((n, i) => n.scale.setScalar(1.46 + 0.45 * sin(3 * t + i)));
    },
  );
  galaxy = group(world);
  // Use the same logarithmic centerlines to place stars, dust and annotations.
  const azimuth = (i, r) =>
    i === 4 ? 2.56 * Math.log(r / 2) + 0.76 : (i * tau) / 4 + 2.56 * Math.log(r / 2);
  const center = (i, r) => vec(...polar(r, azimuth(i, r)));
  const mist = glowMap(),
    gas = gasMap();
  function arm(index, layer) {
    const i = index % 19 === 18 ? 4 : index % 4;
    const r = i === 4 ? 3.68 + random() * 1.69 : 2 + (i % 2 ? 0.63 : 0) + random() * 6.6;
    const dust = layer === 2;
    const a =
      azimuth(i, r) + (dust ? 0.068 : 0) + 0.044 * sin(r * 5 + i) + scatter() * (dust ? 0.064 : 0.21);
    const p = polar(r + scatter() * (dust ? 0.21 : 0.55), a, scatter() * 0.31 + (dust ? 0.17 : 0));
    const c = random() < 0.075 ? 0xff8596 : random() < 0.55 ? 0x709aff : 0xfff1d4;
    if (dust) return [...p, 0x100b17, 0.29 + random() * 0.47, 1];
    if (layer === 1) return [...p, c, 0.6 + random() * 0.82, 0.05];
    return [...p, c, 0.032 + 0.126 * random() ** 5, 0.28 + random() * 0.62];
  }
  motes(galaxy, 31800, (i) => arm(i, 0), mist);
  motes(galaxy, 6100, (i) => arm(i, 1), gas);
  const dust = motes(galaxy, 4200, (i) => arm(i, 2), gas, false);
  dust.material.uniforms.opacity.value = 0.76;
  dust.renderOrder = 1;
  // Older, warmer disk stars and an elongated bar through the bulge.
  motes(
    galaxy,
    9500,
    () => [...polar(1 + random() * 8, random() * tau, scatter() * 0.5), 0xffd5b0, 0.085, 0.46],
    mist,
  );
  for (const [x, y, z, count] of [
    [3, 0.48, 0.67, 7400],
    [1.52, 1.26, 1.32, 4900],
  ]) {
    motes(
      galaxy,
      count,
      () => [
        x * scatter(),
        y * scatter(),
        z * scatter(),
        random() < 0.32 ? 0xffb360 : 0xffe6c1,
        0.032 + random() * 0.103,
        0.5,
      ],
      mist,
    );
  }
  for (let i = -6; i <= 6; i++) {
    const light = glow(galaxy, 0xffab69, 1.82, 0.24);
    light.position.x = i * 0.34;
  }
  glow(galaxy, 0xffc074, 4.2, 0.68);
  for (const n of galaxy.children) {
    if (n.isPoints && n !== dust) diskLight.push(n.material.uniforms.opacity);
  }
  const bar = group(galaxy);
  bar.position.set(-2.18, 0, 0);
  label(bar, '中央棒', () => select(1), -36).className = 'arm';
  const halo = [];
  for (let i = 0; i < 17; i++) {
    const cluster = group(galaxy);
    cluster.position.copy(
      vec()
        .randomDirection()
        .multiplyScalar(6 + random() * 3),
    );
    if (!i) cluster.position.set(-5.2, 3.32, 1.2);
    motes(
      cluster,
      360,
      () => [
        ...vec()
          .randomDirection()
          .multiplyScalar(0.03 + 0.39 * random() ** 2)
          .toArray(),
        random() < 0.3 ? 0xffb059 : 0xfff4da,
        0.013 + random() * 0.048,
        0.98,
      ],
      mist,
    );
    glow(cluster, 0xffc686, 0.82, 0.57);
    halo.push(cluster);
  }
  const nodes = [vec(), vec(1.73, 0.22, 0), center(4, 4.58), center(0, 7.35), halo[0].position].map(
    (p, i) => {
      const n = group(galaxy);
      n.position.copy(p);
      n.radius = i === 4 ? 0.36 : 0.24;
      const c = i === 2 ? 0xffb339 : 0x89ceff;
      if (i === 0 || i === 2) {
        const pulse = glow(n, c, 1);
        beacons.push(pulse);
        const marker = mesh(
          n,
          new T.SphereGeometry(0.117),
          new T.MeshBasicMaterial({ color: i === 2 ? 0xffaa20 : 0x160f28, toneMapped: false }),
        );
        marker.material.transparent = true;
        marker.material.depthTest = false;
        marker.renderOrder = 2;
        const circle = mesh(
          n,
          new T.RingGeometry(0.188, 0.222, 64),
          new T.MeshBasicMaterial({ color: c, transparent: true, depthTest: false, side: T.DoubleSide }),
        );
        circle.onBeforeRender = () =>
          circle.quaternion.copy(galaxy.quaternion.clone().invert().multiply(camera.quaternion));
        circle.renderOrder = 3;
      } else if (i !== 4) glow(n, c, 0.52);
      if (i !== 3)
        label(
          n,
          ['银心 · 人马座 A*', '核球', '太阳系 · 猎户支臂', '', '球状星团'][i],
          () => select(i),
          [33, -38, 33, 0, -26][i],
        ).className = i === 2 ? 'belt' : 'hotspot';
      // Pickable even where the visible marker consists entirely of light.
      mesh(
        n,
        new T.SphereGeometry(0.32),
        new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
      );
      if (i === 3) onPick(n, () => select(i));
      return n;
    },
  );
  for (const [i, name] of ['英仙臂', '人马臂', '矩尺臂', '盾牌–半人马臂'].entries()) {
    const n = group(galaxy);
    n.position.copy(center(i, [7.35, 6.8, 7.4, 6.64][i]));
    label(
      n,
      name,
      () => {
        select(3);
        focus(n, 8);
      },
      n.position.z > 0 ? 36 : -36,
    ).className = 'arm';
  }
  return (i) => {
    if (i === 'top' || i === 'side')
      return focus(world, max(27, 29 / camera.aspect), i === 'top' ? vec(0, 1, 0.001) : vec(0, 0.034, 1));
    focus(nodes[i], [5.7, 9, 7, 9, 2.24][i]);
  };
}
function latitudeGrid(earth) {
  const r = earth.radius;
  for (const degrees of [0, 23.5, -23.5, 66.5, -66.5]) {
    const lat = degrees * rad;
    const circle = orbit(
      earth.tilted,
      r * 1.017 * cos(lat),
      degrees === 0 ? 0xffdf7d : Math.abs(degrees) > 60 ? 0x7fcfff : 0xffffff,
      degrees === 0 ? 0.96 : 0.68,
    );
    circle.position.y = r * 1.017 * sin(lat);
  }
}
function tiltGuide(earth) {
  const r = earth.radius;
  earth.tilted.rotation.z = -23.5 * rad;
  line(earth.tilted, [vec(0, -r * 1.34), vec(0, r * 1.76)], 0xffd673, 0.98);
  for (let i = 0; i < 8; i++)
    line(earth, [vec(0, r * (1 + i * 0.095)), vec(0, r * (1.055 + i * 0.095))], 0xd0e5ff, 0.77);
  for (const radius of [1.43, 1.45]) {
    line(
      earth,
      Array.from({ length: 35 }, (_, i) => {
        const a = (i * 23.5 * rad) / 34;
        return vec(sin(a), cos(a), 0).multiplyScalar(r * radius);
      }),
      0xffca5f,
      0.96,
    );
  }
  const anchor = group(earth);
  anchor.position.set(0.39 * r, 1.64 * r, 0);
  label(anchor, '地轴 23.5°', null, -17).className = 'belt';
}
function shadowCone(parent, r, length, lunar = false) {
  const cone = group(parent);
  // Place the guide rays in the plane facing the initial lunar eclipse view.
  const edge = lunar ? vec(1, 0, 0.52).normalize() : vec(1, 0, 0);
  for (const outer of [true, false]) {
    const end = outer ? r * 2.04 : 0;
    const material = new T.MeshBasicMaterial({
      color: outer ? 0x9caad8 : 0x08051a,
      transparent: true,
      opacity: outer ? 0.078 : 0.56,
      depthWrite: false,
      side: T.DoubleSide,
    });
    const m = mesh(cone, new T.CylinderGeometry(end, r, length, 80, 1, true), material);
    m.position.y = length / 2;
    for (const sign of [-1, 1])
      line(
        cone,
        [edge.clone().multiplyScalar(r * sign), edge.clone().multiplyScalar(end * sign).setY(length)],
        outer ? 0xb8cfff : 0xffc682,
        outer ? 0.62 : 0.88,
      );
  }
  const labelAt = (name, y, z, offset) => {
    const n = group(cone);
    n.position.set(0, y, z);
    label(n, name, null, offset).className = 'arm';
  };
  const narrow = lunar && camera.aspect < 1.3;
  labelAt('本影', 1.65, 0, narrow ? -76 : -19);
  labelAt('半影', 1.9, 1.34 * r, narrow ? 40 : 20);
  return cone;
}
export function earthSystem(state, tick, select) {
  const season = state.mode === 'season',
    phase = state.mode === 'phase',
    solar = state.mode === 'solar';
  const orbitRadius = season ? 4.13 : 3.45;
  let moon, shade, spot;
  const update = (dt) => {
    if (state.play) tick(dt);
    const a = state.angle * rad;
    earth.spin.rotation.y += dt * 0.21;
    if (season) {
      earth.position.set(-orbitRadius * sin(a), 0, -orbitRadius * cos(a));
      light.position.copy(earth.position).negate();
      return;
    }
    moon.position.set(-orbitRadius * cos(a), phase ? 0.307 * cos(a) : 0, orbitRadius * sin(a));
    moon.spin.rotation.y = a + Math.PI / 2;
    if (solar) {
      const ray = moon.position.clone().sub(sun.position).normalize();
      shade.position.copy(moon.position);
      shade.quaternion.setFromUnitVectors(vec(0, 1, 0), ray);
      const along = -moon.position.dot(ray),
        offset2 = moon.position.lengthSq() - along * along;
      spot.visible = offset2 < earth.radius ** 2;
      if (spot.visible) {
        const normal = moon.position
          .clone()
          .addScaledVector(ray, along - Math.sqrt(earth.radius ** 2 - offset2))
          .normalize();
        spot.position.copy(normal).multiplyScalar(earth.radius * 1.012);
        spot.quaternion.setFromUnitVectors(vec(0, 0, 1), normal);
      }
    } else if (!phase) {
      const lightFraction = T.MathUtils.smoothstep(Math.abs(moon.position.z), 0.19, 1.23);
      moon.spin.material.color.set(0x632009).lerp(new T.Color(0xffffff), lightFraction);
      moon.spin.material.emissiveIntensity = 0.58 * (1 - lightFraction);
    }
  };
  setup(
    (aspect) => {
      const dir = season ? vec(0.38, 1.2, 1) : vec(solar ? -0.33 : 0, phase ? 0.94 : 0.52, 1);
      const d = season
        ? max(18.3, 19.2 / aspect)
        : solar
          ? max(11.25, 16.45 / aspect)
          : max(11.6, (phase ? 20.35 : 23) / aspect);
      return dir.normalize().multiplyScalar(d);
    },
    update,
    true,
  );
  world.position.x = season ? 0 : solar ? 2.62 : phase ? 1.28 : 0.42;
  if (season) world.position.z = -0.76;
  const sun = globe(world, 0, season ? 1.09 : 1.14);
  sun.position.x = season ? 0 : -6.55;
  const light = new T.DirectionalLight(0xfff8ed, 4.2);
  light.position.set(-1, 0, 0);
  world.add(light, light.target);
  const earth = globe(world, 3, season ? 1.54 : 1.34);
  label(sun, '太阳', () => select(0), 30);
  label(earth, '地球', () => select(3), season ? 30 : -30);
  if (season) {
    orbit(world, orbitRadius, 0xffdd92, 0.6);
    latitudeGrid(earth);
    tiltGuide(earth);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const mark = glow(world, 0xffda83, 0.34);
      mark.position.set(-orbitRadius * sin(a), 0, -orbitRadius * cos(a));
    }
  } else {
    if (phase) orbit(world, orbitRadius).rotation.z = -5.1 * rad;
    moon = globe(world, 10, phase || solar ? 0.55 : 0.48);
    label(moon, '月球', () => select(10), phase || solar ? 31 : 64);
    for (const z of [-1.26, 1.26])
      world.add(new T.ArrowHelper(vec(1, 0, 0), vec(-5.2, 0, z), 1.08, 0xffdc7c, 0.26, 0.135));
    if (solar) {
      shade = shadowCone(world, moon.radius, 4.05);
      spot = mesh(earth, new T.CircleGeometry(0.27, 64), new T.MeshBasicMaterial({ color: 0x0d0915 }));
    } else if (!phase) {
      shade = shadowCone(world, earth.radius, 6.5, true);
      shade.rotation.z = -Math.PI / 2;
      moon.spin.material.emissiveMap = surface(10);
      moon.spin.material.emissive.set(0xff6d2f);
      // The lunar material already simulates the eclipse. Draw it over the
      // translucent diagram so the shadow is not applied a second time.
      moon.spin.material.transparent = true;
      moon.spin.renderOrder = 1;
    }
  }
  update(0);
}
