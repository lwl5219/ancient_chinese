import * as T from 'three';
import {
  vec,
  world,
  group,
  mesh,
  setup,
  globe,
  glow,
  motes,
  onPick,
  zoom,
  camera,
  label,
  line,
  tau,
} from './view.js';
import { glowMap, gasMap, diskMap } from './textures.js';
const { cos, sin, random, max } = Math;
const scatter = () => random() + random() + random() - 1.5;
const vertex = `varying vec2 st;varying float limb;
 void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  limb=1.-abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz)));
  st=uv;
  gl_Position=projectionMatrix*p;
 }`;

// Analytic image-plane approximation. Project a hot annulus at the camera's
// inclination, bend the receding half around the shadow and add its secondary
// image. This illustrates lensing without integrating geodesics per pixel.
function blackHole() {
  const uniforms = { plasma: { value: diskMap() }, elevation: { value: 0 }, time: { value: 0 } };
  const screen = mesh(
    world,
    new T.PlaneGeometry(14, 14),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: vertex,
      transparent: true,
      depthWrite: false,
      fragmentShader: `
   varying vec2 st;
   uniform sampler2D plasma;
   uniform float elevation,time;
   vec3 disk(float r,float a,float boost){
     float u=(r-1.67)/3.55;
     float t=time*.068/pow(max(.7,r*.5),1.5);
     float thread=texture2D(plasma,vec2(.15915*a+t,u)).r;
     float gas=texture2D(plasma,vec2(.3183*a+t*1.3,u*.57)).r;
     float heat=(.14+thread*2.1+gas)*boost*(1.-smoothstep(.04,1.,u))*smoothstep(0.,.12,u);
     vec3 tint=mix(vec3(1.,.54,.19),vec3(1.,.105,.012),smoothstep(.0,.76,u));
     return tint*heat;
   }
   void main(){
     vec2 p=(st-.5)*14.;
     float b=length(p);
     float h=clamp(abs(elevation),.035,1.);
     p.y*=sign(elevation+.00001);
     vec2 d=p/max(b,.001);
     float slope=max(.001,length(vec2(d.x,d.y/h)));
     float mu=d.y*sqrt(1.-h*h)/(h*slope);
     float a=atan(d.y/h,d.x);
     // b² ≈ (r/slope)² + k r. Far-side rays are deflected more.
     float k=.28*(1.+mu)*(1.+mu);
     float r=2.*b*b/(sqrt(k*k+4.*b*b/(slope*slope))+k+.0001);
     float boost=pow(1.-.51*d.x*sqrt(1.-h*h),2.4);
     vec3 col=disk(r,a,boost);
     float secondary=1.045+.24*max(-d.y,0.)*(1.-h);
     col+=.64*disk(1.69+3.5*(b-1.035)/(secondary-.99),-a,boost);
     float edge=abs(b-1.);
     col+=vec3(1.,.53,.22)*(.35*exp(-edge*11.)+2.6*exp(-edge*94.))*boost;
     col+=vec3(1.,.25,.052)*(.16*exp(-abs(p.y)*2.1-abs(p.x)*.55)+.067*exp(-edge*1.15))*boost;
     col*=smoothstep(.96,1.,b);
     gl_FragColor=vec4(col,max(1.-smoothstep(1.,1.1,b),min(1.,col.r*4.)));
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
   }`,
    }),
  );
  const normal = vec(0.13, 1, 0.04).normalize();
  return (t) => {
    screen.quaternion.copy(camera.quaternion);
    const axis = normal.clone().applyQuaternion(camera.quaternion.clone().invert());
    uniforms.elevation.value = axis.z;
    uniforms.time.value = t;
    screen.rotateZ(-Math.atan2(axis.x, axis.y));
  };
}
function shell(parent, size, tint, opacity) {
  const sphere = mesh(
    parent,
    new T.SphereGeometry(size, 96, 64),
    new T.ShaderMaterial({
      uniforms: {
        tint: { value: new T.Color(tint) },
        opacity: { value: opacity },
        cloud: { value: gasMap() },
      },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: vertex,
      fragmentShader: `varying vec2 st;varying float limb;
   uniform vec3 tint; uniform float opacity; uniform sampler2D cloud;
   void main(){
    float wisps=texture2D(cloud,fract(st*vec2(9.,5.))).a;
    gl_FragColor=vec4(tint,(pow(limb,2.)+.05+wisps*.5)*opacity);
   }`,
    }),
  );
  return sphere;
}
function nebula(id) {
  const cloud = group(world),
    nova = id === 9,
    planetary = id === 4;
  function gas(i) {
    const a = random() * tau,
      b = scatter(),
      h = scatter();
    if (planetary) {
      const r = (i % 3 === 0 ? 1.5 : 2.42) + b * 0.28 + 0.14 * sin(7 * a);
      return [r * cos(a), r * sin(a) * 0.79, h * 1.54, r < 2 ? 0x39dfff : i % 4 ? 0xff5634 : 0xe39aff];
    }
    if (nova) {
      const r = 2.1 + 0.32 * sin(11 * a) + 0.47 * b;
      return [r * cos(a), r * sin(a), h * 2.44, i % 4 === 0 ? 0x689bff : i % 3 ? 0xff5637 : 0xffb84a];
    }
    const x = scatter() * 3.45;
    const y = 0.56 * sin(x * 1.36) + x * 0.26 + b * 1.4;
    return [
      x,
      y,
      h * 2.4,
      y - x * 0.26 > 0.5 ? 0xdc4868 : x < -0.5 ? 0x796dfd : x < 1.7 ? 0x37cfff : 0xff774c,
    ];
  }
  motes(cloud, 1550, (i) => [...gas(i), 0.4 + random() * 1.53, id === 0 ? 0.18 : 0.072], gasMap());
  motes(cloud, 4400, (i) => [...gas(i), 0.038 + random() ** 4 * 0.17, 0.26 + random() * 0.47], glowMap());
  if (id === 0) {
    motes(
      cloud,
      106,
      (i) => {
        const x = scatter() * 4;
        return [
          x,
          0.55 * sin(x * 1.36) + x * 0.26 + scatter() * 0.41,
          0.9 + scatter(),
          0x110b2b,
          1.1,
          0.7,
        ];
      },
      gasMap(),
      false,
    ).material.uniforms.opacity.value = 0.58;
    for (let i = 0; i < 24; i++) {
      const star = glow(cloud, i % 2 ? 0xffdfa9 : 0x97e3ff, 0.16 + random() ** 3 * 0.65);
      star.position.set(...gas(i).slice(0, 3));
      glow(star, 0xffffff, 0.19);
    }
  } else {
    for (const [r, color] of [
      [1.58, 0x32cfff],
      [2.16, 0xad79ff],
      [2.68, 0xff7b41],
      [3.16, 0xf05142],
    ]) {
      const wave = shell(cloud, r, color, 0.39);
      if (planetary) wave.scale.set(1, 0.77, 1.27);
    }
    globe(world, 14, nova ? 0.26 : 0.15);
    if (nova) {
      motes(
        cloud,
        4600,
        (i) => [
          ...vec()
            .randomDirection()
            .multiplyScalar(0.66 + random() * 2.64)
            .toArray(),
          i % 3 ? 0xff9462 : 0x70cbff,
          0.1,
          0.68,
        ],
        glowMap(),
      );
      for (let i = 0; i < 230; i++) {
        const p = vec()
          .randomDirection()
          .multiplyScalar(1 + random() * 2.35);
        line(
          cloud,
          [p.clone().multiplyScalar(0.62 + random() * 0.33), p],
          i % 3 ? 0xff7741 : 0xaadeff,
          0.45,
        );
      }
    }
  }
  const flare = glow(world, nova ? 0xffcb90 : 0x81d5ff, 4, 0.55);
  return (t) => {
    cloud.rotation.y = sin(t * 0.23) * 0.38;
    cloud.rotation.z = 0.21 + t * 0.018;
    if (nova) {
      const age = (t + 2.7) % 6;
      cloud.scale.setScalar(0.16 + 0.22 * age);
      const f = Math.min(1, 6 - age);
      cloud.children.forEach((n) => {
        if (n.material.uniforms) n.material.uniforms.opacity.value = (n.isPoints ? 1 : 0.38) * f;
        else n.material.opacity = 0.45 * f;
      });
      flare.scale.setScalar(3 + 8 * Math.exp(-age * 0.82));
      flare.material.opacity = 1.45;
    }
  };
}
function pulsar() {
  const spin = group(world),
    magnet = group(spin);
  spin.rotation.x = 0.11;
  magnet.rotation.z = 0.65;
  globe(spin, 14, 0.48);
  for (const l of [1.38, 2.16, 2.96])
    for (let i = 0; i < 12; i++) {
      const phi = (i * tau) / 12;
      line(
        magnet,
        Array.from({ length: 101 }, (_, j) => {
          const a = (j * Math.PI) / 100,
            r = l * sin(a) ** 2;
          return vec(r * sin(a) * cos(phi), r * cos(a), r * sin(a) * sin(phi));
        }),
        i % 2 ? 0x80ebff : 0x618bff,
        0.64,
      );
    }
  for (const sign of [-1, 1]) {
    motes(
      magnet,
      1200,
      () => {
        const h = random() * 4.5,
          w = h * (0.014 + 0.11 * random() ** 3);
        return [
          scatter() * w,
          h * sign,
          scatter() * w,
          random() < 0.3 ? 0x5e74ff : 0x43eaff,
          0.13 + h * 0.073,
          0.42 * (1 - h / 4.5),
        ];
      },
      glowMap(),
    );
    for (const w of [0.18, 0.64]) {
      const beam = mesh(
        magnet,
        new T.ConeGeometry(w, 4.6, 48, 1, true),
        new T.ShaderMaterial({
          transparent: true,
          blending: T.AdditiveBlending,
          depthWrite: false,
          side: T.DoubleSide,
          vertexShader: vertex,
          fragmentShader: `varying vec2 st;varying float limb;
      void main(){gl_FragColor=vec4(.15,.54,1.,st.y*st.y*(1.-limb)*.7);}`,
        }),
      );
      beam.position.y = sign * 2.3;
      beam.rotation.z = sign > 0 ? Math.PI : 0;
    }
  }
  return (t) => (spin.rotation.y = t * 2.75);
}
function protostar() {
  const disk = group(world);
  disk.rotation.z = -0.28;
  motes(
    disk,
    7500,
    () => {
      const r = 0.83 + random() ** 1.85 * 3.34,
        a = 6 * Math.log(r) + scatter() * 0.72 + (Math.floor(random() * 3) * tau) / 3;
      return [
        cos(a) * r,
        scatter() * 0.22,
        sin(a) * r,
        r < 1.53 ? 0xffcd85 : r < 2.95 ? 0xff592a : 0x9a74ef,
        0.12 + random() * 0.38,
        0.23,
      ];
    },
    glowMap(),
  );
  globe(disk, 0, 0.79);
  return (t) => (disk.rotation.y = t * 0.38);
}
export function stellar(id, inspect) {
  let animate;
  setup(
    (aspect) =>
      vec(0, id === 1 ? 0.44 : id === 11 ? 0.145 : 0.07, 1)
        .normalize()
        .multiplyScalar(
          id === 5
            ? max(7, 8.7 / aspect)
            : id === 11
              ? max(8.2, 14 / aspect)
              : max(id === 10 ? 15.6 : 11.4, 11.6 / aspect),
        ),
    (_, t) => animate?.(t),
  );
  if (id === 11) animate = blackHole();
  else if (id === 10) animate = pulsar();
  else if ([0, 4, 9].includes(id)) animate = nebula(id);
  else if (id === 1) animate = protostar();
  else if (id === 5) {
    const dwarf = globe(world, 14, 12000 / 12742),
      earth = globe(world, 3, 1);
    dwarf.position.x = -1.38;
    earth.position.x = 1.38;
    glow(dwarf, 0x4f99ff, 5, 1.5);
    label(dwarf, '白矮星 · 约 12,000 km');
    label(earth, '地球大小对比');
    animate = (t) => (earth.spin.rotation.y = 1.94 + t * 0.15);
  } else {
    const [type, size] = {
      2: [0, 2.4],
      3: [13, 2.76],
      6: [15, 1.69],
      7: [14, 2.12],
      12: [14, 2.85],
      8: [13, 3.04],
    }[id];
    const star = globe(world, type, size);
    if (id === 12) {
      motes(
        star,
        3100,
        () => {
          const p = vec()
            .randomDirection()
            .multiplyScalar(2.86 + random() ** 3 * 0.96);
          return [...p.toArray(), 0x3c85ff, 0.43, 0.49];
        },
        gasMap(),
      );
      glow(star, 0x4488ff, 14, 1.68);
    }
    if (id === 7) {
      glow(star, 0x377bff, 13, 1.15);
      motes(
        star,
        1100,
        () => [
          ...vec()
            .randomDirection()
            .multiplyScalar(2.28 + random() ** 4 * 0.9)
            .toArray(),
          0x407aff,
          0.14 + random() * 0.28,
          0.36,
        ],
        glowMap(),
      );
    }
    if (id === 8 || id === 3) {
      motes(
        star,
        1450,
        () => [
          ...vec()
            .randomDirection()
            .multiplyScalar(size + random() ** 3 * 0.57)
            .toArray(),
          0xff4817,
          0.52,
          0.67,
        ],
        gasMap(),
      );
    }
    animate = (t) => {
      star.spin.rotation.y = t * 0.14;
      if (type === 13) star.scale.setScalar(1 + 0.055 * sin(t * 1.7));
    };
  }
  onPick(world, () => {
    zoom(0.78);
    inspect?.();
  });
}
