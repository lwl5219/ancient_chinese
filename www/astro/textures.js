import { modelFile, textureFile, surfaces } from './assets.js';
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js';
import * as T from 'three';
export const colors = [
  '#ffa42e',
  '#aba39b',
  '#efb961',
  '#307fcb',
  '#c1542d',
  '#eab18a',
  '#e7c591',
  '#8ce2e3',
  '#436bec',
  '#c7a98f',
  '#a4a3a1',
  '#91857b',
  '#d8d9dc',
  '#b69380',
  '#cfe3f9',
  '#bf6e44',
  '#665955',
];
const cache = new Map();
export function texture(key, paint, w = 1024, h = 512) {
  if (!cache.has(key)) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    paint(canvas.getContext('2d', { willReadFrequently: true }), w, h);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.wrapS = T.RepeatWrapping;
    map.anisotropy = 1;
    cache.set(key, map);
  }
  return cache.get(key);
}
export function glowMap(wideCore = false) {
  return texture(
    wideCore ? 'point' : 'glow',
    (ctx, w) => {
      const r = w / 2,
        g = ctx.createRadialGradient(r, r, 0, r, r, r);
      for (const [p, a] of [
        [0, 1],
        [0.23, wideCore ? 0.95 : 0.68],
        [0.34, wideCore ? 0.89 : 0.28],
        [0.6, wideCore ? 0.54 : 0.065],
        [1, 0],
      ])
        g.addColorStop(p, 'rgba(255,255,255,' + a + ')');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, w);
    },
    128,
    128,
  );
}
let seed = 202612;
const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const { floor } = Math;
const clamp = (n) => Math.min(1, Math.max(0, n));
// Periodic value noise. Warp the sampling coordinates before accumulating
// octaves so that jets wrap around vortices instead of crossing them.
const field = Float32Array.from({ length: 65536 }, () => random() - 0.5);
function noise(x, y) {
  const i = floor(x),
    j = floor(y);
  let u = x - i,
    v = y - j;
  u *= u * (3 - 2 * u);
  v *= v * (3 - 2 * v);
  const a = (i & 255) + ((j & 255) << 8),
    b = (a + 256) & 65535;
  return (
    (field[a] * (1 - u) + field[(a + 1) & 65535] * u) * (1 - v) +
    (field[b] * (1 - u) + field[(b + 1) & 65535] * u) * v
  );
}
function fbm(x, y) {
  return (
    noise(x, y) +
    0.54 * noise(2 * x, 2 * y) +
    0.29 * noise(4 * x, 4 * y) +
    0.16 * noise(8 * x, 8 * y) +
    0.09 * noise(16 * x, 16 * y)
  );
}
// Soft particles with ragged, filamentary edges. Cache once across exhibits.
export function gasMap() {
  return texture(
    'gas',
    (c, w) => {
      const data = c.createImageData(w, w);
      for (let y = 0; y < w; y++)
        for (let x = 0; x < w; x++) {
          const i = 4 * (x + y * w);
          const a = fbm(x / 64, y / 64),
            b = fbm(x / 24 + a * 2, y / 24 + a);
          const d = Math.hypot(x / w - 0.5, y / w - 0.5);
          data.data[i] = data.data[i + 1] = data.data[i + 2] = 255;
          data.data[i + 3] = 255 * clamp(1 - 2 * d) ** 1.5 * clamp(0.57 + a + b);
        }
      c.putImageData(data, 0, 0);
    },
    256,
    256,
  );
}
export function diskMap() {
  return texture(
    'plasma',
    (c, w, h) => {
      const data = c.createImageData(w, h);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          // Advect fine filaments around large, slower eddies. Store the
          // different scales separately for shearing in the disk shader.
          const i = 4 * (x + y * w);
          const u = x / 68,
            v = y / 52;
          const a = fbm(u, v),
            b = fbm(u + 61, v + 3);
          const swirl = fbm(u * 2.2 + b, v * 3.1 - a);
          const fiber = fbm(u * 4 + a, v * 12 + 4 * swirl + 2 * b);
          data.data[i] = 255 * clamp(0.5 + 0.46 * swirl);
          data.data[i + 1] = 255 * clamp(0.5 + 0.53 * fiber);
          data.data[i + 2] = 255 * clamp(0.5 + 0.48 * a);
          data.data[i + 3] = 255;
        }
      // The angular coordinate wraps. Crossfade a narrow overlap into
      // the first texel to keep the rotating plasma continuous at +/- pi.
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < 32; x++) {
          const from = 4 * (y * w + x),
            to = 4 * ((y + 1) * w - 1 - x);
          const weight = 0.5 * (1 - x / 32) ** 2;
          for (let channel = 0; channel < 3; channel++) {
            const delta = (data.data[to + channel] - data.data[from + channel]) * weight;
            data.data[from + channel] += delta;
            data.data[to + channel] -= delta;
          }
        }
      }
      c.putImageData(data, 0, 0);
    },
    1024,
    512,
  );
}

