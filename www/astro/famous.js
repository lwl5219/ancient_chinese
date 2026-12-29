import { tr } from './i18n.js';
import * as T from 'three';
import { famousStars, scales, systems, constellations } from './data.js';
import { gasMap, glowMap } from './textures.js';
import {
  world,
  globe,
  line,
  glow,
  setup,
  group,
  mesh,
  vec,
  orbit,
  label,
  focus,
  motes,
  limitZoom,
  camera,
} from './view.js';

const types = {
  alphaA: 0,
  alphaB: 'orange',
  proxima: 'red',
  proximaB: 'proximaB',
  siriusA: 'blue',
  siriusB: 'blue',
  betelgeuse: 'supergiant',
  stephenson218: 'supergiant',
  sun: 0,
  earth: 3,
  jupiter: 5,
  arcturus: 'orange',
};

// The two binaries use a common accelerated clock. The distant Proxima
// subsystem has its own time and distance scales so its orbit stays legible.
export function famous(mode, state, select = () => {}) {
  const comparing = mode === 'compare';
  const members = comparing ? scales[state.level] : systems[mode].members;
  const nodes = {};
  const fit = (height, width) => Math.max(height, width / camera.aspect);
  const aim = (key) => {
    const node = nodes[key];
    focus(node, node.radius * fit(5.6, 5.6));
    select(key);
  };
  const add = (key, radius, parent = world) => {
    const node = (nodes[key] = globe(parent, types[key], radius));
    label(node, famousStars[key].name, () => aim(key), -30);
    return node;
  };
  let move;
  setup(
    () => {
      if (comparing) return vec(0, 0, fit(9, 12.5));
      if (mode === 'betelgeuse')
        return vec(0, 0.86, 0.51).normalize().multiplyScalar(fit(12.6, 13.5));
      return vec(0, 0.59, 0.81)
        .normalize()
        .multiplyScalar(mode === 'alpha' ? fit(10.6, 14.2) : fit(8, 10.8));
    },
    (dt) => {
      if (!state.play) return;
      move?.(dt);
      for (const node of Object.values(nodes)) node.spin.rotation.y += dt * 0.085;
    },
  );
  if (comparing) {
    // One shared conversion factor and depth per step, including tiny Earth.
    const unit = 1.94 / famousStars[members.at(-1)].radius;
    const gap = 1.14;
    const radii = members.map((key) => unit * famousStars[key].radius);
    let x = -radii.reduce((a, b) => a + b) - (gap * (members.length - 1)) / 2;
    members.forEach((key, i) => {
      const r = radii[i];
      add(key, r).position.x = x + r;
      x += 2 * r + gap;
    });
  } else if (mode === 'betelgeuse') {
    const star = add('betelgeuse', 2.33);
    limitZoom(2.72);
    motes(
      star,
      3250,
      () => {
        const p = vec()
          .randomDirection()
          .multiplyScalar(2.34 + Math.random() ** 2 * 1.08);
        return [...p.toArray(), 0xff692c, 0.28 + Math.random() * 0.48, 0.17];
      },
      gasMap(),
    );
    const guides = [];
    for (const [name, au, color, angle] of [
      [tr('地球'), 1, 0x76ecff, 0.34],
      [tr('火星'), 1.52, 0xffbd87, 2.78],
      [tr('木星'), 5.2, 0xffedb1, 5.5],
    ]) {
      const radius = (star.radius * au * 149600000) / famousStars.betelgeuse.radius;
      const ring = orbit(world, radius, color, 1);
      ring.renderOrder = 3;
      ring.material.depthTest = false;
      const marker = group(world);
      marker.userData.overlay = true;
      marker.position.set(radius * Math.cos(angle), 0, radius * Math.sin(angle));
      label(marker, name + ' · ' + au + ' AU', null, au < 2 ? 58 : -28).className = 'hotspot';
      guides.push(ring, marker);
    }
    const showGuides = () => {
      for (const guide of guides) guide.visible = state.guides;
    };
    showGuides();
    // Guide visibility must remain interactive while paused.
    return { aim, guides: showGuides };
  } else {
    const alpha = mode === 'alpha';
    const binary = group(world);
    if (alpha) binary.position.x = -2.13;
    const [a, b] = members;
    const primary = add(a, alpha ? 0.81 : 1.08, binary);
    const secondary = add(b, alpha ? 0.57 : 0.19, binary);
    const r1 = alpha ? 1.09 : 1.03,
      r2 = alpha ? 1.32 : 2.08;
    orbit(binary, r1, 0xffd597, 0.42);
    orbit(binary, r2, 0x9bcaff, 0.46);
    let planet, companion;
    if (alpha) {
      companion = group(world);
      companion.position.set(2.43, -0.15, 0.37);
      companion.rotation.x = 0.28;
      add('proxima', 0.39, companion);
      planet = add('proximaB', 0.142, companion);
      const zone = mesh(
        companion,
        new T.RingGeometry(1.04, 1.61, 160),
        new T.ShaderMaterial({
          side: T.DoubleSide,
          transparent: true,
          forceSinglePass: true,
          depthWrite: false,
          vertexShader: `
            varying vec2 point;
            varying float distanceToEye;
            void main(){
              point=position.xy;
              vec4 v=modelViewMatrix*vec4(position,1.);
              distanceToEye=length(v.xyz);
              gl_Position=projectionMatrix*v;
            }`,
          fragmentShader: `
            varying vec2 point;
            varying float distanceToEye;
            void main(){
              float edge=abs(length(point)-1.325);
              float fade=smoothstep(1.3,4.,distanceToEye);
              gl_FragColor=vec4(.066,.91,.53,.21*fade*(1.-smoothstep(.12,.285,edge)));
            }`,
        }),
      );
      zone.rotation.x = -Math.PI / 2;
      orbit(companion, 1.3, 0xa2ffce, 0.6);
      const mark = group(companion);
      mark.position.z = -1.52;
      label(mark, tr('宜居带'), null, -24).className = 'arm';
    }
    let years = 0,
      angle = 0.58;
    move = (dt) => {
      years += dt * 2.1;
      const phase = 0.24 + (years * 2 * Math.PI) / systems[mode].period;
      const x = Math.cos(phase),
        z = Math.sin(phase);
      primary.position.set(-r1 * x, 0, -r1 * z);
      secondary.position.set(r2 * x, 0, r2 * z);
      if (planet) {
        angle -= dt * 0.55;
        planet.position.set(1.3 * Math.cos(angle), 0, 1.3 * Math.sin(angle));
        planet.sun.copy(planet.position).negate().applyQuaternion(companion.quaternion).normalize();
      }
    };
    move(0);
  }
  return { aim };
}

