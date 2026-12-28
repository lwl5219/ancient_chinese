import * as T from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { surface, earthMap, ringMap, glowMap, colors } from './textures.js';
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
// The direction of the key light in Saturn's equatorial frame. The ring
// and globe project shadows onto each other along parallel light rays.
function saturn(parent, r) {
  const light = vec(-4, 5, 4)
    .normalize()
    .applyAxisAngle(vec(0, 0, 1), bodies[6].tilt * rad);
  const uniforms = { bands: { value: ringMap() }, sun: { value: light }, radius: { value: r } };
  const disk = mesh(
    parent,
    new T.RingGeometry(1.18 * r, 2.3 * r, 256),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader: `varying vec3 p;uniform float radius;
    void main(){p=vec3(position.x,0.,-position.y)/radius;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 p; uniform sampler2D bands; uniform vec3 sun;
    void main(){
     vec4 col=texture2D(bands,vec2((length(p)-1.18)/1.12,.5));
     float shade=smoothstep(.93,1.04,length(p-sun*min(0.,dot(sun,p))));
     gl_FragColor=vec4(col.rgb*mix(.038,1.,shade),col.a);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`,
    }),
  );
  disk.rotation.x = -Math.PI / 2;
  mesh(
    parent,
    new T.SphereGeometry(r * 1.002, 96, 64),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec3 p;void main(){p=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 p;uniform vec3 sun;uniform sampler2D bands;
   void main(){
    float d=-p.y/sun.y;
    float u=(length(p+d*sun)-1.18)/1.12;
    if(d<0.||u<0.||u>1.)discard;
    gl_FragColor=vec4(.03,.019,.015,texture2D(bands,vec2(u,.5)).a*.66);
   }`,
    }),
  );
}
const surfaceVertex = `varying vec2 st;varying float facing;
 void main(){
  st=uv;
  vec4 p=modelViewMatrix*vec4(position,1.);
  facing=abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz)));
  gl_Position=projectionMatrix*p;
 }`;
function photosphere(id) {
  return new T.ShaderMaterial({
    defines: id === 14 ? { BLUE_STAR: 1 } : {},
    uniforms: { grain: { value: surface(id === 13 ? 13 : 0) }, time: { value: 0 } },
    vertexShader: surfaceVertex,
    fragmentShader: `varying vec2 st; varying float facing; uniform sampler2D grain;uniform float time;
 void main(){
  vec2 f=texture2D(grain,st*.75+time*.004).gb;
  vec3 col=texture2D(grain,st+.003*vec2(sin(time+f.x*8.),cos(time+f.y*8.))).rgb;
  float heat=texture2D(grain,st*2.-time*.006).g;
  #ifdef BLUE_STAR
    float cells=.62*col.g+.38*heat;
    col=mix(vec3(.07,.32,1.25),vec3(1.08,1.8,3.2),facing*facing);
    col*=.42+1.75*cells;
  #else
    col=(col+vec3(.54,.09,.002)*(heat+f.x))*vec3(2.45,2.15,1.1);
    col*=.28+.8*pow(max(facing,.0),.54);
  #endif
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`,
  });
}
function rim(parent, r, color, strength) {
  mesh(
    parent,
    new T.SphereGeometry(r * 1.016, 96, 64),
    new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      uniforms: { tint: { value: new T.Color(color) }, strength: { value: strength } },
      vertexShader: surfaceVertex,
      fragmentShader: `varying float facing;uniform vec3 tint;uniform float strength;
  void main(){gl_FragColor=vec4(tint,strength*pow(1.-facing,3.)*smoothstep(0.,.17,facing));}`,
    }),
  );
}
export function globe(parent, id, r, preview = false) {
  const root = group(parent),
    tilted = group(root);
  root.tilted = tilted;
  tilted.rotation.z = -(bodies[id]?.tilt ?? 0) * rad;
  const rock = [1, 4, 9, 10, 11, 12].includes(id);
  const material =
    [0, 13, 14].includes(id)
      ? photosphere(id)
      : new T.MeshPhongMaterial({
          map: surface(id, preview),
          shininess: 16,
          specular: 0x090909,
          ...(rock ? { bumpMap: surface(id, preview), bumpScale: 0.019 * r } : {}),
          ...(id === 3 ? { specularMap: earthMap('water'), specular: 0x426584, shininess: 32 } : {}),
        });
  const sphere = mesh(tilted, new T.SphereGeometry(r, 112, 72), material);
  sphere.rotation.y = id === 3 ? -1.94 : id === 5 ? -0.13 : 0;
  if (id === 3) {
    const clouds = mesh(
      tilted,
      new T.SphereGeometry(r * 1.008, 96, 64),
      new T.MeshPhongMaterial({
        map: earthMap('weather'),
        transparent: true,
        depthWrite: false,
        specular: 0x111111,
      }),
    );
    clouds.rotation.y = sphere.rotation.y;
    root.clouds = clouds;
    rim(tilted, r, 0x59afff, 1.45);
  }
  if (id === 6) saturn(tilted, r);
  if (id === 6 || id === 7) root.ringRadius = r * (id === 6 ? 2.3 : 1.94);
  if (id === 7) {
    tilted.rotation.order = 'YZX';
    tilted.rotation.y = -0.34;
    for (const k of [1.51, 1.57, 1.8, 1.92, 1.94]) orbit(tilted, r * k, 0xc3f5ff, 0.58);
  }
  if ([2, 4, 5, 6, 7, 8, 15].includes(id))
    rim(tilted, r, id === 15 ? 0x6784bc : colors[id], id === 15 ? 1 : 0.31);
  if ([0, 13, 14].includes(id)) {
    const tint = colors[id];
    glow(root, tint, r * 8, 0.84);
    glow(root, id === 14 ? 0x56adff : tint, r * 4.1, 1.12);
  }
  if (preview && material.map?.image.width < 1024) {
    root.resolveSurface = () => {
      material.map = surface(id);
      if (rock) material.bumpMap = material.map;
      delete root.resolveSurface;
    };
  }
  root.spin = sphere;
  root.radius = r;
  return root;
}

const canvas = document.querySelector('#sky'),
  frame = canvas.parentElement;
const ctx =
  canvas.getContext('webgl2', { antialias: true, alpha: true }) ||
  canvas.getContext('webgl', { antialias: true, alpha: true });
const renderer = ctx && new T.WebGLRenderer({ canvas, context: ctx, alpha: true, antialias: true });
if (renderer) {
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
} else {
  document.querySelector('#fallback').hidden = false;
  frame.classList.add('unavailable');
}
export const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(40, 1, 0.005, 1500);
const controls = new OrbitControls(camera, canvas);
controls.touches.ONE = T.TOUCH.ROTATE;
controls.touches.TWO = T.TOUCH.DOLLY_PAN;
controls.enableDamping = true;
controls.dampingFactor = 0.12;
controls.zoomSpeed = 1.4;
const ambient = new T.AmbientLight(0xffffff, 1.3),
  key = new T.DirectionalLight(0xfff4e7, 2.45);
const sky = group(scene);
for (let k = 0; k < 3; k++) {
  const stars = particles(
    sky,
    6400 / (k + 1),
    () => [
      ...vec().randomDirection().multiplyScalar(420).toArray(),
      Math.random() < 0.25 ? 0xffdbab : 0xdbeaff,
    ],
    k === 0 ? 2.45 : k * 1.15 + 1.55,
    0.75,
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
function resize() {
  if (!renderer || !frame.clientWidth) return;
  const w = frame.clientWidth,
    h = frame.clientHeight;
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  if (home && !follow) reset();
  else follow?.node.refit?.();
}
new ResizeObserver(resize).observe(frame);
export function setup(position, animate, solar = false) {
  if (world) {
    world.traverse((n) => {
      if (n.isInstancedMesh) n.dispose();
      n.geometry?.dispose();
      for (const m of [n.material].flat()) m?.dispose();
    });
    scene.remove(world);
  }
  world = group(scene);
  labels = true;
  overlay.replaceChildren();
  markers = [];
  targets = [];
  follow = fly = null;
  ambient.intensity = solar ? 0.095 : 0.38;
  key.intensity = solar ? 0 : 3.65;
  key.position.set(-4, 5, 4);
  home = position;
  update = animate;
  clock = 0;
  resize();
}
export function reset() {
  fly = follow = null;
  controls.reset();
  controls.target.set(0, 0, 0);
  const pos = typeof home === 'function' ? home(camera.aspect) : home;
  camera.position.copy(pos);
  controls.minDistance = 0.008;
  controls.maxDistance = pos.length() * 6;
  controls.update();
}
export function zoom(factor) {
  fly = null;
  camera.position.sub(controls.target).multiplyScalar(factor).add(controls.target);
  controls.update();
}
export function focus(node, distance, direction) {
  node.resolveSurface?.();
  controls.minDistance = (node.radius || 0.008) * 1.15;
  const dest = node.getWorldPosition(vec());
  const dir = (direction || camera.position.clone().sub(controls.target)).normalize();
  fly = {
    node,
    dir,
    distance,
    start: camera.position.clone(),
    from: controls.target.clone(),
    time: performance.now(),
  };
  follow = { node, last: dest };
}
controls.addEventListener('start', () => {
  fly = null;
});
let down;
canvas.addEventListener('pointerdown', (e) => {
  down = e.isPrimary ? [e.clientX, e.clientY] : null;
});
canvas.addEventListener('pointerup', (e) => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
  const box = canvas.getBoundingClientRect(),
    ray = new T.Raycaster();
  ray.setFromCamera(
    { x: ((e.clientX - box.left) / box.width) * 2 - 1, y: 1 - ((e.clientY - box.top) / box.height) * 2 },
    camera,
  );
  const candidates = targets.filter((t) => t.node.visible);
  const hit = ray
    .intersectObjects(candidates.map((t) => t.node))
    .find((h) => h.object.isMesh || h.object.isPoints);
  if (hit) candidates.find((t) => t.node.getObjectById(hit.object.id))?.action();
});
// The apparent outline of an off-axis sphere extends farther on the side
// away from the screen center. Include that shift and the tilted outer ring.
function labelBounds(node, x, y, z, radius, w, h) {
  const r = node.radius;
  const extent = (delta) => {
    const shift = (Math.abs(delta) * r * r) / (z * z - r * r);
    return Math.hypot(radius, (shift * z) / r) + shift;
  };
  let rx = extent(x - w / 2),
    ry = extent(y - h / 2);
  if (node.ringRadius) {
    const edge = vec();
    for (let i = 0; i < 48; i++) {
      const a = (i * tau) / 48;
      edge.set(Math.cos(a), 0, Math.sin(a)).multiplyScalar(node.ringRadius);
      edge.applyMatrix4(node.tilted.matrixWorld).project(camera);
      rx = Math.max(rx, Math.abs(((1 + edge.x) * w) / 2 - x));
      ry = Math.max(ry, Math.abs(((1 - edge.y) * h) / 2 - y));
    }
  }
  return [rx, ry];
}
function drawLabels() {
  const w = frame.clientWidth,
    h = frame.clientHeight;
  const boxes = [
    [w - 34, h - 60, 32, 50],
    [92, 20, 95, 15],
  ];
  const inset = document.querySelector('#inset');
  if (!inset.hidden)
    boxes.push([
      w - inset.offsetWidth / 2 - 12,
      inset.offsetHeight / 2 + 12,
      inset.offsetWidth / 2 + 5,
      inset.offsetHeight / 2 + 5,
    ]);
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
    el.hidden = !labels || !node.visible || !frustum.intersectsSphere(new T.Sphere(p, node.ringRadius || r));
    if (el.hidden) continue;
    const z = -p.clone().applyMatrix4(camera.matrixWorldInverse).z;
    const radius =
      (r * h) / (2 * Math.sqrt(Math.max(0.000001, z * z - r * r)) * Math.tan((camera.fov * rad) / 2));
    p.project(camera);
    const x = ((1 + p.x) * w) / 2,
      y = ((1 - p.y) * h) / 2;
    const [rx, ry] = r && z > r ? labelBounds(node, x, y, z, radius, w, h) : [radius, radius];
    if (radius > 0) {
      silhouettes.push({ depth: p.z, x, y, radius });
      boxes.push([x, y, rx + 2, ry + 2]);
    }
    if (!el.textContent || Math.abs(p.z) > 1 || x < 0 || x > w || y < 0 || y > h) {
      el.hidden = true;
      continue;
    }
    if (!marker.half || marker.width !== w) {
      marker.half = el.offsetWidth / 2 + 4;
      marker.width = w;
    }
    visible.push({ ...marker, x, y, rx, ry, depth: p.z });
    if (radius > 0 && radius < 1.55) el.classList.add('tiny');
    else el.classList.remove('tiny');
  }
  // Try both sides of a globe before moving the label further away.
  for (const { el, leader, half, x, y, rx, ry, depth, offset } of visible) {
    if (silhouettes.some((m) => m.depth < depth && m.radius > Math.hypot(x - m.x, y - m.y))) {
      el.hidden = true;
      continue;
    }
    const dy = Math.max(ry + 17, Math.abs(offset)) * Math.sign(offset || 1);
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
    for (const n of [1, 2, 3])
      for (const side of [-1, 1]) {
        choices.push([0, side * (Math.abs(dy) + n * 26)]);
        for (const xSign of [-1, 1]) choices.push([xSign * (dx + n * 14), side * (16 * n)]);
      }
    const spot = choices.find(
      ([u, v]) =>
        x + u > half &&
        x + u < w - half &&
        y + v > 16 &&
        y + v < h - 45 &&
        !boxes.some(([a, b, r, s]) => Math.abs(a - x - u) < half + r && Math.abs(b - y - v) < 12 + s),
    );
    if (!spot) {
      el.hidden = true;
      continue;
    }
    const [u, v] = spot;
    boxes.push([x + u, y + v, half, 14]);
    el.style.setProperty('--mx', -u + 'px');
    el.style.setProperty('--my', -v + 'px');
    const len = Math.hypot(u, v);
    const radius = Math.hypot((rx * u) / len, (ry * v) / len);
    const reach = len - radius - Math.min((half * len) / Math.abs(u), (13 * len) / Math.abs(v)) - 2;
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
  const dt = Math.min(0.08, (now - last) / 1000);
  last = now;
  clock += dt;
  update?.(dt, clock);
  if (follow) {
    const dest = follow.node.getWorldPosition(vec());
    if (fly) {
      const t = Math.min(1, Math.max(0, now - fly.time) / 810),
        k = t * t * (3 - 2 * t);
      controls.target.lerpVectors(fly.from, dest, k);
      camera.position.lerpVectors(fly.start, dest.clone().addScaledVector(fly.dir, fly.distance), k);
      if (t === 1) fly = null;
    } else {
      const delta = dest.clone().sub(follow.last);
      camera.position.add(delta);
      controls.target.add(delta);
    }
    follow.last = dest;
  }
  controls.update();
  sky.position.copy(camera.position);
  sky.children.forEach(
    (s, i) => (s.material.opacity = i === 0 ? 0.44 : 0.78 + 0.2 * Math.sin(clock * 1.3 + i * 2)),
  );
  world.traverse((n) => {
    if (
      n.visible &&
      n.resolveSurface &&
      camera.position.distanceTo(n.getWorldPosition(vec())) < n.radius * 14
    )
      n.resolveSurface();
    if (n.clouds) n.clouds.rotation.y = n.spin.rotation.y * 1.065;
    if (n.spin?.material.uniforms?.time) n.spin.material.uniforms.time.value = clock;
  });
  renderer.render(scene, camera);
  drawLabels();
}
if (renderer) requestAnimationFrame(render);

// Screen-facing particles in world units with individual radii, hues and flux.
export function motes(parent, count, sample, map, additive = true) {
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
    uniforms: { sprite: { value: map }, pixels: { value: 1 }, opacity: { value: 1 } },
    vertexShader: `attribute vec4 light; uniform float pixels;varying vec3 brightness;
     void main(){
       vec4 p=modelViewMatrix*vec4(position,1.);
       brightness=light.rgb;
       gl_Position=projectionMatrix*p;
       gl_PointSize=clamp(light.w*pixels*projectionMatrix[1][1]/(-p.z),1.3,340.);
     }`,
    fragmentShader: `varying vec3 brightness; uniform sampler2D sprite;uniform float opacity;
    void main(){
      float a=texture2D(sprite,gl_PointCoord).a;
      if(a<.005) discard;
      a*=opacity;
      float flux=clamp(max(brightness.r,max(brightness.g,brightness.b)),.001,1.);gl_FragColor=vec4(brightness/flux,a*flux);
    }`,
  });
  const points = new T.Points(geo, mat);
  points.onBeforeRender = () =>
    (mat.uniforms.pixels.value = 0.5 * canvas.height * points.matrixWorld.getMaxScaleOnAxis());
  parent.add(points);
  return points;
}