// A scene owns its pending set, while decoded assets survive scene changes.

const images = new T.TextureLoader(),
  gltf = new GLTFLoader();
const resources = new Map();
let pending = new Set(),
  rendered = false;
export function beginScene() {
  pending = new Set();
  rendered = false;
}
export function endFrame() {
  rendered = !pending.size;
}
export const ready = () => rendered && !pending.size;
function track(task) {
  const current = pending;
  if (current.has(task)) return;
  rendered = false;
  current.add(task);
  task.catch(console.error).finally(() => current.delete(task));
}
export function surface(id) {
  const name = surfaces[id] ?? id;
  const file = textureFile(name);
  if (!resources.has(file)) {
    let map;
    const task = new Promise((resolve, reject) => {
      map = images.load(file, resolve, undefined, reject);
    });
    map.wrapS = name === 'saturn_ring' ? T.ClampToEdgeWrapping : T.RepeatWrapping;
    map.anisotropy = 4;
    if (!/_(normal|specular|clouds)$/.test(name)) map.colorSpace = T.SRGBColorSpace;
    resources.set(file, { map, task });
  }
  const { map, task } = resources.get(file);
  if (!map.image) track(task);
  return map;
}
export function geometry(name, attach) {
  const file = modelFile(name);
  if (!resources.has(file)) {
    resources.set(
      file,
      gltf.loadAsync(file).then(({ scene }) => {
        const geo = scene.children[0].geometry;
        // Undo glTF's top-left UV origin for the external Three.js textures.
        const uv = geo.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
        return geo;
      }),
    );
  }
  const current = pending;
  track(
    resources.get(file).then((geo) => {
      if (current === pending) attach(geo.clone());
    }),
  );
}

// Filterable, periodic turbulence. The same octave stack drives the stellar
// wind, remnant shock fronts, and the magnetic jets.
let turbulence;
export function noiseMap() {
  if (turbulence) return turbulence;
  const size = 512,
    bytes = new Uint8Array(size * size);
  for (let period = 8; period <= size; period *= 2) {
    const amplitude = 104 * Math.pow(8 / period, 0.62);
    for (let j = 0; j < size; j++)
      for (let i = 0; i < size; i++) {
        const x = (i * period) / size,
          y = (j * period) / size;
        const a = floor(x),
          b = floor(y),
          u = x - a,
          v = y - b;
        const p = (a + b * 256) & 65535,
          q = (((b + 1) % period) * 256 + a) & 65535;
        const step = ((a + 1) % period) - a;
        const s =
          (field[p] * (1 - u) + field[(p + step) & 65535] * u) * (1 - v) +
          (field[q] * (1 - u) + field[(q + step) & 65535] * u) * v;
        const k = i + j * size;
        bytes[k] = Math.min(
          255,
          Math.max(0, Math.round((period === 8 ? 128 : bytes[k]) + s * amplitude)),
        );
      }
  }
  turbulence = new T.DataTexture(bytes, size, size, T.RedFormat);
  turbulence.wrapS = turbulence.wrapT = T.RepeatWrapping;
  turbulence.magFilter = T.LinearFilter;
  turbulence.minFilter = T.LinearMipmapLinearFilter;
  turbulence.generateMipmaps = turbulence.needsUpdate = true;
  return turbulence;
}

// Tileable fractal density. Filter it once in three dimensions so orbital
// views through the gas sample the same ridges from every direction.
let volume;
export function cloudVolume() {
  if (volume) return volume;
  const size = 64;
  const bytes = new Uint8Array(size ** 3);
  for (let period = 4; period <= size; period *= 2) {
    const grid = Float32Array.from({ length: period ** 3 }, () => random() - 0.5);
    const axis = Array.from({ length: size }, (_, i) => {
      const p = (i * period) / size,
        f = p - floor(p);
      return [floor(p), (floor(p) + 1) % period, f * f * (3 - 2 * f)];
    });
    const amplitude = 146 * (4 / period) ** 0.65;
    let k = 0;
    for (const [z, z1, w] of axis)
      for (const [y, y1, v] of axis) {
        const a = period * (y + period * z),
          b = period * (y1 + period * z);
        const c = period * (y + period * z1),
          d = period * (y1 + period * z1);
        const mix = (i) =>
          (grid[a + i] * (1 - v) + grid[b + i] * v) * (1 - w) +
          (grid[c + i] * (1 - v) + grid[d + i] * v) * w;
        for (const [x, x1, u] of axis) {
          const f = mix(x) * (1 - u) + mix(x1) * u;
          bytes[k] = Math.round(
            255 * clamp(((period === 4 ? 128 : bytes[k]) + amplitude * f) / 255),
          );
          k++;
        }
      }
  }
  volume = new T.Data3DTexture(bytes, size, size, size);
  volume.wrapS = volume.wrapT = volume.wrapR = T.RepeatWrapping;
  volume.minFilter = volume.magFilter = T.LinearFilter;
  volume.format = T.RedFormat;
  volume.needsUpdate = true;
  return volume;
}