// The sky chart is a tangent-plane projection. In depth mode each point
// lies on its sight line at its catalog distance from the observer.
export function constellation(key, state = {}, select) {
  const chart = constellations[key],
    far = Math.max(...chart.stars.map((s) => s.distance));
  const yCenter = key === 'dipper' ? 0.9 : 0;
  const rays = [],
    nodes = [],
    lines = [],
    captions = [];
  let depth = 0;
  setup(
    (aspect) => vec(0, 0, Math.max(10.3, 10 / aspect)),
    (dt, t) => {
      depth = T.MathUtils.damp(depth, +!!state.depth, 6, dt);
      root.rotation.y = -1.09 * depth;
      earth.visible = depth > 0.06;
      nodes.forEach((n, i) => {
        n.position.lerpVectors(rays[i].flat, rays[i].deep, depth);
        n.scale.setScalar((1 - 0.47 * depth) * (1 + 0.05 * Math.sin(t * 2 + i)));
        const s = chart.stars[i];
        const title = s.name + (state.depth ? ' · ' + s.distance + tr(' 光年') : '');
        if (captions[i].textContent !== title) captions[i].textContent = title;
      });
      lines.forEach(({ path, stroke, dash }) => {
        const attr = stroke.geometry.attributes.position;
        path.forEach((id, i) => attr.setXYZ(i, ...nodes[id].position.toArray()));
        attr.needsUpdate = true;
        if (dash) stroke.computeLineDistances();
      });
    },
  );
  const root = group(world);
  const earth = globe(root, 3, key === 'summer' ? 0.014 : 0.083);
  earth.position.z = 2.77;
  label(earth, tr('地球'), null, 30);
  chart.stars.forEach((star, i) => {
    const { x, y, distance, color, name } = star;
    const flat = vec(x, y - yCenter, 0);
    const deep = vec(x, y - yCenter, -(key === 'dipper' ? 7 : 16))
      .normalize()
      .multiplyScalar((distance * 5.54) / far)
      .add(earth.position);
    rays.push({ flat, deep });
    const node = group(root);
    node.userData.overlay = true;
    nodes.push(node);
    const action = select ? () => select(i) : null;
    const size = [tr('参宿四'), tr('参宿七'), tr('北极星'), tr('织女星')].includes(name) ? 0.093 : 0.062;
    mesh(
      node,
      new T.SphereGeometry(size, 18, 12),
      new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(4) }),
    );
    glow(node, color, size * 13, 1.3);
    glow(node, color, size * 4, 2.6);
    if (name === 'M42') {
      motes(
        node,
        1650,
        () => {
          const p = vec()
            .randomDirection()
            .multiplyScalar(0.47 * Math.random());
          return [
            p.x,
            p.y * 0.72 + 0.11 * Math.cos(7 * p.x),
            p.z,
            Math.random() < 0.6 ? 0xff539c : 0x60beff,
            0.23,
            0.06,
          ];
        },
        gasMap(),
      );
      motes(
        node,
        155,
        () => [
          ...vec()
            .randomDirection()
            .multiplyScalar(0.36 * Math.random())
            .toArray(),
          0xfad5ff,
          0.04,
          0.85,
        ],
        glowMap(),
      );
    }
    captions.push(label(node, name, action, i % 2 ? -22 : 23));
  });
  function connect(path, dash = false) {
    const stroke = line(
      root,
      path.map(() => vec()),
      0x96ceff,
      0.68,
    );
    stroke.frustumCulled = false;
    if (dash) {
      stroke.material.dispose();
      stroke.material = new T.LineDashedMaterial({
        color: 0xffd88c,
        dashSize: 0.112,
        gapSize: 0.08,
      });
    }
    lines.push({ stroke, path, dash });
  }
  chart.paths.forEach((p) => connect(p));
  if (key === 'dipper') connect([0, 7], true);
}
