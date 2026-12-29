import { tr } from './i18n.js';
import * as T from 'three';
import { moons } from './data.js';
import { surface, glowMap, gasMap } from './textures.js';
import {
  vec,
  world,
  globe,
  model,
  group,
  orbit,
  label,
  focus,
  setup,
  limitZoom,
  glow,
  motes,
  camera,
} from './view.js';

// Display orbits and sizes are enlarged independently. Angular velocities
// follow the periods within each system, with the inner moon setting the clock.
const layout = {
  moon: [2.7, -0.35, 0.37],
  phobos: [2.09, 3.45, 0.16],
  deimos: [2.65, -0.27, 0.11],
  io: [1.93, 3.3, 0.111],
  europa: [2.31, 0.39, 0.098],
  ganymede: [2.78, 2.85, 0.155],
  callisto: [3.22, -0.34, 0.14],
  titan: [3.22, 3.38, 0.19],
  enceladus: [2.73, -0.21, 0.106],
  titania: [2.78, 3.49, 0.19],
  miranda: [2.27, -0.36, 0.11],
  triton: [2.74, 3.48, 0.29],
  charon: [2.97, 3.39, 0.64],
  hiiaka: [3.23, 3.53, 0.17],
  namaka: [2.55, 0.28, 0.12],
};
function satellite(parent, key, size) {
  const shape = { phobos: 'phobos', deimos: 'basalt', hiiaka: 'ice', namaka: 'ice' }[key];
  if (!shape) return globe(parent, key === 'moon' ? 10 : key, size);
  const body = group(parent);
  body.radius = size;
  body.spin = model(
    body,
    shape,
    new T.MeshStandardMaterial({
      color: shape === 'ice' ? 0xb2ceec : 0xbca69a,
      roughness: 0.94,
      map: surface('rock'),
      normalMap: surface('rock_normal'),
      normalScale: new T.Vector2(0.39, 0.39),
    }),
    size,
  );
  if (key === 'phobos') {
    // Preserve the broad relief of Stickney against the fine rock map.
    body.spin.material.normalScale.setScalar(0.14);
    body.spin.material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
        #include <map_fragment>
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.29,.23,.19),.62);
      `,
      );
    };
  }
  return body;
}
export function satelliteSystem(host, id, visit) {
  const system = group(world);
  if (id !== 3) system.quaternion.copy(host.tilted.quaternion);
  const shortest = Math.min(...moons[id].map((m) => m.period));
  label(host, '');
  const update = moons[id].map((m) => {
    const [r, a, size] = layout[m.key];
    const plane = group(system);
    if (m.key === 'namaka') plane.rotation.x = 0.23;
    if (m.key === 'triton') plane.rotation.x = 0.4;
    const moon = satellite(plane, m.key, size);
    const speed = ((m.key === 'triton' ? -0.14 : 0.18) * shortest) / m.period;
    const binary = id === 9;
    const radius = binary ? r * 0.892 : r;
    orbit(plane, radius, 0xb5daff, 0.23);
    if (binary) orbit(plane, r - radius, 0xb5daff, 0.22);
    if (moon.sun) moon.sun.copy(host.sun);
    label(
      moon,
      m.name.split('（')[0],
      visit ? () => visit(m) : () => focus(moon, size * 5),
      a > 3 || a < 0 ? -31 : 31,
    );
    return (t) => {
      const phi = a - t * speed;
      moon.position.set(radius * Math.cos(phi), 0, radius * Math.sin(phi));
      moon.spin.rotation.y = Math.PI - phi;
      if (binary) {
        host.position
          .copy(moon.position)
          .applyQuaternion(system.quaternion)
          .multiplyScalar((radius - r) / radius);
        host.spin.rotation.y = -phi;
      }
    };
  });
  return { tick: (t) => update.forEach((fn) => fn(t)), toggle: (on) => (system.visible = on) };
}

// Individual ballistic arcs fan out from the vents. Densest at the foot.
function fountain(body, volcano) {
  const root = group(body.tilted);
  root.rotation.z = volcano ? 1.06 : Math.PI;
  const tint = volcano ? 0xffad58 : 0xb5edff;
  const vents = Array.from({ length: volcano ? 1 : 6 }, (_, i) => {
    const vent = group(root);
    vent.rotation.z = volcano ? 0 : (i - 2.5) * 0.089;
    vent.rotation.x = 0.045 * Math.sin(8 * i);
    const base = group(vent);
    base.position.y = body.radius;
    glow(base, tint, 0.41, 1.4);
    return base;
  });
  const stream = vents.map((vent, i) => {
    const points = motes(
      vent,
      850,
      () => [0, 0, 0, tint, 0.008 + Math.random() ** 4 * 0.051, 0.23],
      glowMap(),
    );
    points.frustumCulled = false;
    const dust = motes(
      vent,
      280,
      () => {
        const h = Math.random(),
          w = h * (volcano ? 0.47 : 0.13);
        return [
          (Math.random() - 0.5) * w,
          h * (volcano ? 0.5 : 0.87),
          (Math.random() - 0.5) * w,
          tint,
          0.18 + h * 0.23,
          (1 - h) * 0.046,
        ];
      },
      gasMap(),
    );
    dust.rotation.z = 0.085 * Math.sin(i * 31);
    return points.geometry.attributes.position;
  });
  return (t) =>
    stream.forEach((attr, i) => {
      for (let j = 0; j < attr.count; j++) {
        const u = (j * 0.61803 + t * 0.37) % 1,
          r = u * (volcano ? 0.52 : 0.156),
          h = 0.74 + 0.25 * Math.sin(j * 27.245 + i);
        attr.setXYZ(
          j,
          r * Math.cos(j * 3.1),
          h * (volcano ? 2 * u * (1 - u) : 1.1 * u),
          r * Math.sin(j * 3.1),
        );
      }
      attr.needsUpdate = true;
    });
}
export function moonCloseup(m) {
  let body, plume, crater;
  setup(
    (aspect) => vec(0, 0.04, Math.max(m.key === 'enceladus' ? 7.6 : 6.4, 6.2 / aspect)),
    (dt, t) => {
      body.spin.rotation.y += dt * 0.052;
      plume?.(t);
      if (crater) {
        const point = crater.getWorldPosition(vec());
        crater.visible = point.dot(camera.position.clone().sub(point)) > 0;
      }
    },
  );
  body = satellite(world, m.key, 1.53);
  if (body.sun) body.sun.set(-0.73, 0.41, 0.78).normalize();
  if (m.key === 'phobos') {
    label(body, '');
    body.spin.rotation.y = -1.74;
    crater = group(body.spin);
    crater.position.set(0.71, 0.215, -0.3);
    label(crater, tr('斯蒂克尼撞击坑'), null, -68).className = 'arm';
  }
  if (m.key === 'io' || m.key === 'enceladus') {
    plume = fountain(body, m.key === 'io');
    if (m.key === 'enceladus') body.position.y = 0.33;
  }
  limitZoom(1.92);
  if (m.key === 'titan')
    return (lakes) => {
      body.spin.material.uniforms.haze.value = lakes ? 0 : 1;
      body.air.visible = !lakes;
      focus(body, lakes ? 5.8 : 6.4, lakes ? vec(0, 1, 0.47) : vec(0, 0.04, 1));
    };
}
