import { tr } from './i18n.js';
import * as T from 'three';
import { halleyPosition, eccentricAnomaly } from './orbit.js';
import { rocks } from './assets.js';
import { bodies } from './data.js';
import { geometry, sharpen } from './textures.js';
import { tailMaterial } from './materials.js';
import {
  camera,
  compact,
  focus,
  globe,
  group,
  hovered,
  label,
  line,
  mesh,
  onPick,
  orbit,
  particles,
  setup,
  showLabels,
  tau,
  vec,
  world,
} from './view.js';
const { sin, cos, random, max } = Math;
const scatter = () => random() + random() + random() - 1.5;
const polar = (r, a, y = 0) => [r * cos(a), y, r * sin(a)];
function belt(r, width, count, color, depth = 1) {
  const swarm = group(world);
  const kuiper = r > 20;
  const total = Math.ceil((count * (compact ? 0.22 : 1)) / 4);
  const rock = new T.Object3D();
  for (const name of rocks) {
    geometry(name + '_low', (geo) => {
      const instances = new T.InstancedMesh(
        geo,
        new T.MeshStandardMaterial({ roughness: 1 }),
        total,
      );
      for (let i = 0; i < total; i++) {
        const a = random() * tau;
        const size = (0.019 + random() ** 4 * 0.08) * (kuiper ? 0.94 : 1) * (compact ? 1.48 : 1);
        rock.position.set(
          ...polar(r + random() * width, a, scatter() * depth * (kuiper ? 1.55 : 0.64)),
        );
        rock.rotation.set(random() * tau, a, random() * tau);
        rock.scale.setScalar(size);
        rock.updateMatrix();
        instances.setMatrixAt(i, rock.matrix);
        const tint = new T.Color(color);
        if (kuiper) tint.lerp(new T.Color(0xd2ad8c), random() ** 2);
        instances.setColorAt(i, tint.multiplyScalar(0.22 + random() ** 2 * 0.9));
      }
      swarm.add(instances);
    });
  }
  return swarm;
}
export function solar(state, select) {
  const radii = [
    0, 3.9, 5.8, 7.7, 9.3, 13.5, 16.9, 19.6, 22.7, 25.3, 0, 11.1, 26.4, 10.43, 25.86, 27.16, 16,
  ];
  const sizes = [
    2.55, 0.58, 0.83, 1, 0.74, 2.68, 2.14, 1.55, 1.45, 0.52, 0, 0.42, 0.48, 0.34, 0.45, 0.49, 0.47,
  ];
  const angles = [
    0, 2.76, -0.74, 0.39, 3.75, 2.66, -0.32, 4.14, 0.62, 5.08, 0, 1.23, 2.44, 5.65, 1.8, 3.14, 0.39,
  ];
  // The comet exhibit switches the entire map to AU, preserving its focus,
  // inclination and the ordering of both apsides relative to the planets.
  const linear = state.comet;
  if (linear) {
    for (const b of bodies) {
      radii[b.id] = b.au;
      sizes[b.id] *= b.id < 5 ? 0.065 : b.id === 16 ? 0.088 : 0.38;
    }
    angles[16] = 0.015;
  }
  const nodes = {},
    paths = {},
    anchors = {},
    age = { value: 0 };
  let selected, hover, tails;
  const home = (aspect) =>
    linear
      ? vec(0.1, 0.94, 0.32)
          .normalize()
          .multiplyScalar(max(100, 114 / aspect))
      : vec(0, 0.54, 0.842).multiplyScalar(max(57, 80 / aspect));
  let cloud, shellLabel, boundary, windLabel;
  setup(
    home,
    (dt) => {
      const pointed = hover ?? hovered(Object.keys(paths).map((i) => nodes[i]))?.userData.id;
      const active = pointed ?? selected;
      for (const k of ['main', 'kuiper']) nodes[k].visible = anchors[k].visible = state[k];
      cloud.visible = shellLabel.visible = state.oort;
      windLabel.visible = boundary.visible = state.edge;
      showLabels(state.labels);
      if (!state.play) dt = 0;
      age.value += dt * state.speed;
      nodes.main.rotation.y += dt * 0.019 * state.speed;
      nodes.kuiper.rotation.y += dt * 0.001 * state.speed;
      for (const { period, id } of bodies) {
        if (period) angles[id] += ((id === 16 ? 1 : -1) * dt * state.speed * 0.057) / period;
        const obj = nodes[id];
        if (!obj) continue;
        obj.visible =
          id === 0 || (id <= 8 ? state.planets : id === 16 ? state.comet : state.dwarfs);
        obj.userData.priority = id === selected ? 5 : id === 0 ? 4 : id <= 8 ? 3 : 1;
        if (id) {
          const path = paths[id];
          path.visible = state.orbits && obj.visible;
          path.material.opacity =
            id === active
              ? 0.94
              : id === 16
                ? 0.65
                : active != null
                  ? 0.075
                  : id <= 8
                    ? 0.117
                    : 0.069;
          path.material.color.set(id === active ? 0xffdc94 : id === 16 ? 0x73ddff : 0x97b2d4);
        }
        obj.spin.rotation.y += dt * 0.075;
        if (id === 16) {
          obj.position.set(...halleyPosition(eccentricAnomaly(angles[id])));
          const activity = 1 / (1 + 0.22 * obj.position.lengthSq());
          tails.quaternion.setFromUnitVectors(
            vec(7.72, 1.64, 0).normalize(),
            obj.position.clone().normalize(),
          );
          tails.scale.setScalar(0.13 + 0.56 * activity);
          for (const tail of tails.children)
            tail.material.uniforms.activity.value = activity * 0.38;
        } else obj.position.set(...polar(radii[id], angles[id]));
        if (id) obj.sun.copy(obj.position).negate().normalize();
      }
    },
    { overview: true },
  );
  world.userData.reset = () => (selected = undefined);
  world.position.z = -5;
  world.add(new T.PointLight(0xffeed3, 3.6, 0, 0));
  boundary = heliopause(world, linear ? 65 : 31.2);
  windLabel = group(world);
  windLabel.position.set(20, 20.5, 1);
  if (linear) windLabel.position.multiplyScalar(2);
  label(windLabel, tr('太阳风层顶'), null, -22).className = 'arm';
  shellLabel = group(world);
  shellLabel.position.set(-23, 24, 1);
  if (linear) shellLabel.position.multiplyScalar(2);
  label(shellLabel, tr('奥尔特云 · 假想球壳'), null, -26).className = 'arm';
  nodes.main = belt(linear ? 2.2 : 10.05, linear ? 1 : 2.1, linear ? 220 : 2650, 0xab896c);
  nodes.kuiper = belt(linear ? 30 : 23.5, linear ? 20 : 4.1, 4400, 0x6690b0);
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
  if (linear) cloud.scale.setScalar(2);
  function addBodies() {
    for (const { id, name } of bodies) {
      if (nodes[id] || id === 10 || (id === 16 ? !linear : id > 8 && !state.dwarfs)) continue;
      const node = (nodes[id] = globe(world, id, sizes[id], true));
      const position =
        id === 16 ? halleyPosition(eccentricAnomaly(angles[id])) : polar(radii[id], angles[id]);
      node.position.set(...position);
      if (id) node.sun.copy(node.position).negate().normalize();
      if (id) node.spin.material.uniforms.fill.value = 0.052;
      node.userData.id = id;
      if (id === 16) {
        paths[id] = line(
          world,
          Array.from({ length: 501 }, (_, i) => vec(...halleyPosition((tau * i) / 500))),
        );
        tails = group(node);
        cometTails(tails, age, false);
      } else if (id) paths[id] = orbit(world, radii[id]);
      const el = label(node, name, () => select(id), [2, 4, 7, 9].includes(id) ? -23 : 23);
      el.onpointerenter = () => (hover = id);
      el.onpointerleave = () => (hover = undefined);
    }
  }
  addBodies();
  for (const [k, a, r, title] of [
    ['main', 2, 11, tr('主小行星带')],
    ['kuiper', 3.58, 25, tr('柯伊伯带')],
  ]) {
    const anchor = (anchors[k] = group(world));
    anchor.position.set(...polar(linear ? (k === 'main' ? 2.7 : 38) : r, a));
    label(anchor, title, () => select(k), -28).className = 'belt';
    onPick(nodes[k], () => select(k));
  }
  return (id) => {
    if (id === 'layers') return addBodies();
    if (id === 'perihelion' || id === 'aphelion') {
      const near = id === 'perihelion';
      angles[16] = near ? 0 : Math.PI;
      state.play = false;
      selected = 16;
      return near
        ? focus(nodes[0], max(2.9, 3.2 / camera.aspect), vec(0, 1, 0.3))
        : focus(nodes[16], max(25, 25 / camera.aspect), vec(0.1, 1, 0.25));
    }
    selected = id;
    const n = nodes[id];
    if (id === 'oort' || id === 'edge')
      return focus(
        world,
        state.oort || state.edge
          ? max(128, 128 / camera.aspect) * (linear ? 2 : 1)
          : home(camera.aspect).length(),
        home(camera.aspect),
      );

    if (!n.radius) return focus(anchors[id], id === 'main' ? 14 : 23, vec(0.08, 0.67, 1));
    sharpen(n);
    if (id === 16) n.position.set(...halleyPosition(eccentricAnomaly(angles[id])));
    focus(
      n,
      (n.radius * (id === 16 ? 31 : id === 6 ? 7.8 : id === 7 ? 6.6 : 4.65)) /
        Math.min(camera.aspect, 1),
      vec(0, id === 6 ? -0.32 : 0.11, 1).addScaledVector(n.sun, 0.46),
    );
  };
}
export function cometTails(nucleus, age, close) {
  for (const dust of [false, true]) {
    const geo = new T.BufferGeometry();
    const seeds = [],
      grain = [];
    for (let i = 0; i < 8200; i++) {
      seeds.push(random(), scatter(), scatter());
      grain.push(random());
    }
    geo.setAttribute('position', new T.Float32BufferAttribute(seeds, 3));
    geo.setAttribute('grain', new T.Float32BufferAttribute(grain, 1));
    const tail = new T.Points(geo, tailMaterial(dust, age));
    tail.frustumCulled = false;
    tail.onBeforeRender = (renderer) => {
      tail.material.uniforms.pixels.value =
        (renderer.domElement.height * tail.matrixWorld.getMaxScaleOnAxis()) / 2;
    };
    nucleus.add(tail);
    if (!close) continue;
    const anchor = group(nucleus);
    anchor.position.set(4.95, dust ? -1.22 : 1.05, 0);
    label(anchor, dust ? tr('尘埃尾') : tr('离子尾'), null, dust ? 40 : -36).className = dust
      ? 'belt'
      : 'arm';
  }
}
// The heliopause is schematic. Compress its upwind side and extend the
// downwind side, keeping the same boundary in the overview and wind exhibit.
export function heliopause(parent, radius) {
  const bubble = mesh(
    parent,
    new T.SphereGeometry(radius, 96, 48),
    new T.ShaderMaterial({
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
      varying float rim,wind;
      void main(){
        vec3 p=position;
        p.x*=1.13-.21*normal.x;
        vec4 v=modelViewMatrix*vec4(p,1.);
        rim=1.-abs(dot(normalize(normalMatrix*normal),normalize(-v.xyz)));
        wind=.68+.3*normal.x;
        gl_Position=projectionMatrix*v;
      }`,
      fragmentShader: `
      varying float rim,wind;
      void main(){
        gl_FragColor=vec4(.09,.47,.96,wind*(.011+.39*pow(rim,4.)));
      }`,
    }),
  );
  return bubble;
}
