import * as T from 'three';
import { mesh, group, vec, label, focus, tau } from './view.js';
export { graphite, silver, white, gold, metal, part, box, rod, mark };
const graphite = 0x293143,
  silver = 0xbcc9da,
  white = 0xf7f6ef,
  gold = 0xffba46;
const metal = (color, metalness = 0.47, roughness = 0.39) =>
  new T.MeshStandardMaterial({ color, metalness, roughness, side: T.DoubleSide });
function part(parent, geometry, color, position) {
  const p = mesh(parent, geometry, color.isMaterial ? color : metal(color));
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
  const el = label(point, name, () => focus(point, distance), offset);
  el.className = 'arm';
  return el;
}

export const sides = [-1, 1];
export function mount(parent, x = 0, y = 0, z = 0, name = '') {
  const g = group(parent);
  g.position.set(x, y, z);
  g.name = name;
  return g;
}
export function cylinder(parent, color, top, bottom, h, x, y, z, n = 48) {
  return part(parent, new T.CylinderGeometry(top, bottom, h, n), color, [x, y, z]);
}
export function ring(parent, color, r, t, x, y, z) {
  return part(parent, new T.TorusGeometry(r, t, 8, 64), color, [x, y, z]);
}
// Crumpled thermal blanket. Fixed facets catch highlights even when the craft turns.
export function foil(color = gold) {
  const m = metal(color, 0.56, 0.32);
  m.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 blanket;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nblanket=position;',
      );
    shader.fragmentShader =
      'varying vec3 blanket;\n' +
      shader.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        `
      #include <normal_fragment_maps>
      vec2 p = vec2(dot(blanket,vec3(1.,.31,.57)),dot(blanket,vec3(-.47,1.,.91)));
      vec2 folds = sin(p*47.+sin(p.yx*32.)*2.) + .45*cos(p.yx*107.);
      normal = normalize(normal + vec3(folds,0.)*.135);
    `,
      );
  };
  return m;
}
export function grid(parent, points, color, opacity = 1) {
  const segments = new T.LineSegments(
    new T.BufferGeometry().setFromPoints(points),
    new T.LineBasicMaterial({ color, transparent: opacity < 1, opacity }),
  );
  parent.add(segments);
  return segments;
}
// Solar blankets are drawn on both faces, with busbars and thin cell seams.
export function panel(parent, w, h, x, y, z, copper = false) {
  const g = mount(parent, x, y, z, 'solar-panel'),
    t = Math.min(w, h) * 0.022;
  const cells = box(g, copper ? 0x9e4921 : 0x123e93, [w, h, t], 0, 0, 0);
  cells.material.metalness = 0.28;
  cells.material.roughness = 0.49;
  const seams = [];
  const nx = Math.min(64, Math.ceil(w / t / 6)),
    ny = Math.min(64, Math.ceil(h / t / 6));
  for (const s of sides) {
    const d = t * 0.55;
    for (let i = 1; i < nx; i++) {
      const a = w * (i / nx - 0.5);
      seams.push(vec(a, -h / 2, s * d), vec(a, h / 2, s * d));
    }
    for (let i = 1; i < ny; i++) {
      const a = h * (i / ny - 0.5);
      seams.push(vec(-w / 2, a, s * d), vec(w / 2, a, s * d));
    }
    box(g, gold, [t, h, 1.3 * t], (s * w) / 2, 0, 0);
    box(g, silver, [w, t, 1.3 * t], 0, (s * h) / 2, 0);
  }
  grid(g, seams, copper ? 0xffc478 : 0x8fbcfa, 0.38);
  return g;
}
// Parabolic antenna opening along the local +Z axis.
export function antenna(parent, diameter, x, y, z) {
  const g = mount(parent, x, y, z, 'high-gain-dish');
  g.scale.setScalar(diameter / 2);
  const curve = Array.from({ length: 25 }, (_, i) => new T.Vector2(i / 24, 0.24 * (i / 24) ** 2));
  part(g, new T.LatheGeometry(curve, 64), metal(white, 0.15), [0, 0, 0]).rotation.x = tau / 4;
  ring(g, silver, 1, 0.02, 0, 0, 0.24);
  rod(g, graphite, 0.15, [0, 0, -0.26], [0, 0, 0]);
  for (let i = 0; i < 4; i++) {
    const a = (tau * i) / 4 + 0.5;
    rod(g, graphite, 0.014, [0.86 * Math.cos(a), 0.86 * Math.sin(a), 0.18], [0, 0, 0.57]);
  }
  rod(g, gold, 0.09, [0, 0, 0.48], [0, 0, 0.64]);
  return g;
}
