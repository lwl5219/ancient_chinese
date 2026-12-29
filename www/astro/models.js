import { tr } from './i18n.js';
import { lunarOrbit, shadowCone, solarSpot } from './eclipses.js';
import { satelliteSystem } from './moons.js';
import { cometTails, heliopause } from './solar.js';
import * as T from 'three';
import { gasMap, glowMap, surface, geometry, noiseMap } from './textures.js';
import { bodies, belts, moons as moonData } from './data.js';
import {
  vec,
  group,
  mesh,
  compact,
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
  limitZoom,
} from './view.js';
const { sin, cos, random, max } = Math;
const scatter = () => random() + random() + random() - 1.5;
const polar = (r, a, y = 0) => [r * cos(a), y, r * sin(a)];
const fit = (distance, width) => (aspect) =>
  vec(0, 0.58, 0.815).multiplyScalar(max(distance, width / aspect));
function comet() {
  const age = { value: 0 };
  let nucleus;
  setup(
    (aspect) => vec(0, 0, max(9, 13.3 / aspect)),
    (dt, t) => {
      age.value = t;
      nucleus.spin.rotation.y = -0.48 + t * 0.11;
      nucleus.spin.rotation.x = 0.38 * sin(t * 0.29);
    },
  );
  nucleus = globe(world, 16, 0.62);
  nucleus.position.set(-3.1, 0.05, 0);
  nucleus.sun.set(-7.72, -1.64, 0).normalize();
  nucleus.spin.rotation.z = 0.42;
  nucleus.spin.material.uniforms.fill.value = 0.24;
  label(nucleus, tr('彗核与彗发'), () => focus(nucleus, 3.2, vec(-0.56, 0.2, 1)), -32);
  glow(nucleus, 0x69e8ff, 3.96, 0.31);
  motes(
    nucleus,
    2050,
    () => {
      const p = vec()
        .randomDirection()
        .multiplyScalar(0.35 + random() ** 2 * 0.86);
      return [...p.toArray(), 0x87edff, 0.11 + random() * 0.49, 0.039];
    },
    gasMap(),
  );
  cometTails(nucleus, age, true);
}
export function detail(id, visit) {
  if (id === 16) return comet();
  let obj, feature;
  let system;
  const span =
    { 3: 7.74, 4: 8.45, 5: 9.75, 6: 10.75, 7: 8.9, 8: 8.8, 9: 10.1, 14: 10.32 }[id] || 5.9;
  setup(
    (aspect) =>
      vec(
        id === 13 ? -0.65 : 0,
        id === 13 ? -1.55 : id === 14 ? 0.46 : id === 6 ? -0.32 : id === 5 ? 0.24 : 0.19,
        1,
      )
        .normalize()
        .multiplyScalar(max(id === 7 || id === 9 ? 10 : id === 6 ? 7.2 : 5.98, span / aspect)),
    (dt, t) => {
      obj.spin.rotation.y += dt * (id === 14 ? 0.88 : id === 5 ? 0.026 : 0.044);
      if (feature) {
        const point = feature.getWorldPosition(vec());
        feature.visible = point.dot(camera.position.clone().sub(point)) > 0;
      }
      system?.tick(t);
    },
  );
  obj = globe(
    world,
    id,
    id === 14 ? 1 : id === 6 || id === 7 ? 1.05 : id === 5 ? 1.46 : id === 9 ? 1.36 : 1.57,
  );
  if (id === 11 || id === 13) label(obj, '');
  if (id === 11) {
    // Dawn map UV (0.664, 0.391), at 20° N, 239° E on the sculpted mesh.
    const salt = group(obj.spin);
    feature = salt;
    salt.position.set(0.487, 0.339, -0.812).multiplyScalar(1.003);
    glow(salt, 0xddfaff, 0.124, 0.88);
    glow(salt, 0xfff4cd, 0.044, 2.4);
    label(salt, tr('奥卡托亮斑'), null, -38).className = 'arm';
  }
  if (id === 13) {
    obj.sun.set(-0.95, 0.02, 0.34).normalize();
    const basin = group(obj.spin);
    feature = basin;
    basin.position.set(0.076, -0.87, 0.127);
    label(basin, tr('南极 · 雷亚希尔维亚盆地'), null, 46).className = 'belt';
  }
  if (id === 3) world.position.x = -0.38;
  if (moonData[id]) system = satelliteSystem(obj, id, visit);
  limitZoom(obj.radius * 1.1 + Math.abs(world.position.x));
  onPick(obj.spin, () => focus(obj, obj.radius * 3.75));
  if (system) return system.toggle;
  if (id === 2)
    return (clouds) => {
      obj.air.visible = clouds;
      obj.spin.material.uniforms.day.value = surface(clouds ? 'venus' : 'venus_surface');
    };
}
// Stretch the belt radially so the depleted semimajor axes remain visible.
// The three orbital lanes move at different speeds. Ride a point just
// above the middle lane for a close view along the swarm.
export function observatory(id, state, inspect) {
  const data = belts[id],
    icy = id === 'kuiper';
  const radius = (au) => 3.45 + (3.25 * (au - data.inner)) / data.width;
  const lanes = [];
  let angle = 0;
  setup(fit(19, 22.6), (dt) => {
    if (!state.play) return;
    angle += 0.049 * dt;
    ride.position.set(...polar(5, Math.PI / 2 - angle * 2.8, 0.23));
    lanes.forEach((lane, i) => (lane.rotation.y = angle * (1.24 - i * 0.22)));
  });
  const ride = group(world);
  ride.position.set(0, 0.23, 5);
  for (let i = 0; i < 3; i++) lanes.push(group(world));
  const names = icy ? ['ice'] : ['bennu', 'eros', 'basalt'];
  const gaps = data.gaps || [];
  const sample = new T.Object3D();
  for (const name of names) {
    // Share each sculpt within the stream, using decimated versions for small fragments.
    for (const fine of [true, false]) {
      geometry(fine ? name : name + '_low', (geo) => {
        const count = Math.ceil((fine ? (compact ? 72 : 360) : 1980) / names.length / 3);
        const material = new T.MeshStandardMaterial({
          map: surface('rock'),
          normalMap: fine ? surface('rock_normal') : null,
          roughness: icy ? 0.54 : 0.91,
        });
        lanes.forEach((lane, i) => {
          const swarm = new T.InstancedMesh(geo, material, count);
          for (let j = 0; j < count; j++) {
            let au;
            do {
              au = data.inner + (data.width * (i + random())) / 3;
            } while (gaps.some(([gap]) => Math.abs(gap - au) < 0.042));
            sample.position.set(
              ...polar(radius(au), random() * tau, scatter() * (icy ? 0.55 : 0.19)),
            );
            sample.rotation.set(random() * tau, random() * tau, random() * tau);
            sample.scale.setScalar(
              fine ? 0.046 + random() ** 3 * 0.104 : 0.012 + random() ** 3 * 0.046,
            );
            sample.updateMatrix();
            swarm.setMatrixAt(j, sample.matrix);
            const color = new T.Color(icy ? 0x9edbff : 0xf5c5a4);
            swarm.setColorAt(
              j,
              color.lerp(new T.Color(0xffffff), random() * 0.55).multiplyScalar(0.72 + random()),
            );
          }
          lane.add(swarm);
        });
      });
    }
  }
  const guide = (r, text, color, a, opacity) => {
    orbit(world, r, color, opacity);
    const anchor = group(world);
    anchor.position.set(...polar(r, a));
    label(anchor, text, null, -26).className = 'arm';
  };
  if (icy) guide(3.45, tr('海王星轨道 · 30 AU'), 0x6aaaff, 3.61, 0.77);
  else {
    guide(2.66, tr('火星轨道'), 0xea9462, 3.66, 0.68);
    guide(7.33, tr('木星轨道'), 0xffd883, 5.32, 0.68);
    gaps.forEach(([au, ratio], i) =>
      guide(radius(au), ratio + tr(' 空隙'), 0xe9b486, 4.38 - i * 0.74, 0.37),
    );
  }
  const sun = globe(world, 0, 0.54);
  label(sun, tr('太阳'));
  const nodes = {};
  data.members.forEach((key, i) => {
    const au = key === 12 ? 38 : bodies[key].au;
    const lane = lanes[Math.floor(((au - data.inner) * 3) / data.width)];
    const obj = (nodes[key] = globe(lane, key, key === 9 ? 0.43 : 0.32, true));
    obj.position.set(...polar(radius(au), [1.99, 0.7, 5.81, 3.96][i], 0.32));
    obj.sun.copy(obj.position).negate().normalize();
    obj.spin.material.uniforms.fill.value = 0.25;
    if (key === 9) {
      const charon = globe(obj, 'charon', 0.2, true);
      charon.position.x = -0.71;
      charon.sun.copy(obj.sun);
    }
    label(obj, key === 9 ? tr('冥王星与卡戎') : bodies[key].name, () => inspect(key), -34);
  });

  return (key) => {
    if (key === 'ride') focus(ride, 1.24, vec(-1, 0.18, 0.15));
    else focus(nodes[key], 2.1, vec(0.18, 0.45, 1));
  };
}
export function outer(id) {
  const cloud = id === 'cloud';
  let system, wind;
  setup(fit(23.8, 26), (dt, t) => {
    system.rotation.y += dt * 0.034;
    if (wind) wind.material.uniforms.age.value = t;
  });
  system = group(world);
  const boundary = heliopause(system, cloud ? 2.1 : 5.25);
  const sun = globe(system, 0, cloud ? 0.33 : 0.58);
  label(sun, tr('太阳'), () => focus(sun, sun.radius * 6));
  for (const r of [0.88, 1.34, 1.78]) orbit(system, r, 0xb5d7ff, 0.15);
  const anchor = group(system);
  anchor.position.set(cloud ? -2.54 : -6.6, 0.36, 0);
  label(anchor, tr('太阳风层顶'), () => focus(boundary, cloud ? 9 : 20), -26).className = 'arm';
  if (cloud) {
    motes(
      system,
      16500,
      () => [
        ...vec()
          .randomDirection()
          .multiplyScalar(3.8 + random() * 3.32)
          .toArray(),
        random() < 0.24 ? 0xffecd2 : 0x89c1ff,
        0.033 + random() ** 4 * 0.13,
        0.2 + random() * 0.51,
      ],
      glowMap(),
    );
    const belt = particles(
      system,
      1750,
      () => [...polar(1.56 + random() * 0.45, random() * tau, 0.09 * scatter()), 0xffca85],
      0.085,
      0.83,
      true,
    );
    const marker = group(belt);
    marker.position.set(1.88, 0, 0);
    label(marker, tr('柯伊伯带'), null, 32).className = 'belt';
    const edge = group(system);
    edge.position.set(3.82, 4.23, 0);
    label(edge, tr('奥尔特云 · 假想球壳'), null, -30).className = 'arm';
  } else {
    wind = motes(
      system,
      4400,
      () => [...vec().randomDirection().multiplyScalar(random()).toArray(), 0xffb966, 0.085, 0.42],
      glowMap(),
      true,
      true,
    );
    const probe = group(system);
    probe.position.set(5.52, 2.64, 0);
    glow(probe, 0x98eaff, 0.64, 1.4);
    line(system, [vec(), probe.position], 0xede9b4, 0.44);
    label(probe, tr('旅行者 1 号'), () => focus(probe, 8), -24).className = 'belt';
  }
}
export function compare(select) {
  const nodes = {},
    centers = {};
  // Shared scale and projection plane, with a separate row for each size group.
  const rows = [
    [5, 6, 7, 8],
    [3, 2, 4, 1],
    [10, 9, 12, 14],
    [15, 11, 13, 16],
  ];
  function arrange(aspect) {
    for (const n of Object.values(nodes)) n.visible = true;
    const tall = aspect < 1.44;
    const distance = tall ? max(36, 27 / aspect) : max(18.6, 29 / aspect);
    const unit = distance * 2 * Math.tan((camera.fov * rad) / 2);
    nodes[0].position.set(tall ? 0 : -4, tall ? 0.236 * unit : 0, 0);
    rows.forEach((ids, i) => {
      const x = tall ? -0.072 * unit * aspect : 5.76,
        y = tall ? (-0.008 - i * 0.11) * unit : 3.6 - i * 2.26;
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
  reset(false);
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
// Unresolved starlight and extinction share the logarithmic pitch of the
// resolved star populations. Edge-on, the thin dust layer sits in front
// of the thicker stellar disk, cutting a narrow lane across the bulge.
function galacticDisk(parent) {
  const elevation = { value: 1 };
  function layer(edge) {
    const node = mesh(
      edge ? world : parent,
      new T.PlaneGeometry(20, edge ? 4 : 20),
      new T.ShaderMaterial({
        uniforms: { field: { value: noiseMap() }, elevation },
        defines: edge ? { PROFILE: 1 } : {},
        premultipliedAlpha: !edge,
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        forceSinglePass: true,
        vertexShader: `
          varying vec2 p;
          void main(){
            p=position.xy;
            gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
          }`,
        fragmentShader: `
          uniform float elevation;
          uniform sampler2D field;
          varying vec2 p;
          float gas(vec2 q){return texture2D(field,q).r-.5;}
          float gaussian(float d){return exp(-d*d);}
          void main(){
            float face=smoothstep(.025,.23,elevation);
            #ifdef PROFILE
              float n=gas(p*vec2(.55,1.6));
              float d=p.y+.09*n+.035*gas(p*3.);
              float lane=gaussian(d/(.143+.145*n));
              float opacity=(1.-face)*(1.-smoothstep(5.,9.4,abs(p.x)));
              gl_FragColor=vec4(vec3(.044,.017,.009),lane*.94*opacity);
            #else
              float r=max(.01,length(p));
              float a=atan(p.y,p.x)-2.56*log(r*.5);
              float warp=gas(p*.21);
              float small=gas(p*.91+.16*warp);
              float clump=gas(p*2.8+.16*small);
              float phase=a+.32*warp+.19*small+.09*clump;
              float arm=gaussian((2.22+1.56*small)*sin(2.*phase));
              float lane=gaussian(5.1*sin(2.*(phase-.145-.09*small)));
              float extent=(1.-smoothstep(6.4,9.6,r+.53*warp))*smoothstep(1.65,3.05,r);
              float bar=exp(-dot(p*p,vec2(.11,1.65)));
              float clouds=max(.1,1.+2.34*warp+2.35*small+1.92*clump);
              vec3 c=vec3(.93,.71,.49)*(.176*exp(-r*.19))*(.69+.31*clouds);
              c+=vec3(.36,.59,1.)*(.275*arm+.025)*clouds*extent;
              c+=vec3(1.,.47,.105)*bar*(.36+.18*clouds);
              float dust=clamp(lane*(.8+1.55*small+clump)*extent,0.,.96);
              c=mix(c,vec3(.031,.009,.003),dust);
              // Add unresolved starlight, attenuating resolved stars in the dust.
              float light=face*(1.-smoothstep(7.6,9.91,r));
              gl_FragColor=vec4(c*.86,.12+.79*dust)*light;
            #endif
          }`,
      }),
    );
    node.renderOrder = edge ? 4 : 1;
    return node;
  }
  layer(false).rotation.x = Math.PI / 2;
  const lane = layer(true);
  return (angle) => {
    elevation.value = angle;
    lane.visible = angle < 0.23;
    if (lane.visible) {
      const view = camera.getWorldDirection(vec());
      lane.rotation.y = Math.atan2(view.x, view.z);
    }
  };
}
export function milky(state, select) {
  let galaxy;
  const arms = [];
  const beacons = [];
  const diskLight = [];
  setup(
    (aspect) => vec(0, 0.55, 0.835).multiplyScalar(max(23.8, 29.4 / aspect)),
    (dt, t) => {
      showLabels(state.labels !== false);
      // Near edge-on, many more stars project onto each pixel. Shorten
      // the exposure of the disk without dimming the spherical halo.
      const elevation = Math.abs(camera.getWorldDirection(vec()).y);
      const exposure = Math.min(1, 0.22 + 1.36 * elevation);
      disk(elevation);
      for (const anchor of arms) anchor.visible = elevation > 0.16;
      bar.visible = elevation > 0.16 && camera.aspect > 1.13;
      for (const light of diskLight) light.value = exposure;
      if (state.play) galaxy.rotation.y += dt * 0.027;
      beacons.forEach((n, i) => n.scale.setScalar(0.94 + 0.19 * sin(3 * t + i)));
    },
  );
  galaxy = group(world);
  const disk = galacticDisk(galaxy);
  world.position.z = -1.13;
  // Use the same logarithmic centerlines to place stars, dust and annotations.
  const azimuth = (i, r) =>
    i === 4 ? 2.56 * Math.log(r / 2) + 0.76 : (i * tau) / 4 + 2.56 * Math.log(r / 2);
  const center = (i, r) => vec(...polar(r, azimuth(i, r)));
  const mist = glowMap(),
    gas = gasMap();
  // Blackbody swatches from the warm K giants through the hot OB population.
  const blackbody = [0xffac64, 0xffd3a0, 0xffebda, 0xdee7ff, 0xb6cfff, 0x93b8ff];
  function arm(index, cloud = false) {
    const i = index % 24 === 23 ? 4 : index % 4;
    const r = i === 4 ? 3.58 + random() * 1.96 : 2.05 + (i % 2 ? 0.68 : 0) + random() * 6.75;
    const warp = 0.042 * sin(3.6 * r + i) + 0.024 * sin(9 * r + 3 * i) + 0.013 * sin(22 * r + i);
    const a = azimuth(i, r) + warp + scatter() * 0.19;
    const p = polar(r + scatter() * 0.42, a, scatter() * 0.31);
    const flux =
      (0.68 + 0.24 * sin(r * 5 + i) + 0.09 * sin(r * 26 + i)) *
      (1 - T.MathUtils.smoothstep(r, 7.15, 9.5));
    if (cloud)
      return [...p, random() < 0.38 ? 0xffecd0 : 0x9fcaff, 0.35 + random() * 0.79, 0.027 * flux];
    const c = blackbody[2 + Math.floor(random() * 4)];
    return [...p, c, 0.025 + 0.081 * random() ** 5, flux * (0.07 + random() * 0.47)];
  }
  motes(galaxy, 40500, (i) => arm(i), mist);
  motes(galaxy, 5200, (i) => arm(i, true), gas);
  // A sparse population of bright, diffuse H-II complexes interspersed
  // with smaller knots, each containing several distinct condensations.
  const knots = Array.from({ length: 182 }, (_, i) => ({
    position: arm(i),
    radius: 0.058 + 0.294 * random() ** 2,
    strength: 0.049 + 0.29 * random() ** 2,
  }));
  const regions = motes(
    galaxy,
    knots.length * 8,
    (i) => {
      const {
        position: [x, y, z],
        radius,
        strength,
      } = knots[i % knots.length];
      return [
        x + scatter() * radius * 1.5,
        y + scatter() * radius * 0.45,
        z + scatter() * radius,
        random() < 0.48 ? 0xff486e : 0xff98ae,
        radius * (0.45 + random() * 1.42),
        strength,
      ];
    },
    gas,
  );
  regions.renderOrder = 2;
  motes(
    galaxy,
    15500,
    () => [
      ...polar(0.8 + random() * 8.4, random() * tau, scatter() * 0.47),
      blackbody[Math.floor(random() * 4)],
      0.026 + 0.06 * random() ** 3,
      0.09 + random() * 0.18,
    ],
    mist,
  );
  for (const [x, y, z, count] of [
    [3.84, 0.43, 0.72, 9700],
    [1.81, 1.31, 1.4, 6800],
  ]) {
    motes(
      galaxy,
      count,
      () => [
        x * scatter(),
        y * scatter(),
        z * scatter(),
        random() < 0.56 ? 0xffb453 : 0xffe2ad,
        0.022 + random() ** 2 * 0.076,
        0.24,
      ],
      mist,
    );
  }
  const bulge = glow(galaxy, 0xffb358, 5.1, 0.84);
  bulge.scale.y = 3.48;
  for (const n of galaxy.children) {
    if (n.isPoints) diskLight.push(n.material.uniforms.opacity);
  }
  const bar = group(galaxy);
  bar.position.set(-2.18, 0, 0);
  label(bar, tr('中央棒'), () => select(1), -129).className = 'arm';
  const halo = [];
  for (let i = 0; i < 17; i++) {
    const cluster = group(galaxy);
    cluster.position.copy(
      vec()
        .randomDirection()
        .multiplyScalar(6 + random() * 3),
    );
    if (!i) cluster.position.set(-5.2, 3.32, 1.2);
    const size = !i ? 0.52 : 0.21 + random() * 0.43;
    const brightness = !i ? 0.38 : 0.07 + 0.23 * random();
    motes(
      cluster,
      220,
      () => [
        ...vec()
          .randomDirection()
          .multiplyScalar(size * random() ** 1.56)
          .toArray(),
        random() < 0.3 ? 0xffb059 : 0xfff4da,
        0.014 + random() ** 2 * 0.045,
        brightness * (0.09 + random() ** 2),
      ],
      mist,
    );
    glow(cluster, 0xffd7a9, size * 1.65, brightness * 0.55);
    halo.push(cluster);
  }
  const nodes = [vec(), vec(2.16, 0.22, 0), center(4, 4.58), center(0, 7.35), halo[0].position].map(
    (p, i) => {
      const n = group(galaxy);
      n.position.copy(p);
      n.radius = i === 4 ? 0.36 : 0.24;
      const c = i === 2 ? 0xffb339 : 0x89ceff;
      if (i === 0 || i === 2) {
        const pulse = glow(n, c, 1);
        beacons.push(pulse);
        if (!i) {
          const nucleus = glow(n, 0xffbb66, 1.23, 0.82);
          nucleus.material.color.multiplyScalar(2.5);
        }
        const marker = mesh(
          n,
          new T.SphereGeometry(0.103),
          new T.MeshBasicMaterial({ color: i === 2 ? 0xffaa20 : 0xfff4d4, toneMapped: false }),
        );
        marker.material.transparent = true;
        marker.material.depthTest = false;
        marker.renderOrder = 2;
        const circle = mesh(
          n,
          new T.RingGeometry(0.188, 0.222, 64),
          new T.MeshBasicMaterial({
            color: c,
            transparent: true,
            depthTest: false,
            side: T.DoubleSide,
          }),
        );
        circle.onBeforeRender = () =>
          circle.quaternion.copy(galaxy.quaternion.clone().invert().multiply(camera.quaternion));
        circle.renderOrder = 3;
      } else if (i !== 4) glow(n, c, 0.52);
      if (i !== 3)
        label(
          n,
          [tr('银心'), tr('核球'), tr('太阳系'), '', tr('球状星团')][i],
          () => select(i),
          [104, -111, 79, 0, -36][i],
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
  for (const [i, name] of [tr('英仙臂'), tr('人马臂'), tr('矩尺臂'), tr('盾牌–半人马臂')].entries()) {
    const n = group(galaxy);
    arms.push(n);
    n.position.copy(center(i, [7.35, 6.8, 7.4, 6.64][i]));
    label(
      n,
      name,
      () => {
        select(3);
        focus(n, 8);
      },
      n.position.z > 0 ? 58 : -58,
    ).className = 'arm';
  }
  return (i) => {
    if (i === 'top' || i === 'side')
      return focus(
        world,
        max(i === 'top' ? 28 : 21.5, 29 / camera.aspect),
        i === 'top' ? vec(0, 1, 0.001) : vec(0, 0.015, 1),
      );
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
  label(anchor, tr('地轴 23.5°'), null, -17).className = 'belt';
}
export function earthSystem(state, tick, select) {
  const season = state.mode === 'season',
    phase = state.mode === 'phase',
    solar = state.mode === 'solar';
  const orbitRadius = season ? 4.13 : solar ? lunarOrbit(state.annular) : 3.45;
  let moon, shade, spot, copper;
  const update = (dt) => {
    if (state.play) tick(dt);
    const a = state.angle * rad;
    earth.spin.rotation.y += dt * 0.21;
    if (season) {
      earth.position.set(-orbitRadius * sin(a), 0, -orbitRadius * cos(a));
      earth.sun.copy(earth.position).negate().normalize();
      return;
    }
    moon.position.set(-orbitRadius * cos(a), phase ? 0.307 * cos(a) : 0, orbitRadius * sin(a));
    moon.spin.rotation.y = a;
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

        spot.quaternion.setFromUnitVectors(vec(0, 0, 1), normal);
      }
    } else if (!phase) {
      moon.spin.material.uniforms.lunarOffset.value = moon.position.z;
      copper.material.opacity =
        0.58 * (1 - T.MathUtils.smoothstep(Math.abs(moon.position.z), 0.42, 1.3));
    }
  };
  setup(
    (aspect) => {
      const dir = season ? vec(0.38, 1.2, 1) : vec(solar ? -0.54 : 0, phase ? 0.94 : 0.52, 1);
      const d = season
        ? max(18.3, 19.2 / aspect)
        : solar
          ? max(11.25, 16.45 / aspect)
          : max(11.6, (phase ? 20.35 : 23) / aspect);
      return dir.normalize().multiplyScalar(d);
    },
    update,
    { solar: true },
  );
  world.position.x = season ? 0 : solar ? 2.62 : phase ? 1.28 : 0.42;
  if (season) world.position.z = -0.76;
  const sun = globe(world, 0, season ? 1.09 : 1.14);
  sun.position.x = season ? 0 : -6.55;
  const earth = globe(world, 3, season ? 1.54 : 1.34);
  earth.sun.set(-1, 0, 0);
  label(sun, tr('太阳'), () => select(0), 30);
  label(earth, tr('地球'), () => select(3), season ? 30 : -30);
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
    moon.sun.set(-1, 0, 0);
    label(moon, tr('月球'), () => select(10), phase || solar ? 31 : 64);
    for (const z of [-1.26, 1.26])
      world.add(new T.ArrowHelper(vec(1, 0, 0), vec(-5.2, 0, z), 1.08, 0xffdc7c, 0.26, 0.135));
    if (solar) {
      shade = shadowCone(world, moon.radius, false, state.annular);
      spot = solarSpot(earth, state.annular);
      spot.renderOrder = 2;
    } else if (!phase) {
      shade = shadowCone(world, earth.radius, true, false);
      copper = glow(moon, 0xff531c, 2.25, 0.6);
      copper.renderOrder = 0;
      shade.rotation.z = -Math.PI / 2;

      // The lunar material already simulates the eclipse. Draw it over the
      // translucent diagram so the shadow is not applied a second time.
      moon.spin.material.transparent = true;
      moon.spin.renderOrder = 1;
    }
  }
  update(0);
}
