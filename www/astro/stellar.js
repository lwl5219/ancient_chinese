import { tr } from './i18n.js';
import * as T from 'three';
import {
  vec,
  world,
  group,
  mesh,
  model,
  compact,
  setup,
  limitZoom,
  globe,
  glow,
  motes,
  onPick,
  zoom,
  camera,
  label,
  tau,
} from './view.js';
import { glowMap, gasMap, diskMap, surface, noiseMap, cloudVolume, geometry } from './textures.js';
const { cos, sin, random, max } = Math;
const scatter = () => random() + random() + random() - 1.5;
const vertex = `varying vec2 st;varying float limb;
 void main(){
  vec3 point=position;
  #ifdef AURA
    point+=.05*normal;
  #endif
  vec4 p=modelViewMatrix*vec4(point,1.);
  limb=1.-abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz)));
  st=uv;
  gl_Position=projectionMatrix*p;
 }`;

// Schwarzschild null geodesics in the plane spanned by the radial vector
// and the initial ray. Units are Schwarzschild radii, u = 1/r. The nodes
// of this plane with the equatorial disk are exactly pi radians apart.
function blackHole(state) {
  const uniforms = {
    plasma: { value: diskMap() },
    jet: { value: 0 },
    warmth: { value: 0 },
    guide: { value: 0 },
    time: { value: 0 },
    sky: { value: surface('sky') },
  };
  const screen = mesh(
    world,
    new T.PlaneGeometry(120, 120),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms,
      defines: { STEPS: compact ? 84 : 156 },
      vertexShader: `
      varying vec3 ray;
      void main(){
        vec4 w=modelMatrix*vec4(position,1.);
        ray=w.xyz-cameraPosition;
        gl_Position=projectionMatrix*viewMatrix*w;
      }`,
      fragmentShader: `
      varying vec3 ray;
      uniform sampler2D plasma,sky;
      uniform float time, jet, warmth, guide;
      const float PI=3.14159265, critical=2.598076;
      const vec3 axis=vec3(.099504,.995037,0.);
      vec3 disk(float r,vec3 pos,float spin){
        float x=(r-3.)/10.;
        float v=log(r/3.)*.63;
        float a=atan(pos.z,pos.x)/6.283185;
        // Integer winding counts keep the azimuth periodic. Differential
        // motion between octaves avoids unbounded winding of the map.
        vec3 eddy=textureLod(plasma,vec2(a-.024*time-.54*v,v),.45).rgb;
        vec3 flow=textureLod(plasma,vec2(3.*a-.11*time-.86*v,v+.025*eddy.r),.45).rgb;
        float strands=sin(318.*v+6.*flow.b+5.*eddy.r);
        float density=.57+.68*eddy.b+.82*eddy.r+.39*flow.r+.66*flow.g+.12*strands;
        float heat=smoothstep(-.075,.038,x)*(1.-smoothstep(.23,1.,x))*pow(3./r,2.18);
        // Frequency shift for circular Schwarzschild emitters, rs=1.
        // spin = Lz/E. Specific intensity transforms with the cube of g.
        float g=sqrt(1.-1.5/r)/(1.-spin/sqrt(2.*r*r*r));
        float temperature=clamp(.47+1.18*(g-.79)-1.62*x+.21*eddy.r,0.,1.);
        vec3 tint=mix(vec3(1.,.087,.012),vec3(1.,.62,.245),temperature);
        tint=mix(tint,vec3(.81,.92,1.),smoothstep(.76,1.,temperature));
        return tint*heat*density*density*g*g*g*1.87*
          mix(vec3(1.),vec3(1.28,.76,.56),warmth);
      }
      // Sample the celestial sphere only along escaped, deflected rays.
      // A 3D grid gives the fine stars no equirectangular pole or UV seam.
      vec3 skyLight(vec3 d){
        vec2 uv=vec2(atan(d.z,d.x)/6.283185+.5,asin(clamp(d.y,-1.,1.))/PI+.5);
        vec3 field=textureLod(sky,uv,1.).rgb;
        vec3 p=d*98.,cell=floor(p);
        vec3 hash=fract(cell*.1031);
        hash+=dot(hash,hash.yzx+33.33);
        float seed=fract((hash.x+hash.y)*hash.z);
        vec3 delta=fract(p)-.5;
        float star=smoothstep(.9,1.,seed)*exp(-dot(delta,delta)*60.);
        return vec3(.004,.006,.012)+field*.065+.53*star*mix(vec3(1.,.74,.54),vec3(.6,.81,1.),fract(seed*72.));
      }
      // Approximate optically thin outflow outside the shadow. Project the
      // sightline onto the jet axis to find its closest approach to the spine.
      vec3 outflow(vec3 d,vec3 origin){
        float c=dot(d,axis);
        float z=(dot(origin,axis)-c*dot(origin,d))/max(.00001,1.-c*c);
        float along=dot(z*axis-origin,d);
        float h=abs(z);
        if(along<0. || h>14.)return vec3(0.);
        float w=.14+.071*h;
        float r=length(origin+along*d-z*axis)/w;
        float flow=textureLod(plasma,vec2(r*.17,h*.16-time*.79),1.).g;
        float knot=pow(.5+.5*sin(4.2*h-time*11.+flow*2.),6.);
        float beam=exp(-r*r*5.)*(1.4+knot+flow)+.66*exp(-r*r*.48)*(.24+flow+knot*.4);
        float fade=smoothstep(1.7,3.5,h)*(1.-smoothstep(6.,14.,h));
        float boost=1./(1.+.58*c*sign(z));
        return mix(vec3(.64,1.5,2.9),vec3(.08,.39,1.9),smoothstep(2.,8.,h))
          *beam*fade*boost*boost;
      }
      float acceleration(float u){return u*(1.5*u-1.);}
      void main(){
        vec3 d=normalize(ray), er=normalize(cameraPosition);
        float R=max(1.01,length(cameraPosition)*critical);
        float cs=dot(d,er), sn=max(1.e-6,length(cross(d,er)));
        vec3 et=(d-er*cs)/sn;
        float u=1./R, du=-cs*sqrt(1.-u)/sn*u;
        float impact=R*sn/sqrt(1.-u);
        float pixel=max(.004,fwidth(impact));
        float hit=mod(atan(-dot(er,axis),dot(et,axis)),PI);
        vec3 node=er*cos(hit)+et*sin(hit);
        float spin=dot(cross(er,et),axis)*impact;
        float h=12.6/float(STEPS);
        float phi=0.,visibility=1.;
        vec3 col=vec3(0.);
        for(int i=0;i<STEPS;i++){
          // Fourth-order integration of u'' + u = 3u²/2. Small
          // phase error is important near the unstable photon orbit.
          float prev=u;
          float k1=acceleration(u);
          float k2=acceleration(u+.5*h*du);
          float k3=acceleration(u+.5*h*du+.25*h*h*k1);
          float k4=acceleration(u+h*du+.5*h*h*k2);
          u+=h*du+h*h*(k1+k2+k3)/6.;
          du+=h*(k1+2.*k2+2.*k3+k4)/6.;
          phi+=h;
          // Optically thin hot plasma near r=1.5. Long grazing paths
          // accumulate light over successive turns, even behind the disk.
          float residence=abs(.5*(prev+u)-2./3.);
          float emission=(1.-smoothstep(.016,.1,residence))*(1.-smoothstep(.016,.083,abs(du)));
          float shift=clamp(.5+.19*spin,0.,1.);
          vec3 color=mix(vec3(.82,.25,.06),vec3(1.32,.98,.6),shift);
          col+=visibility*color*emission*h*(.34+.89*shift);
          if(phi>=hit){
            float inv=mix(u,prev,(phi-hit)/h);
            if(inv>1./13. && inv<.445){
              col+=visibility*disk(1./inv,node,spin);
              // Fade the optical depth with the emissivity. A hard cutoff
              // in the front disk would slice through its secondary image.
              float column=smoothstep(1./13.,.131,inv)*(1.-smoothstep(.31,.445,inv))*.87;
              visibility*=1.-column;
            }
            hit+=PI;
            node=-node;
          }
          if(u>=1. || u<=0.)break;
        }
        if(u<=0.){
          float angle=phi-u/du;
          col+=skyLight(cos(angle)*er+sin(angle)*et)*visibility;
        }
        if(jet>.001){
          col+=outflow(d,er*R)*jet*smoothstep(critical,critical+.45,impact);
        }
        // A face-on ruler, independent of the lensed photon ring.
        if(guide>.001){
          float r=R*sn/max(.001,-cs);
          float width=max(.012,pixel);
          float horizon=1.-smoothstep(.2*width,1.45*width,abs(r-1.));
          float orbit=1.-smoothstep(.2*width,1.45*width,abs(r-30./128.));
          col+=guide*(horizon*vec3(1.,.57,.18)+orbit*vec3(.15,.84,1.));
        }
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
  );
  limitZoom(1.8);
  return (t, dt) => {
    const blend = (key, value) => {
      const u = uniforms[key];
      u.value = T.MathUtils.damp(u.value, value, 5, dt);
    };
    blend('jet', state.hole?.jets ? 1 : 0);
    blend('warmth', state.hole?.id === 'sgr' ? 1 : state.hole?.jets ? -0.65 : 0);
    blend('guide', state.hole?.jets && state.guide ? 1 : 0);
    screen.quaternion.copy(camera.quaternion);
    uniforms.time.value = t;
  };
}
function nebula() {
  const cloud = group(world);
  function gas() {
    const h = scatter(),
      b = scatter();
    const x = scatter() * 3.45;
    const y = 0.56 * sin(x * 1.36) + x * 0.26 + b * 1.4;
    return [
      x,
      y,
      h * 2.4,
      y - x * 0.26 > 0.5 ? 0xdc4868 : x < -0.5 ? 0x796dfd : x < 1.7 ? 0x37cfff : 0xff774c,
    ];
  }
  motes(cloud, 1550, (i) => [...gas(i), 0.4 + random() * 1.53, 0.12], gasMap());
  motes(
    cloud,
    4400,
    (i) => [...gas(i), 0.038 + random() ** 4 * 0.17, 0.26 + random() * 0.47],
    glowMap(),
  );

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
  return (t) => (cloud.rotation.y = 0.36 * sin(t * 0.23));
}
// Extract thin cooling filaments as contours on two corrugated shock fronts.
// They survive close inspection without increasing the volume sample count.
function shockFronts(parent) {
  const surface = new T.IcosahedronGeometry(1, compact ? 23 : 48);
  const points = surface.attributes.position;
  const xyz = [],
    rgb = [];
  const sample = (p, layer) => {
    const { x, y, z } = p;
    const warp = sin(6 * x + 4 * y) * cos(8 * z - y) + 0.41 * sin(17 * y - 11 * z + layer);
    const density = sin(14 * x + 2 * warp) + cos(12 * y + 3 * warp + layer) + sin(18 * z + warp);
    const ripple = 0.17 * sin(56 * x - 49 * y + 8 * warp) + 0.1 * cos(111 * z + 28 * x);
    const radius = 0.89 - 0.13 * layer + 0.086 * warp + 0.062 * ripple;
    p.multiplyScalar(radius).multiply(vec(3.12, 2.29, 2.14));
    return density + ripple;
  };
  for (let layer = 0; layer < 2; layer++) {
    const triangle = [vec(), vec(), vec()];
    for (let i = 0; i < points.count; i += 3) {
      const values = triangle.map((p, k) => sample(p.fromBufferAttribute(points, i + k), layer));
      for (let j = 0; j < 3; j++) {
        const k = (j + 1) % 3;
        if (values[j] < 0 === values[k] < 0) continue;
        const p = triangle[j].clone().lerp(triangle[k], values[j] / (values[j] - values[k]));
        const flux = (0.52 + 0.48 * sin(5 * p.y - 2 * p.x + 6 * p.z)) ** 2;
        const tint = new T.Color(p.y + 0.35 * sin(7 * p.x) > 0 ? 0xff8746 : 0x73dfff);
        xyz.push(p.x, p.y, p.z);
        rgb.push(...tint.multiplyScalar(flux).toArray());
      }
    }
  }
  surface.dispose();
  const lines = new T.BufferGeometry();
  lines.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  lines.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
  const material = new T.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  parent.add(new T.LineSegments(lines, material));
  return material;
}

function remnant(nova) {
  const gas = group(world);
  const uniforms = { cloud: { value: cloudVolume() }, age: { value: 0 }, opacity: { value: 1 } };
  // Integrate emission between the two intersections of each ray with the
  // bounding sphere. The sphere itself contributes no surface shading.
  mesh(
    gas,
    new T.SphereGeometry(4, 64, 48),
    new T.ShaderMaterial({
      defines: { ...(nova && { NOVA: 1 }), SAMPLES: compact ? 34 : 92 },
      uniforms,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      side: T.BackSide,
      blending: T.AdditiveBlending,
      vertexShader: `
      varying vec3 farPoint, origin;
      void main(){
        farPoint=position;
        origin=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec3 farPoint, origin;
      uniform float age,opacity;
      uniform highp sampler3D cloud;
      float noiseAt(vec3 p){return texture(cloud,p).r-.5;}
      float band(float x,float width){
        float d=x/width;
        return exp(-d*d);
      }
      vec3 emission(vec3 q){
        float r=length(q);
        if(r>1.32) return vec3(0.);
        float a=noiseAt(q*.68+age*.002);
        float b=noiseAt(q.yzx*1.56+.16*a);
        float f=noiseAt(q.zxy*3.2+vec3(b,a,-a)*.24);
        float fine=noiseAt(q*7.3+vec3(a,b,f)*.22);
        float turbulence=a+.51*b+.28*f+.14*fine;
        float fade=1.-smoothstep(1.04,1.29,r);
        #ifdef NOVA
          // Fragmented shock fronts surround a blue synchrotron nebula.
          float shell=r+.38*a+.13*b+.055*f+.025*fine;
          float knots=smoothstep(-.055,.25,b+.44*f);
          float lace=band(shell-.86,.033)+.52*band(shell-.72,.027);
          float thread=band(a+.26*b+.11*f+.14*q.x,.036)*band(shell-.74,.19);
          vec3 tint=mix(vec3(.055,.74,1.45),vec3(1.65,.26,.052),
                        smoothstep(-.13,.11,a+.45*q.y-.21*q.x));
          vec3 c=tint*(.085*band(shell-.84,.17)+1.42*lace)*(.032+knots);
          c+=vec3(1.34,.48,.15)*thread*(.18+knots*1.15);
          c+=vec3(.035,.18,.49)*band(shell,.55)*max(0.,.31+1.6*b+.55*f);
        #else
          float shell=r+.28*turbulence;
          float cavity=smoothstep(.15,.68,length(q.xy)+.22*turbulence);
          float knots=smoothstep(-.24,.28,b+.5*f+.18*fine);
          float edge=band(shell-.92,.064)+.78*band(shell-1.,.032);
          float inner=band(shell-.72,.105)+.47*band(shell-.58,.036);
          float threads=band(shell+.13*b-.805,.023);
          vec3 c=vec3(.013,.115,.29)*band(r,.62)*(.47+turbulence);
          c+=vec3(.007,.49,.48)*inner*(.12+.52*knots)*cavity;
          c+=vec3(.06,.78,.51)*threads*knots*cavity;
          c+=mix(vec3(1.12,.028,.073),vec3(1.39,.27,.052),knots)
            *edge*(.07+.52*knots)*max(0.,.68+2.3*a+.65*f)*cavity*cavity;
          c+=vec3(.46,.032,.087)*band(shell-1.07,.12)*knots*.24*cavity;
        #endif
        return c*fade;
      }
      void main(){
        vec3 d=normalize(farPoint-origin);
        float path=min(length(farPoint-origin),2.*dot(farPoint,d));
        float stepSize=path/float(SAMPLES);
        float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        vec3 p=farPoint-d*stepSize*(.15+.7*jitter);
        vec3 flux=vec3(0.);
        for(int i=0;i<SAMPLES;i++){
          flux+=emission(p/vec3(3.12,2.29,2.14));
          p-=d*stepSize;
        }
        gl_FragColor=vec4(flux*stepSize,opacity);
      }`,
    }),
  );
  const filaments = nova ? shockFronts(gas) : null;
  if (!nova) {
    // Use the Blender lobes as sites for the tenuous outer gas, spreading
    // each vertex's emission over a soft volume instead of drawing facets.
    geometry('nebula', (geo) => {
      const { position, color } = geo.attributes;
      motes(
        gas,
        position.count,
        (i) => [
          position.getY(i) * 0.99,
          position.getX(i) * 1.48,
          position.getZ(i) * 1.4,
          new T.Color().fromBufferAttribute(color, i),
          0.28 + random() * 0.59,
          0.008,
        ],
        gasMap(),
      );
      geo.dispose();
    });
  }
  gas.rotation.z = nova ? 0.56 : -0.47;
  globe(world, 'blue', nova ? 0.1 : 0.068);
  const flare = glow(world, 0x71bdff, 2.2, 0.38);
  return (t) => {
    uniforms.age.value = t;
    gas.rotation.y = 0.28 + 0.29 * sin(t * 0.18);
    if (nova) {
      const age = (t + 4) % 12;
      gas.scale.setScalar(0.17 + 0.76 * (1 - Math.exp(-age * 0.48)) + 0.019 * age);
      uniforms.opacity.value = 0.64 * Math.min(1, 12 - age);
      filaments.opacity = 0.73 * uniforms.opacity.value;
      flare.scale.setScalar(3 + 9 * Math.exp(-age * 0.7));
      flare.material.opacity = 1.56 / (1 + age * 0.48);
    }
  };
}

function pulsar() {
  const spin = group(world),
    magnet = group(spin);
  spin.rotation.x = 0.16;
  magnet.rotation.z = 0.62;
  globe(spin, 'blue', 0.46);
  const time = { value: 0 };
  for (const key of ['dipole', 'aura', 'jets']) {
    model(
      magnet,
      key === 'aura' ? 'dipole' : key,
      new T.ShaderMaterial({
        defines: key === 'jets' ? { JET: 1 } : key === 'aura' ? { AURA: 1 } : {},
        uniforms: { time, cloud: { value: noiseMap() } },
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        forceSinglePass: true,
        blending: T.AdditiveBlending,
        vertexShader: vertex,
        fragmentShader: `
        varying vec2 st;varying float limb;
        uniform float time;
        uniform sampler2D cloud;
        void main(){
          float v=st.y;
          #ifdef JET
            float wind=texture2D(cloud,vec2(st.x,v*.73-time*.36)).r;
            float flow=texture2D(cloud,vec2(st.x,v*1.9-time*.79+wind*.06)).r;
            float shock=pow(.5+.5*cos(v*46.-time*17.+wind*2.),5.);
            float beam=(.24+1.6*flow*flow+.39*shock)*pow(1.-limb,2.);
            beam*=pow(1.-v,1.06)*smoothstep(.0,.07,v);
            gl_FragColor=vec4(mix(vec3(.47,1.44,2.6),vec3(.08,.53,2.4),v),beam);
          #else
            float pulse=pow(.5+.5*sin(19.*v-time*3.5),4.);
            float flux=(.115+.39*pulse)*sin(3.14159*v);
            #ifdef AURA
              flux*=.14*(1.-limb);
            #else
              flux*=pow(1.-limb,2.);
            #endif
            gl_FragColor=vec4(.15,.56,1.35,flux);
          #endif
        }`,
      }),
    );
  }
  glow(spin, 0x468aff, 3.6, 0.36);
  return (t) => {
    spin.rotation.y = t * 1.28;
    time.value = t;
  };
}
function protostar() {
  const disk = group(world);
  disk.rotation.z = -0.28;
  motes(
    disk,
    16600,
    () => {
      const r = 0.83 + random() ** 1.85 * 3.34,
        a = 6 * Math.log(r) + scatter() * 0.72 + (Math.floor(random() * 3) * tau) / 3;
      return [
        cos(a) * r,
        scatter() * 0.22,
        sin(a) * r,
        r < 1.53 ? 0xffcd85 : r < 2.95 ? 0xff592a : 0x9a74ef,
        0.034 + random() * 0.26,
        0.158,
      ];
    },
    glowMap(),
  );
  motes(
    disk,
    2400,
    () => {
      const a = tau * random(),
        r = 0.92 + random() * 3.14;
      return [
        r * cos(a),
        0.21 * scatter(),
        r * sin(a),
        r < 2.4 ? 0xff7734 : 0x9265ed,
        0.34 + random() * 0.94,
        0.12,
      ];
    },
    gasMap(),
  );
  globe(disk, 0, 0.79);
  return (t) => (disk.rotation.y = t * 0.38);
}
export function stellar(id, inspect, state = {}) {
  let animate;
  setup(
    (aspect) =>
      vec(0, id === 1 ? 0.44 : id === 11 ? 0.138 : 0.07, 1)
        .normalize()
        .multiplyScalar(
          id === 5
            ? max(7, 8.7 / aspect)
            : id === 11
              ? max(7.48, 10.2 / aspect)
              : max(id === 10 ? 15.6 : 11.4, 11.6 / aspect),
        ),
    (dt, t) => animate?.(t, dt),
  );
  if (id === 11) animate = blackHole(state);
  else if (id === 10) animate = pulsar();
  else if (id === 0) animate = nebula();
  else if (id === 4 || id === 9) animate = remnant(id === 9);
  else if (id === 1) animate = protostar();
  else if (id === 5) {
    const dwarf = globe(world, 'blue', 12800 / 12742),
      earth = globe(world, 3, 1);
    dwarf.position.x = -1.38;
    earth.position.x = 1.38;
    earth.sun.subVectors(dwarf.position, earth.position).normalize();
    label(dwarf, tr('白矮星 · 直径约 12,800 km'));
    label(earth, tr('地球大小对比'));
    animate = (t) => (earth.spin.rotation.y = -2.44 + t * 0.056);
  } else {
    const [type, size] = {
      2: [0, 2.4],
      3: ['red', 2.76],
      6: ['dark', 1.69],
      7: ['blue', 2.12],
      12: ['blue', 2.85],
      8: ['red', 3.04],
    }[id];
    const star = globe(world, type, size);
    limitZoom(size * 1.12);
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
          0.42,
          0.41,
        ],
        gasMap(),
      );
    }
    animate = (t) => {
      star.spin.rotation.y = t * 0.14;
      if (type === 'red') star.scale.setScalar(1 + 0.055 * sin(t * 1.7));
    };
  }
  onPick(world, () => {
    zoom(0.78);
    inspect?.();
  });
}
