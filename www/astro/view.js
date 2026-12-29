import { shapes } from './assets.js';
import * as T from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { surface, geometry, glowMap, ready, beginScene, endFrame } from './textures.js';
import { planet, star, atmosphere, weather, rings, halo } from './materials.js';
import { EffectComposer } from './vendor/postprocessing/EffectComposer.js';
import { RenderPass } from './vendor/postprocessing/RenderPass.js';
import { OutputPass } from './vendor/postprocessing/OutputPass.js';
import { UnrealBloomPass } from './vendor/postprocessing/UnrealBloomPass.js';
import { bodies } from './data.js';

export const tau = Math.PI * 2,
  rad = tau / 360;
export const vec = (...p) => new T.Vector3(...p);
export function group(parent) {
  const node = new T.Group();
  parent.add(node);
  return node;
}
export function mesh(parent, geometry, material) {
  const m = new T.Mesh(geometry, material);
  parent.add(m);
  return m;
}
export function glow(parent, color, size, opacity = 1) {
  const sprite = new T.Sprite(
    new T.SpriteMaterial({
      map: glowMap(),
      color,
      transparent: true,
      opacity,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  sprite.scale.set(size, size, 1);
  parent.add(sprite);
  return sprite;
}
export function line(parent, points, color = 0xaccdf4, opacity = 0.5) {
  const l = new T.Line(
    new T.BufferGeometry().setFromPoints(points),
    new T.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false }),
  );
  parent.add(l);
  return l;
}
export function orbit(parent, r, color, opacity) {
  return line(
    parent,
    Array.from({ length: 201 }, (_, i) =>
      vec(r * Math.cos((tau * i) / 200), 0, r * Math.sin((tau * i) / 200)),
    ),
    color,
    opacity,
  );
}
export function particles(parent, count, generate, size, opacity, additive = false) {
  const positions = [],
    colors = [];
  for (let i = 0; i < count; i++) {
    const [x, y, z, color] = generate(i);
    positions.push(x, y, z);
    colors.push(...new T.Color(color).toArray());
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  const points = new T.Points(
    geometry,
    new T.PointsMaterial({
      vertexColors: true,
      map: glowMap(!additive),
      size,
      transparent: true,
      opacity,
      depthWrite: false,
      alphaTest: 0.005,
      blending: additive ? T.AdditiveBlending : T.NormalBlending,
    }),
  );
  parent.add(points);
  return points;
}
export function model(parent, name, material, size = 1) {
  const object = mesh(parent, new T.BufferGeometry(), material);
  object.visible = false;
  object.scale.setScalar(size);
  geometry(name, (geo) => {
    object.geometry = geo;
    object.visible = true;
  });
  return object;
}
function corona(root, id, r) {
  // Back faces give a continuous radial profile right up to the limb.
  const extent = id === 'blue' ? 1.74 : 2.18;
  const light = mesh(root.spin, new T.SphereGeometry(r * extent, 96, 64), halo(id, extent));
  light.raycast = () => {};
  if (id === 'blue' || id === 'supergiant') return;
  // Bundles of plasma follow a few arched magnetic loops.
  for (const [angle, height, depth] of [
    [0.61, 0.13, 0.23],
    [2.46, 0.088, 0.33],
    [4.36, 0.06, 0.13],
    [5.91, 0.046, -0.12],
    [3.6, 0.11, -0.49],
    [1.44, 0.16, -0.82],
  ]) {
    const axis = vec(depth, Math.sin(angle), -Math.cos(angle)).normalize();
    const tangent = vec(0, Math.cos(angle), Math.sin(angle));
    for (let i = 0; i < 7; i++) {
      const points = Array.from({ length: 33 }, (_, j) => {
        const u = (Math.PI * j) / 32;
        const h = height * (0.68 + i * 0.055 + 0.023 * Math.sin(8 * u + i));
        return axis
          .clone()
          .multiplyScalar(0.99 + h * Math.sin(u))
          .addScaledVector(tangent, (h * 0.72 + 0.014 * Math.sin(u)) * Math.cos(u))
          .multiplyScalar(r);
      });
      const arc = line(root.spin, points, 0xff661c, i === 5 ? 0.88 : 0.32);
      arc.material.blending = T.AdditiveBlending;
    }
  }
}
export function globe(parent, id, r, preview = false) {
  const root = group(parent),
    tilted = group(root);
  root.bodyId = id;
  root.tilted = tilted;
  tilted.rotation.z = -(bodies[id]?.tilt ?? 0) * rad;
  const sun = (root.sun = vec(-0.84, 0.37, 0.58).normalize());
  if (id === 3) sun.set(-1, 0.25, 0.24).normalize();
  if (id === 6)
    sun
      .set(-0.85, 0.32, 0.48)
      .applyAxisAngle(vec(0, 0, 1), tilted.rotation.z)
      .normalize();
  const luminous = [0, 'red', 'blue', 'orange', 'supergiant'].includes(id);
  const material = luminous
    ? star(id)
    : id === 'dark'
      ? new T.MeshBasicMaterial({ color: 0x130d19 })
      : planet(id, sun);
  const globeMesh = (radius, m) =>
    mesh(tilted, new T.SphereGeometry(radius, preview ? 72 : 144, preview ? 48 : 96), m);
  const sphere = (root.spin = shapes[id]
    ? model(tilted, shapes[id], material, r)
    : globeMesh(r, material));
  sphere.rotation.y =
    { 3: -2.55, 4: -1.62, 5: -0.85, 9: -1.6, 11: -2.98, 13: 0, 14: 0.26, 16: 0 }[id] ?? -1.57;
  root.radius = r;
  if (id === 3) {
    root.clouds = globeMesh(r * 1.005, weather(sun));
    root.clouds.rotation.y = sphere.rotation.y;
  }
  if (id === 6) {
    model(tilted, 'rings', rings(sun), r);
    root.ringRadius = r * 2.3;
  }
  if (id === 14) {
    root.ringRadius = r * 2.18;
    const band = mesh(
      tilted,
      new T.RingGeometry(r * 2.11, root.ringRadius, 192),
      new T.MeshBasicMaterial({
        color: 0xb3cedd,
        side: T.DoubleSide,
        transparent: true,
        opacity: 0.36,
        depthWrite: false,
      }),
    );
    band.rotation.x = Math.PI / 2;
    for (const k of [2.115, 2.14, 2.17]) orbit(tilted, r * k, 0xe1f7ff, 0.47);
  }
  if (id === 7) {
    tilted.rotation.order = 'YZX';
    tilted.rotation.y = -0.34;
    root.ringRadius = r * 1.94;
    for (const k of [1.51, 1.57, 1.8, 1.92, 1.94]) orbit(tilted, r * k, 0xc3f5ff, 0.23);
  }
  const rim = {
    2: 0xffc277,
    3: 0x419dff,
    4: 0xff7534,
    5: 0xffdeba,
    6: 0xffdaac,
    7: 0x74edff,
    8: 0x327aff,
    dark: 0x6784bc,
    titan: 0xff9239,
  }[id];
  if (rim) {
    const extent = id === 3 ? 1.064 : id === 'titan' ? 1.09 : 1.02;
    const strength = id === 3 ? 1.6 : id === 'titan' ? 1.1 : id === 'dark' ? 0.55 : 0.16;
    root.air = globeMesh(r * extent, atmosphere(sun, rim, strength, extent, id === 3));
    root.air.renderOrder = 1;
  }
  if (luminous) corona(root, id, r);
  return root;
}

const canvas = document.querySelector('#sky'),
  frame = canvas.parentElement;
const ctx = canvas.getContext('webgl2');
const debug = ctx?.getExtension('WEBGL_debug_renderer_info');
const forceHigh = new URLSearchParams(location.search).get('quality') === 'high';
const software = /SwiftShader|llvmpipe|softpipe|software/i.test(
  debug && ctx.getParameter(debug.UNMASKED_RENDERER_WEBGL),
);
export const compact = software && !forceHigh;
export const available = !!ctx;
const renderer = ctx && new T.WebGLRenderer({ canvas, context: ctx });
export const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(40, 1, 0.005, 1500);
let composer, bloom;
if (renderer) {
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  const hdr = ctx.getExtension('EXT_color_buffer_float');
  const target = new T.WebGLRenderTarget(1, 1, {
    type: hdr ? T.HalfFloatType : T.UnsignedByteType,
    samples: compact ? 0 : Math.min(4, ctx.getParameter(ctx.MAX_SAMPLES)),
  });
  composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  bloom = new UnrealBloomPass(new T.Vector2(64, 64), 0.32, 0.52, 1.115);
  if (hdr) composer.addPass(bloom);
  composer.addPass(new OutputPass());
} else {
  document.querySelector('#fallback').hidden = false;
  frame.classList.add('unavailable');
}
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const controls = new OrbitControls(camera, canvas);
controls.touches.ONE = T.TOUCH.ROTATE;
controls.touches.TWO = T.TOUCH.DOLLY_PAN;
controls.enableDamping = true;
controls.dampingFactor = 0.12;
controls.zoomSpeed = 1.4;
const ambient = new T.AmbientLight(0xffffff, 1.3),
  key = new T.DirectionalLight(0xfff4e7, 2.45);
const sky = group(scene);
const backdrop = mesh(
  sky,
  new T.SphereGeometry(650, 64, 32),
  new T.ShaderMaterial({
    uniforms: { sky: { value: null } },
    side: T.BackSide,
    depthWrite: false,
    vertexShader: `varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 st;uniform sampler2D sky;void main(){
    vec3 field=textureLod(sky,st,4.15).rgb;
    gl_FragColor=vec4(vec3(.007,.009,.014)+min(field*.14,vec3(.012)),1.);
  }`,
  }),
);
backdrop.scale.x = -1;
backdrop.rotation.set(0.15, 1.3, 0.49);
backdrop.renderOrder = -200;
scene.background = new T.Color(0x070b13);

for (let k = 0; k < 3; k++) {
  const stars = particles(
    sky,
    8500 / (k + 1),
    () => [
      ...vec().randomDirection().multiplyScalar(420).toArray(),
      Math.random() < 0.25 ? 0xffdbab : 0xdbeaff,
    ],
    k === 0 ? 1.12 : k * 0.91 + 1.2,
    0.49,
    k !== 0,
  );
  // Always composite distant starlight before translucent effects, including
  // the opaque center of the black hole's image plane.
  stars.renderOrder = -100;
  stars.material.sizeAttenuation = false;
}
scene.add(key, ambient, camera);
export let world;
let markers = [],
  targets = [],
  update,
  fly,
  home,
  follow,
  labels = true,
  clock = 0;
const overlay = document.querySelector('#labels');
export function onPick(node, action) {
  targets.push({ node, action });
}
export function label(node, text, action, offset = 0) {
  const el = document.createElement(action ? 'button' : 'span');
  el.textContent = text;
  if (action) {
    el.onclick = action;
    onPick(node, action);
  }
  overlay.append(el);
  const leader = document.createElement('i');
  overlay.append(leader);
  markers.push({ el, node, offset, leader });
  return el;
}
export function showLabels(on) {
  labels = on;
}
let resolution = 1,
  frames = 0,
  slow = 0;
function sizeBuffers(w, h) {
  const ratio = compact ? (w < 600 ? 0.98 : 0.8) : Math.min(2, devicePixelRatio) * resolution;
  renderer.setPixelRatio(ratio);
  renderer.setSize(w, h, false);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(w, h);
  if (compact) bloom.setSize(Math.floor(canvas.width * 0.43), Math.floor(canvas.height * 0.43));
}
// Wait for assets and shader warm-up. Ignore isolated stalls and background tabs.
// Reduce only pixel cost, without moving the camera or rebuilding the scene.
function measureFrame(ms) {
  if (software || forceHigh || resolution <= 0.64 || !ready() || ms > 500) return;
  if (++frames <= 24) return;
  if (ms > 38) slow++;
  if (frames < 84) return;
  if (slow >= 45) {
    resolution = resolution === 1 ? 0.8 : 0.64;
    sizeBuffers(frame.clientWidth, frame.clientHeight);
  }
  frames = slow = 0;
}
function resize() {
  if (!renderer || !frame.clientWidth) return;
  const w = frame.clientWidth,
    h = frame.clientHeight;
  sizeBuffers(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  if (home && !follow) reset(false);
  else follow?.node.refit?.();
}
new ResizeObserver(resize).observe(frame);
export function setup(position, animate, { solar = false, overview = false } = {}) {
  if (world) {
    world.traverse((n) => {
      if (n.isInstancedMesh) n.dispose();
      n.geometry?.dispose();
      for (const m of [n.material].flat()) m?.dispose();
    });
    scene.remove(world);
  }
  beginScene(overview);
  backdrop.material.uniforms.sky.value = surface('sky');
  world = group(scene);
  labels = true;
  overlay.replaceChildren();
  markers = [];
  targets = [];
  follow = fly = null;
  ambient.intensity = solar ? 0.095 : 0.38;
  key.intensity = solar ? 0 : 3.65;
  key.position.set(-6, 4, 1.8);
  home = position;
  update = animate;
  clock = frames = slow = 0;
  resolution = 1;
  resize();
}
export function reset(ease = true) {
  const start = camera.position.clone(),
    from = controls.target.clone();
  fly = follow = null;
  world.userData.reset?.();
  controls.enableDamping = false;
  controls.reset();
  controls.enableDamping = true;
  controls.target.set(0, 0, 0);
  const pos = typeof home === 'function' ? home(camera.aspect) : home;
  camera.position.copy(pos);
  controls.minDistance = world.minDistance ?? 0.008;
  controls.maxDistance = pos.length() * 6;
  if (ease && !reduced.matches) {
    camera.position.copy(start);
    controls.target.copy(from);
    const origin = new T.Object3D();
    focus(origin, pos.length(), pos.clone());
    fly.reset = true;
    controls.minDistance = world.minDistance ?? 0.008;
  }
  controls.update();
}
export function limitZoom(minimum) {
  world.minDistance = controls.minDistance = minimum;
}
export function zoom(factor) {
  interruptFlight();
  camera.position.sub(controls.target).multiplyScalar(factor).add(controls.target);
  controls.update();
}
// Express the old framing in body radii before changing the scale of the world.
// Rebuild at the same apparent size and viewing angle, then ease to the new home.
export function matchBody(id) {
  if (id == null) return;
  const old = world?.getObjectByProperty('bodyId', id);
  if (!old || reduced.matches || !renderer) return;
  const offset = camera.position.clone().sub(controls.target);
  const distance = T.MathUtils.clamp(offset.length() / old.radius, 1.4, 24);
  const pan = controls.target.clone().sub(old.getWorldPosition(vec())).divideScalar(old.radius);
  return () => {
    const body = world.getObjectByProperty('bodyId', id);
    if (!body) return;
    body.getWorldPosition(controls.target);
    if (pan.length() < 2) controls.target.addScaledVector(pan, body.radius);
    camera.position.copy(controls.target).add(offset.setLength(distance * body.radius));
    reset();
  };
}
export function focus(node, distance, direction) {
  const dest = node.getWorldPosition(vec());
  const start = camera.position.clone().sub(controls.target);
  const dir = (direction || start.clone()).normalize();
  const from = controls.target.clone();
  // Drain residual orbit damping without applying it to the flight.
  controls.enableDamping = false;
  controls.update();
  controls.enableDamping = true;
  controls.target.copy(from);
  camera.position.copy(from).add(start);
  controls.minDistance = (node.radius || 0.008) * 1.15;
  follow = { node, last: dest };
  if (reduced.matches) {
    fly = null;
    controls.target.copy(dest);
    camera.position.copy(dest).addScaledVector(dir, distance);
    controls.update();
    return;
  }
  fly = {
    distance,
    start,
    from,
    lift: start.y < 0 ? -0.55 : 0.55,
    turn: new T.Quaternion().setFromUnitVectors(start.clone().normalize(), dir),
    time: performance.now(),
  };
}
function interruptFlight() {
  if (fly?.reset) follow = null;
  fly = null;
}
controls.addEventListener('start', interruptFlight);
// Solar hover only tests the body silhouettes, never thousands of belt rocks.
let pointer;
canvas.addEventListener('pointermove', (e) => {
  if (down && (e.pointerId !== down.id || moved(e))) down = null;
  pointer =
    e.buttons || e.pointerType === 'touch'
      ? null
      : new T.Vector2(
          (2 * e.offsetX) / canvas.clientWidth - 1,
          1 - (2 * e.offsetY) / canvas.clientHeight,
        );
});
canvas.addEventListener('pointerleave', () => (pointer = null));
export function hovered(nodes) {
  if (!pointer) return;
  const ray = new T.Raycaster();
  ray.setFromCamera(pointer, camera);
  return nodes.find(
    (n) => n.visible && ray.ray.intersectsSphere(new T.Sphere(n.getWorldPosition(vec()), n.radius)),
  );
}
let down;
canvas.addEventListener('pointerdown', (e) => {
  down =
    e.isPrimary && e.button === 0
      ? { id: e.pointerId, x: e.clientX, y: e.clientY, slop: e.pointerType === 'touch' ? 12 : 6 }
      : null;
});
function moved(e) {
  return Math.hypot(e.clientX - down.x, e.clientY - down.y) > down.slop;
}
canvas.addEventListener('pointercancel', () => (down = null));
canvas.addEventListener('pointerup', (e) => {
  const tap = down && down.id === e.pointerId && !moved(e);
  down = null;
  if (!tap) return;
  const box = canvas.getBoundingClientRect(),
    ray = new T.Raycaster();
  ray.setFromCamera(
    {
      x: ((e.clientX - box.left) / box.width) * 2 - 1,
      y: 1 - ((e.clientY - box.top) / box.height) * 2,
    },
    camera,
  );
  const candidates = targets.filter((t) => visibleNode(t.node));
  const hit = ray
    .intersectObjects(candidates.map((t) => t.node))
    .find((h) => h.object.isMesh || h.object.isPoints);
  if (hit) candidates.find((t) => t.node.getObjectById(hit.object.id))?.action();
});
// The apparent outline of an off-axis sphere extends farther on the side
// away from the screen center. Include that shift and the tilted outer ring.
function labelBounds(node, x, y, z, radius, w, h, ringBoxes) {
  const r = node.radius;
  const extent = (delta) => {
    const shift = (Math.abs(delta) * r * r) / (z * z - r * r);
    return Math.hypot(radius, (shift * z) / r) + shift;
  };
  let rx = extent(x - w / 2),
    ry = extent(y - h / 2);
  if (node.ringRadius) {
    // In close-ups reserve the projected sectors separately. A single
    // rectangle around the rings would hide Titan's label in empty sky.
    const edge = vec();
    const inner = vec();
    for (let i = 0; i < 48; i++) {
      const a = (i * tau) / 48;
      edge.set(Math.cos(a), 0, Math.sin(a)).multiplyScalar(node.ringRadius);
      if (ringBoxes)
        inner.copy(edge).multiplyScalar(0.5).applyMatrix4(node.tilted.matrixWorld).project(camera);
      edge.applyMatrix4(node.tilted.matrixWorld).project(camera);
      if (ringBoxes) {
        const pad = (0.07 * radius * node.ringRadius) / r;
        // Split the radial span to avoid reserving the corners of a
        // long, diagonal sector's bounding box.
        for (let j = 0; j < 3; j++) {
          const t = (j + 0.5) / 3;
          ringBoxes.push([
            ((1 + T.MathUtils.lerp(inner.x, edge.x, t)) * w) / 2,
            ((1 - T.MathUtils.lerp(inner.y, edge.y, t)) * h) / 2,
            (Math.abs(edge.x - inner.x) * w) / 12 + pad,
            (Math.abs(edge.y - inner.y) * h) / 12 + pad,
          ]);
        }
        continue;
      }
      rx = Math.max(rx, Math.abs(((1 + edge.x) * w) / 2 - x));
      ry = Math.max(ry, Math.abs(((1 - edge.y) * h) / 2 - y));
    }
  }
  return [rx, ry];
}
function visibleNode(node) {
  for (let n = node; n; n = n.parent) if (!n.visible) return false;
  return true;
}
function drawLabels() {
  const w = frame.clientWidth,
    h = frame.clientHeight;
  const boxes = [
    ...frame.querySelectorAll(
      '#zoom, #stamp, #hint, #inset:not([hidden]), #scene-loader:not([hidden])',
    ),
  ].map((el) => {
    const x = el.offsetWidth / 2,
      y = el.offsetHeight / 2;
    return [el.offsetLeft + x, el.offsetTop + y, x + 4, y + 4];
  });
  const visible = [],
    silhouettes = [];
  const frustum = new T.Frustum().setFromProjectionMatrix(
    new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
  );
  for (const marker of markers) {
    const { node, el, leader } = marker;
    leader.hidden = true;
    const p = node.getWorldPosition(vec());
    // Leave room for the projected silhouette even in close-up views.
    const r = node.radius || 0;
    el.hidden =
      !labels ||
      !visibleNode(node) ||
      !frustum.intersectsSphere(new T.Sphere(p, node.ringRadius || r));
    if (el.hidden) continue;
    const z = -p.clone().applyMatrix4(camera.matrixWorldInverse).z;
    const radius =
      (r * h) / (2 * Math.sqrt(Math.max(1e-14, z * z - r * r)) * Math.tan((camera.fov * rad) / 2));
    p.project(camera);
    const x = ((1 + p.x) * w) / 2,
      y = ((1 - p.y) * h) / 2;
    const [rx, ry] =
      r && z > r
        ? labelBounds(node, x, y, z, radius, w, h, !el.textContent && boxes)
        : [radius, radius];
    if (radius > 0) {
      silhouettes.push({ depth: p.z, x, y, radius });
      boxes.push([x, y, rx + 2, ry + 2]);
    }
    if (!el.textContent || Math.abs(p.z) > 1 || x < 0 || x > w || y < 0 || y > h) {
      el.hidden = true;
      continue;
    }
    if (
      !marker.half ||
      marker.width !== w ||
      marker.text !== el.textContent ||
      marker.style !== el.className
    ) {
      marker.half = el.offsetWidth / 2 + 4;
      marker.height = el.offsetHeight / 2 + 2;
      marker.style = el.className;
      marker.width = w;
      marker.text = el.textContent;
    }
    visible.push({ ...marker, x, y, rx, ry, depth: p.z });
    if (radius > 0 && radius < 1.55) el.classList.add('tiny');
    else el.classList.remove('tiny');
  }
  const priority = ({ node, el }) => node.userData.priority ?? (el.onclick ? 1 : 0);
  visible.sort((a, b) => priority(b) - priority(a));
  // Try both sides of a globe before moving the label further away.
  for (const { el, node, leader, half, height, x, y, rx, ry, depth, offset } of visible) {
    if (
      !node.userData.overlay &&
      silhouettes.some((m) => m.depth < depth && m.radius > Math.hypot(x - m.x, y - m.y))
    ) {
      el.hidden = true;
      continue;
    }
    const dy = Math.max(ry + height + 4, Math.abs(offset)) * Math.sign(offset || 1);
    const dx = rx + half + 6;
    const choices = [
      [0, dy],
      [0, -dy],
      [dx, 0],
      [-dx, 0],
      [dx, dy],
      [-dx, dy],
      [dx, -dy],
      [-dx, -dy],
      [0, dy * 2],
      [0, -dy * 2],
    ];
    if (node.userData.overlay) {
      for (let v = 75; v < h / 2; v += 25) choices.push([0, v], [0, -v]);
    }
    const insetX = T.MathUtils.clamp(x, half + 6, w - half - 6) - x;
    for (const n of [1, 2, 3, 4])
      for (const side of [-1, 1]) {
        choices.push([insetX, side * (Math.abs(dy) + n * 26)]);
        for (const xSign of [-1, 1]) choices.push([xSign * (dx + n * 14), side * (16 * n)]);
      }
    const fits = ([u, v]) =>
      x + u > half &&
      x + u < w - half &&
      y + v > height + 3 &&
      y + v < h - height - 4 &&
      !boxes.some(
        ([a, b, r, s]) => Math.abs(a - x - u) < half + r && Math.abs(b - y - v) < height + s,
      );
    let spot = choices.find(fits);
    // Near the edge, search the available strip in smaller increments before
    // dropping a clickable target. Keep the leader within the local cluster.
    if (!spot && el.onclick) {
      for (let d = 24; d <= 144 && !spot; d += 8) {
        for (const side of [1, -1]) {
          const v = Math.sign(dy) * side * d;
          for (const u of [0, -d / 2, d / 2, -d, d]) {
            const point = [T.MathUtils.clamp(x + u, half + 6, w - half - 6) - x, v];
            if (fits(point)) {
              spot = point;
              break;
            }
          }
          if (spot) break;
        }
      }
    }
    if (!spot) {
      el.hidden = true;
      continue;
    }
    const [u, v] = spot;
    boxes.push([x + u, y + v, half, height]);
    el.style.setProperty('--mx', -u + 'px');
    el.style.setProperty('--my', -v + 'px');
    const len = Math.hypot(u, v);
    const radius = Math.hypot((rx * u) / len, (ry * v) / len);
    const reach =
      len - radius - Math.min((half * len) / Math.abs(u), ((height - 1) * len) / Math.abs(v)) - 2;
    if (reach > 5) {
      leader.hidden = false;
      leader.style.width = reach + 'px';
      leader.style.transform =
        'translate(' +
        x +
        'px,' +
        y +
        'px) rotate(' +
        Math.atan2(v, u) +
        'rad) translateX(' +
        (radius + 2) +
        'px)';
    }
    el.style.transform = 'translate(-50%,-50%) translate(' + (x + u) + 'px,' + (y + v) + 'px)';
  }
}
let last = 0;
function render(now) {
  requestAnimationFrame(render);
  if (!renderer || document.hidden || !frame.clientWidth || !world) return;
  measureFrame(now - last);
  const dt = Math.min(0.08, (now - last) / 1000);
  last = now;
  clock += dt;
  update?.(dt, clock);
  if (follow) {
    const dest = follow.node.getWorldPosition(vec());
    if (fly) {
      const t = Math.min(1, Math.max(0, now - fly.time) / 810),
        k = t * t * (3 - 2 * t);
      // Logarithmic zoom keeps apparent speed continuous across the true-scale
      // lineup. Pan in proportion to distance so small objects stay in frame.
      const start = fly.start.length();
      const distance = start * (fly.distance / start) ** k;
      const pan =
        Math.abs(start - fly.distance) < 1e-8 ? k : (distance - start) / (fly.distance - start);
      controls.target.lerpVectors(fly.from, dest, pan);
      // Turn around the target while zooming, including antipodal resets.
      // A straight chord between opposite views would cross the globe.
      const turn = new T.Quaternion().slerp(fly.turn, k);
      // Arc away from the orbital plane when travelling between close views.
      const span = fly.from.distanceTo(dest);
      const lift = Math.max(0, span - Math.max(start, fly.distance)) * Math.sin(Math.PI * pan);
      camera.position
        .copy(fly.start)
        .applyQuaternion(turn)
        .setLength(distance)
        .add(controls.target);
      camera.position.y += lift * fly.lift;
      if (t === 1) {
        if (fly.reset) follow = null;
        fly = null;
      }
    } else {
      const delta = dest.clone().sub(follow.last);
      camera.position.add(delta);
      controls.target.add(delta);
    }
    if (follow) follow.last = dest;
  }
  controls.update();
  // A comet in the true-scale solar lineup can be smaller than the
  // default near plane. Tighten clipping only as we approach it.
  const near = Math.min(
    world.userData.near ?? 0.005,
    camera.position.distanceTo(controls.target) * 0.05,
  );
  const far = world.userData.far ?? 1500;
  if (near !== camera.near || far !== camera.far) {
    camera.far = far;
    camera.near = near;
    camera.updateProjectionMatrix();
  }
  sky.position.copy(camera.position);
  world.traverse((n) => {
    if (n.clouds) {
      n.clouds.rotation.y += dt * 0.076;
      n.spin.material.uniforms.drift.value = (n.spin.rotation.y - n.clouds.rotation.y) / tau;
    }
    if (n.spin?.material.uniforms?.time) n.spin.material.uniforms.time.value = clock;
  });
  composer.render(dt);
  drawLabels();
  endFrame();
}
if (renderer) requestAnimationFrame(render);

// Screen-facing particles in world units with individual radii, hues and flux.
export function motes(parent, count, sample, map, additive = true, wind = false) {
  const xyz = [],
    rgba = [];
  for (let i = 0; i < count; i++) {
    const [x, y, z, c, size, flux] = sample(i);
    xyz.push(x, y, z);
    rgba.push(...new T.Color(c).multiplyScalar(flux).toArray(), size);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  geo.setAttribute('light', new T.Float32BufferAttribute(rgba, 4));
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: additive ? T.AdditiveBlending : T.NormalBlending,
    defines: { ...(map === glowMap() && { POINT_STAR: 1 }), ...(wind && { SOLAR_WIND: 1 }) },
    uniforms: {
      age: { value: 0 },
      sprite: { value: map },
      pixels: { value: 1 },
      opacity: { value: 1 },
    },
    vertexShader: `attribute vec4 light; uniform float age, pixels;varying vec3 brightness;
     void main(){
       vec3 point=position;
       #ifdef SOLAR_WIND
         point=normalize(position)*(.46+4.36*fract(length(position)+age*.146));
       #endif
       vec4 p=modelViewMatrix*vec4(point,1.);
       brightness=light.rgb;
       gl_Position=projectionMatrix*p;
       gl_PointSize=clamp(light.w*pixels*projectionMatrix[1][1]/(-p.z),1.3,340.);
     }`,
    fragmentShader: `varying vec3 brightness; uniform sampler2D sprite;uniform float opacity;
    void main(){
      #ifdef POINT_STAR
        vec2 p=gl_PointCoord-.5;
        float a=exp(-dot(p,p)*23.);
      #else
        float a=texture2D(sprite,gl_PointCoord).a;
      #endif
      if(a<.005) discard;
      a*=opacity;
      gl_FragColor=vec4(brightness,a);
    }`,
  });
  const points = new T.Points(geo, mat);
  points.onBeforeRender = () =>
    (mat.uniforms.pixels.value = 0.5 * canvas.height * points.matrixWorld.getMaxScaleOnAxis());
  parent.add(points);
  return points;
}
