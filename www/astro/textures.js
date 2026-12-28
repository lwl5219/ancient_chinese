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
  '#ff5521',
  '#e4f6ff',
  '#1b263b',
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
const { sin, cos, exp, abs, sqrt, floor } = Math;
const clamp = (n) => Math.min(1, Math.max(0, n));
function oval(c, x, y, w, h, color, angle = 0) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, w, h, angle, 0, Math.PI * 2);
  c.fill();
}
function continents(c) {
  // Hand-drawn coastline control points in degrees. The pixel pass adds coves and shelves.
  const land = [
    [
      -168, 66, -145, 71, -126, 69, -92, 75, -61, 65, -56, 49, -74, 41, -81, 26, -94, 30, -88, 18, -78, 9,
      -90, 14, -111, 23, -126, 49, -132, 57, -165, 54,
    ],
    [-81, 9, -64, 12, -50, 1, -35, -5, -45, -23, -57, -33, -68, -55, -76, -45, -70, -20, -81, -4],
    [-72, 80, -21, 83, -19, 68, -45, 59, -55, 65],
    [
      -17, 15, -16, 21, -10, 29, -6, 36, 1, 36, 10, 37, 11, 33, 19, 30, 23, 32, 32, 31, 35, 25, 38, 18,
      44, 12, 51, 12, 49, 7, 42, -1, 40, -11, 40, -16, 35, -19, 36, -23, 33, -26, 29, -32, 20, -35, 17,
      -33, 12, -19, 13, -12, 12, -6, 9, -2, 10, 4, 5, 5, 2, 6, -5, 5, -9, 4, -13, 8, -16, 12,
    ],
    [
      -10, 36, -6, 48, 12, 55, 7, 60, 26, 71, 48, 65, 70, 73, 100, 76, 169, 68, 179, 60, 157, 52, 141, 59,
      134, 38, 119, 38, 121, 26, 104, 17, 107, 6, 96, 17, 89, 22, 78, 7, 68, 24, 58, 26, 51, 14, 42, 12,
      35, 32, 27, 41, 15, 39, 12, 45,
    ],
    [113, -23, 131, -12, 138, -17, 144, -11, 154, -28, 145, -39, 130, -32, 115, -35],
    [95, 5, 122, -2, 140, -5, 151, -11, 119, -8, 104, -7],
    [-180, -71, 0, -76, 180, -70, 180, -90, -180, -90],
  ];
  land.push(
    [-10, 50, -6, 58, 0, 58, 2, 51],
    [-24, 64, -15, 67, -13, 64],
    [130, 32, 140, 36, 145, 45, 141, 43, 138, 36, 131, 34],
    [
      35, 67, 49, 69, 61, 66, 67, 70, 75, 73, 95, 78, 105, 77, 120, 73, 139, 72, 164, 69, 180, 66, 180,
      62, 169, 62, 160, 60, 160, 51, 155, 50, 157, 60, 141, 58, 135, 49, 120, 50, 125, 40, 120, 35, 114,
      39, 112, 35, 122, 31, 119, 25, 110, 21, 108, 16, 109, 11, 105, 9, 102, 12, 99, 12, 104, 1, 100, 5,
      95, 17, 89, 22, 75, 32, 55, 37, 37, 34, 27, 36, 15, 46, 20, 55,
    ],
    [43, -12, 50, -13, 48, -23, 44, -26, 43, -20],
    [166, -46, 174, -40, 178, -37, 174, -34, 176, -41, 169, -47],
    [115, 7, 119, 7, 119, -3, 113, -4, 108, 0, 109, 4],
    [120, 18, 122, 18, 125, 12, 126, 6, 122, 7, 119, 12],
    [
      -79, 9, -84, 10, -93, 15, -105, 19, -110, 24, -115, 28, -115, 33, -122, 38, -124, 48, -116, 53, -96,
      43, -83, 30, -81, 25, -80, 31, -73, 40, -60, 47, -57, 52, -66, 58, -77, 63, -79, 53, -94, 50, -93,
      62, -105, 70, -125, 70, -120, 50,
    ],
    [-64, 58, -80, 64, -86, 73, -74, 73, -65, 68],
    [-88, 20, -84, 23, -74, 21, -79, 20],
  );
  c.fillStyle = '#68a558';
  for (const points of land) {
    c.beginPath();
    for (let i = 0; i < points.length; i += 2)
      c.lineTo(((points[i] + 180) * 1024) / 360, ((90 - points[i + 1]) * 512) / 180);
    c.fill();
  }
  c.globalCompositeOperation = 'destination-out';
  for (const [lon, lat, w, h, a] of [
    [-85, 59, 9, 7, -0.5],
    [51, 42, 2.5, 6, -0.3],
    [34, 44, 7, 2, 0],
    [17, 36, 10, 2, 0],
    [42, 17, 1.2, 10, -0.4],
    [-87, 46, 5, 1, 0.2],
    [101, 9, 2, 5, 0],
    [125, 37, 2, 4, 0],
    [20, 61, 2, 5, 0.2],
    [145, 55, 7, 4, 0],
  ])
    oval(c, ((lon + 180) * 1024) / 360, ((90 - lat) * 512) / 180, w * 2.84, h * 2.84, 'black', a);
  c.globalCompositeOperation = 'source-over';
}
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
function craters(c, w, h, id) {
  // Dark maria and ray systems on the near side.
  if (id === 10) {
    for (const [x, y, r] of [
      [185, 222, 49],
      [225, 183, 43],
      [270, 209, 23],
      [295, 228, 24],
      [326, 218, 11],
      [315, 253, 15],
      [211, 267, 23],
      [180, 275, 17],
      [262, 298, 13],
    ]) {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, '#222531c0');
      g.addColorStop(0.75, '#3838458a');
      g.addColorStop(1, '#39333800');
      oval(c, x, y, r, r, g);
    }
    c.strokeStyle = '#ffffff26';
    for (let i = 0; i < 170; i++) {
      const a = random() * 6.28,
        r = random() ** 3 * 120;
      c.beginPath();
      c.moveTo(248, 366);
      c.lineTo(248 + r * sin(a), 366 + r * cos(a));
      c.stroke();
    }
  }
  for (let i = 0; i < 6800; i++) {
    const x = random() * w,
      y = random() * h,
      r = 0.42 + random() ** 12 * (id === 1 ? 13 : 9);
    const rx = r / Math.max(0.35, sin((y * Math.PI) / h));
    oval(c, x, y, rx, r, '#fff9e983');
    oval(c, x + rx * 0.12, y + r * 0.14, rx * 0.93, r * 0.94, '#191720c0');
    oval(c, x + rx * 0.25, y + r * 0.27, rx * 0.72, r * 0.68, '#dedbd48a');
    if (r > 5) oval(c, x, y, 0.13 * rx, 0.13 * r, '#fffceb99');
  }
}
function terrestrial(c, w, h) {
  continents(c);
  const mask = c.getImageData(0, 0, w, h).data;
  const albedo = c.createImageData(w, h),
    spec = c.createImageData(w, h),
    clouds = c.createImageData(w, h);
  const p = albedo.data;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = 4 * (x + y * w),
        a = fbm(x / 38, y / 24),
        b = fbm(x / 8, y / 7),
        d = noise(x / 2, y / 2),
        lat = abs(y - 256);
      const j = 4 * (Math.round(x + 7 * b + 3 * d) + w * Math.round(y + 8 * b + 5 * d)) + 3;
      const land = mask[j] > 100,
        ice = lat > 206 + 18 * a + 10 * b || (x > 307 && x < 454 && y < 80 + 10 * b && land);
      const dry = clamp(1.26 - abs(lat - 70) / 37 + a * 0.9 + b * 0.72);
      const rock = clamp((b + 0.6 * a - 0.14) * 2);
      const shelf = !land && (mask[j + 4] || mask[j - 8] || mask[j + 8 * w]) ? 1 : 0;
      const n = land ? 42 * a + 26 * d + 46 * rock : 17 * a + 9 * b;
      p[i] = ice ? 230 : land ? 61 + 136 * dry : 5;
      p[i + 1] = ice ? 242 : land ? 103 + 58 * dry : 53 + 62 * shelf;
      p[i + 2] = ice ? 248 : land ? 53 + 50 * dry : 111 + 45 * shelf;
      for (let k = i; k < i + 3; k++) {
        p[k] += n;
        spec.data[k] = land || ice ? 6 : 225;
        clouds.data[k] = 255;
      }
      spec.data[i + 3] = p[i + 3] = 255;
      const wind = fbm(x / 26 + 3 * a, y / 10 + a * 2 + b);
      clouds.data[i + 3] = 255 * clamp((wind + 0.36 * b + 0.24 * a + 0.12 * sin(y * 0.08) - 0.05) * 2.1);
    }
  c.putImageData(albedo, 0, 0);
  texture('water', (ctx) => ctx.putImageData(spec, 0, 0)).colorSpace = T.NoColorSpace;
  texture('weather', (ctx) => ctx.putImageData(clouds, 0, 0));
}
export function earthMap(key) {
  surface(3);
  return cache.get(key);
}
function atmosphere(id, p, i, x, y) {
  let u = x,
    v = y;
  const jupiter = id === 5;
  const dx = (x - 276) / 34,
    dy = (y - 318) / 19;
  const dist = sqrt(dx * dx + dy * dy);
  if (jupiter && dist < 2.7) {
    const spin = 3.6 * exp(-dist * dist * 0.88);
    u = 276 + 34 * (dx * cos(spin) - dy * sin(spin));
    v = 318 + 19 * (dx * sin(spin) + dy * cos(spin));
  }
  const a = fbm(u / 62, v / 22),
    b = fbm(u / 13 + a * 2, v / 6 + a);
  const turbulence = fbm(u / 14 + 3 * a + b, v / 5 + a * 3 + b);
  const t = v + (a * 8 + b * 3 + turbulence * 2) * (id === 6 ? 0.32 : 1);
  const fine = fbm(u / 80, t * 0.62) + 0.4 * sin(t * 2.6);
  const band = sin(t * 0.09) + 0.38 * sin(t * 0.31) + 0.18 * sin(t * 1.25);
  if (jupiter) {
    const lat = abs(t - 256);
    const belt =
      clamp((lat - 15) / 7) * clamp((53 - lat) / 9) +
      0.62 * clamp((lat - 70) / 10) * clamp((110 - lat) / 12);
    const rust = belt + 0.25 * band + 0.32 * turbulence + 0.21 * fine;
    const polar = clamp((lat - 112) / 75);
    p[i] = 238 - 56 * rust - 88 * polar + fine * 17;
    p[i + 1] = 214 - 88 * rust - 77 * polar + fine * 15;
    p[i + 2] = 181 - 99 * rust - 51 * polar + fine * 10;
    if (dist < 1.6) {
      const r = dist + 0.075 * turbulence + 0.05 * b;
      const f = clamp((1.33 - r) * 6),
        g = clamp((0.91 - r) * 11);
      const swirl = 17 * sin(r * 28 + Math.atan2(dy, dx) * 2) + turbulence * 46 + fine * 17;
      p[i] += f * (255 - 65 * g + swirl - p[i]);
      p[i + 1] += f * (219 - 153 * g + swirl - p[i + 1]);
      p[i + 2] += f * (175 - 138 * g + swirl - p[i + 2]);
    }
  } else {
    const n = (band * 11 + fine * 6 + a * 17 + 7 * turbulence) * (id === 7 ? 0.33 : id === 8 ? 0.73 : 1);
    const pole = clamp(abs(y - 256) / 210);
    if (id === 6) {
      p[i] = 244 + n - 94 * pole;
      p[i + 1] = 201 + n - 58 * pole;
      p[i + 2] = 133 + n - 7 * pole;
    }
    if (id === 7) {
      p[i] = 108 + n + 53 * pole;
      p[i + 1] = 203 + n + 28 * pole;
      p[i + 2] = 214 + n + 21 * pole;
    }
    if (id === 8) {
      const storm = clamp((turbulence + fine * 0.35 - 0.41) * 4) * clamp(1 - abs(t - 310) / 26);
      p[i] = 28 + n + storm * 115;
      p[i + 1] = 85 + n + storm * 95;
      p[i + 2] = 196 + n + storm * 55;
    }
  }
}
export function surface(id, preview = false) {
  if (cache.has(id)) return cache.get(id);
  const scale = preview && id !== 3 && id !== 0 ? 0.25 : id === 5 ? 2 : 1;
  return texture(
    scale < 1 ? 'preview' + id : id,
    (c, w, h) => {
      if (id === 3) return terrestrial(c, w, h);
      c.fillStyle = colors[id];
      c.fillRect(0, 0, w, h);
      if (scale >= 1 && [1, 9, 10, 11, 12].includes(id)) craters(c, w, h, id);
      const img = c.getImageData(0, 0, w, h),
        p = img.data;
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const i = 4 * (x + y * w);
          if (id >= 5 && id <= 8) {
            atmosphere(id, p, i, x / scale, y / scale);
            continue;
          }
          const u = x / scale,
            v = y / scale,
            a = fbm(u / 48, v / 42),
            b = fbm(u / 11, v / 11),
            d = noise(u / 2, v / 2);
          let shade = a * 66 + b * 38 + d * 30 + (random() - 0.5) * 22;
          if (id === 2)
            shade = fbm(u / 72 + a * 1.7, v / 20 + a + 2 * sin(u / 100) + b * 0.3) * 81 + 15 * b;
          if (id === 0 || id === 13) {
            const cell = abs(fbm(x / 4 + a, y / 4 + b));
            shade = 58 * a + 85 * b + 85 * cell + 45 * d;
            p[i] = 237 + shade * 0.5;
            p[i + 1] = (id === 0 ? 128 : 57) + shade;
            p[i + 2] = 16 + shade * 0.6;
            continue;
          }
          if (id === 4) {
            const valley = abs(v - 274 - 8 * sin(u * 0.04) - 7 * b - 3 * d);
            shade = 0.63 * shade + 42 * a;
            // The main trough and branching chasms of Valles Marineris.
            const extent = clamp(1 - abs(u - 257) / 104);
            const branch = abs(v - 266 - 9 * sin(u * 0.07) - 6 * b);
            shade +=
              extent *
              (36 * clamp(1 - valley / 11) - 139 * clamp(1 - valley / 6) - 74 * clamp(1 - branch / 3));
            const caldera = Math.hypot(u - 188, v - 208);
            shade += 46 * exp(-caldera / 13) - 77 * clamp(1 - caldera / 4);

            if (abs(v - 256) > 209 + 14 * a + 9 * b) {
              p[i] = p[i + 1] = p[i + 2] = 230;
              shade *= 0.35;
            }
          }
          if (id === 10) shade += 22;
          for (let k = i; k < i + 3; k++) p[k] += shade;
        }
      // Blend the last few degrees around the longitude seam.
      const seam = Math.round(24 * scale);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < seam; x++) {
          const k = 4 * (y * w + x),
            l = 4 * ((y + 1) * w - 1 - x);
          for (let j = 0; j < 3; j++) {
            const delta = 0.5 * (p[l + j] - p[k + j]) * (1 - x / seam) ** 2;
            p[k + j] += delta;
            p[l + j] -= delta;
          }
        }
      c.putImageData(img, 0, 0);
    },
    1024 * scale,
    512 * scale,
  );
}
export function ringMap() {
  return texture(
    'rings',
    (c, w) => {
      for (let i = 0; i < w; i++) {
        const t = i / w;
        if ((t > 0.61 && t < 0.68) || (t > 0.929 && t < 0.94)) continue;
        c.fillStyle = t < 0.22 ? '#ab9889' : t < 0.61 ? '#ffe8be' : '#dacbb7';
        c.globalAlpha = clamp(
          (t < 0.22 ? 0.28 : t < 0.61 ? 0.84 : 0.54) +
            0.11 * sin(i * 0.14) +
            0.12 * sin(i * 0.027) +
            0.23 * (random() - 0.5),
        );
        c.fillRect(i, 0, 1, 4);
      }
    },
    1024,
    4,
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
          const i = 4 * (x + y * w),
            a = fbm(x / 95, y / 9);
          const n =
            0.54 +
            0.39 * fbm(x / 60, y * 0.56 + 1.6 * a) +
            a * 0.43 +
            0.19 * noise(0, y / 2) +
            0.12 * sin(y * 1.46);
          data.data[i] = data.data[i + 1] = data.data[i + 2] = 255 * clamp(n);
          data.data[i + 3] = 255;
        }
      c.putImageData(data, 0, 0);
    },
    1024,
    512,
  );
}
