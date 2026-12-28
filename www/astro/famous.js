import * as T from 'three';
import { famousStars, scales, systems } from './data.js';
import { gasMap } from './textures.js';
import {
  world,
  globe,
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
      ['地球', 1, 0x76ecff, 0.34],
      ['火星', 1.52, 0xffbd87, 2.78],
      ['木星', 5.2, 0xffedb1, 5.5],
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
      label(mark, '宜居带', null, -24).className = 'arm';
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
