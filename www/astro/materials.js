import { surfaces, relief as reliefIds } from './assets.js';
import * as T from 'three';
import { surface, noiseMap, cloudVolume } from './textures.js';

// Keep all lighting linear, including the HDR emission. OutputPass handles
// tone mapping and the display transfer function after bloom.
const vertexShader = `
  varying vec2 st;
  varying vec3 p, eye, n;
  void main(){
    st=uv;
    p=position;
    vec4 w=modelMatrix*vec4(position,1.);
    eye=cameraPosition-w.xyz;
    n=normalize(mat3(modelMatrix)*normal);
    gl_Position=projectionMatrix*viewMatrix*w;
  }`;
const header = `
  varying vec2 st;
  varying vec3 p, eye, n;
  uniform mat4 modelMatrix;
  uniform vec3 sun;
  uniform sampler2D bands;
  uniform float time;
  vec4 strip(float u) {
    float level=clamp(log2(max(1.,4096.*fwidth(u)))-.75,0.,11.);
    return textureLod(bands,vec2(u,.5),level);
  }
`;
function shader(uniforms, fragment, options = {}) {
  return new T.ShaderMaterial({
    vertexShader,
    uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, { value }])),
    fragmentShader:
      header +
      fragment +
      `
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
    ...options,
  });
}

export function planet(id, sun) {
  const earth = id === 3;
  const tint = { 13: 0xffe1cf, 14: 0xd7edff, 15: 0xe68858, 16: 0x967e6f, proximaB: 0xffaa7d }[id];
  const ice = { enceladus: 0xf2fcff, titania: 0xb7aaa1, miranda: 0xcbc4b8, triton: 0xffd4c2 }[id];
  const relief = reliefIds.includes(id) || !!tint || !!ice;
  const brightness = {
    1: 1.75,
    2: 1.1,
    3: 1.52,
    4: 1.42,
    5: 1.34,
    6: 1.05,
    8: 1.68,
    10: 0.84,
    11: 1.26,
    13: 1.62,
    14: 1.52,
    15: 1.08,
    16: 0.85,
  };
  return shader(
    {
      sun,
      day: surface(ice ? 'eris' : id === 'proximaB' ? 'rock' : id),
      gain: brightness[id] ?? 1.28,
      lunarOffset: 10,
      ...(id === 'titan' && { terrain: noiseMap(), haze: 1 }),
      fill: 0.008,
      variance: relief && !earth ? 0.32 : 0.11,
      tint: new T.Color(ice ?? tint ?? 0xffffff),
      relief: relief ? surface(ice || tint ? 'rock_normal' : surfaces[id] + '_normal') : null,
      bands: id === 6 ? surface('saturn_ring') : null,
      lights: earth ? surface('earth_night') : null,
      water: earth ? surface('earth_specular') : null,
      clouds: earth ? surface('earth_clouds') : null,
      drift: 0,
    },
    `
    uniform sampler2D day, relief, lights, water, clouds;
    uniform vec3 tint;
    uniform float gain, lunarOffset, drift, variance, fill;
    #ifdef TITAN
      uniform float haze;
      uniform sampler2D terrain;
    #endif
    void main(){
      vec3 V=normalize(eye), N=normalize(n), L=normalize(sun);
      vec3 color=texture2D(day,st).rgb*tint;
      #ifdef ICE
        vec3 q=normalize(p);
        float ridge=sin(q.x*24.+q.z*9.+3.*sin(q.y*13.+q.x*6.)+color.g*4.);
        float iceColor=.48+.68*color.g-.15*smoothstep(.965,1.,ridge);
        #ifdef MIRANDA
          float oval=length(q.yz*vec2(1.,1.4)-vec2(.17,.35))+.042*sin(17.*q.y);
          iceColor*=.76+.18*cos(144.*oval)*smoothstep(.65,.87,q.x);
        #endif
        #ifdef TRITON
          float cap=smoothstep(.18,.28,-q.y+.19*sin(13.*q.z)+.08*ridge);
          iceColor*=.61+.52*cap;
        #endif
        #ifdef ENCELADUS
          float stripes=sin(51.*q.x+1.2*sin(q.z*11.));
          iceColor-=.22*smoothstep(.87,.99,-q.y)*smoothstep(.68,.98,stripes);
        #endif
        color=iceColor*tint;
      #endif
      #ifdef VESTA
        // Keep the albedo subdued so the sculpted central peak reads in relief.
        color=mix(color,vec3(.31,.25,.205),.58);
      #endif
      #ifdef TITAN
        vec3 q=normalize(p);
        float basins=texture2D(terrain,q.xz*.72).r;
        float coast=texture2D(terrain,q.xz*3.).r;
        float lake=smoothstep(.51,.55,basins+.34*(coast-.5)+2.*(abs(q.y)-.92));
        vec3 land=vec3(.66,.39,.14)*(.25+basins+.36*coast);
        vec3 ground=mix(land,vec3(.018,.046,.068),lake);
        color=mix(ground,vec3(.78,.55,.295)*(.63+.37*color.g),haze);
      #endif
      float incidence=dot(N,L), sky=smoothstep(-.105,.16,incidence);
      float shadow=1.;
      #ifdef RELIEF
        vec3 T=normalize(cross(normalize(mat3(modelMatrix)[1]),N));
        vec3 B=cross(N,T);
        vec3 bump=texture2D(relief,st).xyz*2.-1.;
        #ifdef EARTH
          bump.xy*=vec2(2.7,-2.7);
        #else
          bump.xy*=.69;
        #endif
        #ifdef FROST
          bump.xy*=.47;
        #endif
        #ifdef VESTA
          bump.xy*=.58;
        #endif
        N=normalize(mat3(T,B,N)*bump);
      #endif
      #ifdef RINGS
        vec3 axis=normalize(mat3(modelMatrix)[1]);
        float t=-dot(n,axis)/dot(axis,L);
        float u=(length(normalize(n)+t*L)-1.18)/1.12;
        float a=strip(u).a;
        if(t>0. && u>0. && u<1.) shadow=1.-a*.92;
      #endif
      float mu=max(0.,dot(N,L));
      // Oren-Nayar diffuse. Projecting both directions onto the tangent
      // plane avoids evaluating the two azimuths at grazing angles.
      float nv=max(.001,dot(V,N));
      float A=1.-.5*variance/(variance+.33);
      float roughScatter=.45*variance/(variance+.09);
      float scatter=A+roughScatter*max(0.,dot(V,L)-mu*nv)/max(mu,nv);
      vec3 spec=vec3(0.);
      vec3 city=vec3(0.);
      #ifdef EARTH
        float sea=texture2D(water,st).r;
        color*=mix(vec3(1.),vec3(.45,.66,.77),sea);
        vec2 shift=vec2(dot(L,T),2.*dot(L,B))*.0013/(.28+mu);
        float cover=texture2D(clouds,st+vec2(drift,0.)+shift,1.15).r;
        shadow=1.-.68*smoothstep(.09,.78,cover);
        vec3 light=texture2D(lights,st).rgb;
        float gold=max(0.,light.r-.55*light.b-.002);
        city=vec3(1.,.435,.098)*gold*12.*(1.-smoothstep(-.23,.025,incidence));
        // GGX water glint with Schlick Fresnel and Smith masking.
        vec3 H=normalize(V+L);
        float nh=max(0.,dot(N,H));
        float d=1.-.988*nh*nh;
        float f=.022+.978*pow(1.-max(0.,dot(H,V)),5.);
        spec=vec3(.94,.97,1.)*sea*mu*.012*f/(4.*d*d*(.95*nv+.05)*(.95*mu+.05));
      #endif
      #ifdef FROST
        spec=vec3(.22,.26,.3)*pow(max(0.,dot(normalize(V+L),N)),24.)*mu;
      #endif
      vec3 lit=(color*gain*1.13*mu*scatter+spec)*sky*shadow;
      vec3 result=min(lit,vec3(1.07))+color*fill+city;
      #ifdef EARTH
        float dusk=exp(-350.*incidence*incidence);
        result+=vec3(.058,.018,.003)*dusk*(.35+.65*pow(1.-min(nv,1.),2.));
        result+=vec3(.007,.045,.145)*sky*pow(1.-min(nv,1.),2.);
      #endif
      #ifdef TITAN
        result+=haze*vec3(.16,.091,.039)*smoothstep(-.39,.5,incidence);
      #endif
      if(abs(lunarOffset)<3.){
        float d=length(vec2(n.y*.48,n.z*.48+lunarOffset));
        vec3 copper=color*vec3(1.22,.177,.052)*(.42+.76*d);
        result=mix(copper,result,smoothstep(.82,1.52,d));
      }
      gl_FragColor=vec4(result,1.);
    `,
    {
      defines: {
        ...(earth && { EARTH: 1 }),
        ...(id === 13 && { VESTA: 1 }),
        ...((ice || [14, 15].includes(id)) && { FROST: 1 }),
        ...(ice && { ICE: 1, [id.toUpperCase()]: 1 }),
        ...(relief && { RELIEF: 1 }),
        ...(id === 6 && { RINGS: 1 }),
        ...(id === 'titan' && { TITAN: 1 }),
      },
    },
  );
}

export function weather(sun) {
  return shader(
    { sun, clouds: surface('earth_clouds') },
    `
    uniform sampler2D clouds;
    void main(){
      float alpha=texture2D(clouds,st).r;
      float a=dot(normalize(n),normalize(sun));
      float day=smoothstep(-.07,.19,a);
      vec3 color=vec3(1.09,1.13,1.18)*(.004+1.26*pow(max(0.,a+.035),.62));
      float cover=smoothstep(.045,.81,alpha);
      gl_FragColor=vec4(color,cover*(.18+.79*day));
    `,
    { transparent: true, depthWrite: false },
  );
}

export function atmosphere(sun, color, strength, extent, earth) {
  return shader(
    { sun, tint: new T.Color(color), strength, extent, earth },
    `
    uniform vec3 tint;
    uniform float strength, extent;
    uniform bool earth;
    void main(){
      vec3 N=normalize(n), V=normalize(eye);
      // Closest approach of this sightline, in solid planet radii.
      float mu=dot(N,V);
      float h=extent*sqrt(max(0.,1.-mu*mu))-1.;
      vec3 tangent=normalize(N-mu*V);
      float light=dot(normalize(sun),normalize(mix(N,tangent,.76)));
      float lit=smoothstep(-.22,.63,light);
      float rim=exp(min(h*22.,-h*5.75/(extent-1.)))*smoothstep(0.,.095,mu);
      vec3 scatter=tint*(.025+lit);
      if(earth){
        scatter+=vec3(.22,.32,.39)*lit*exp(-abs(h)*138.);
        scatter+=vec3(.125,.039,.006)*exp(-light*light*76.);
      }
      gl_FragColor=vec4(scatter*strength,rim);
    `,
    { transparent: true, depthWrite: false, blending: T.AdditiveBlending },
  );
}

export function rings(sun) {
  return shader(
    { sun, bands: surface('saturn_ring') },
    `
    void main(){
      vec3 L=normalize(sun);
      vec3 point=mat3(modelMatrix)*p/length(mat3(modelMatrix)[0]);
      float impact=length(point-L*min(0.,dot(L,point)));
      float umbra=smoothstep(.991,1.009,impact);
      vec4 ice=strip(st.x);
      float forward=pow(max(0.,dot(-L,normalize(eye))),5.);
      float light=(.038+umbra*(2.35+3.*forward));
      gl_FragColor=vec4(ice.rgb*vec3(1.12,1.,.88)*light,1.-pow(1.-ice.a,1.35));
    `,
    { transparent: true, depthWrite: false, side: T.DoubleSide, forceSinglePass: true },
  );
}

export function star(id) {
  return shader(
    {
      grain: surface(0),
      noiseTex: noiseMap(),
      time: 0,
      convection: id === 'supergiant' ? cloudVolume() : null,
    },
    `
    uniform sampler2D grain,noiseTex;
    #ifdef SUPERGIANT
      uniform highp sampler3D convection;
    #endif
    void main(){
      float mu=clamp(dot(normalize(n),normalize(eye)),0.,1.);
      float f=texture2D(noiseTex,st*vec2(23.,12.)+vec2(time*.009,0.)).r;
      vec2 v=st+.0015*vec2(sin(time*.7+f*7.),cos(f*9.-time*.5));
      vec3 hot=texture2D(grain,v).rgb;
      float cells=texture2D(noiseTex,v*vec2(47.,22.)-time*.011).r;
      float heat=(.11*f+.89*hot.g)*(.38+.73*cells+.5*f);
      float limb=.19+.81*pow(mu,.57);
      #ifdef BLUE
        vec3 c=mix(vec3(.13,.51,1.3),vec3(1.18,1.49,2.1),pow(mu,1.8));
        c*=.89+.25*heat+.32*(f-.5)+.24*(cells-.5);
      #elif defined(SUPERGIANT)
        // Slow, large rising cells and narrow cooler downflows.
        vec3 q=normalize(p)*.78+vec3(.009,-.014,.003)*time;
        float large=texture(convection,q).r;
        float roll=texture(convection,2.6*q+large*.21-time*.006).r;
        float cell=smoothstep(.25,.78,large+.53*(roll-.5));
        float hotSpot=cell*cell*(.53+heat*.65+.48*roll);
        vec3 c=vec3(.42+2.72*hotSpot,.018+.46*hotSpot*hotSpot,.006+.05*hotSpot);
      #elif defined(ORANGE)
        vec3 c=vec3(.53+heat*3.1,.04+.78*heat,.08*heat);
      #elif defined(RED)
        vec3 c=vec3(.72+heat*3.3,.019+.47*heat*heat,.009*heat);
      #else
        vec3 c=vec3(hot.r*.64+heat*2.8,heat*1.26,.008+.38*heat*heat);
      #endif
      gl_FragColor=vec4(c*limb,1.);
    `,
    { defines: id ? { [id.toUpperCase()]: 1 } : {} },
  );
}

// Optically thin emission outside the photosphere. Sample along radial
// directions so the fine streamers stay attached as the observer orbits.
export function halo(id, extent) {
  return shader(
    { extent, turbulence: noiseMap() },
    `
    uniform float extent;
    uniform sampler2D turbulence;
    void main(){
      vec3 V=normalize(eye), N=normalize(n);
      float mu=dot(N,V);
      float h=max(0.,extent*sqrt(max(0.,1.-mu*mu))-1.);
      #ifdef BLUE
        vec3 c=vec3(.27,.55,1.)*(.82*exp(-h*33.)+.14*exp(-h*7.));
      #else
        vec3 dir=normalize((N-mu*V)*mat3(modelMatrix));
        vec2 uv=vec2(atan(dir.z,dir.x)/6.283185,dir.y*.32);
        float plume=texture2D(turbulence,uv*2.+h*.034).r;
        float fine=texture2D(turbulence,uv*15.+h*.16).r;
        float stream=pow(max(.01,plume+.46*fine),4.);
        float light=.69*exp(-h*41.)+.085*exp(-h*8.);
        light+=.145*stream*exp(-h*(7.-4.*plume));
        vec3 c=vec3(1.,.34,.085)*light;
      #endif
      gl_FragColor=vec4(c,smoothstep(0.,.34,-mu));
    `,
    {
      defines: id ? { [id.toUpperCase()]: 1 } : {},
      side: T.BackSide,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    },
  );
}

// Seeds move along two different trajectories. Each stream combines a soft
// envelope with much smaller grains at the same velocity.
export function tailMaterial(dust, age) {
  return new T.ShaderMaterial({
    uniforms: { age, pixels: { value: 1 }, activity: { value: 1 } },
    defines: dust ? { DUST: 1 } : {},
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      uniform float age, pixels, activity;
      attribute float grain;
      varying float flux;
      void main(){
        #ifdef DUST
          float u=fract(position.x+age*.044);
          vec3 p=vec3(6.6*u,.56*u-2.92*u*u,0.);
          float spread=.09+.53*u;
        #else
          float u=fract(position.x+age*.128);
          vec3 p=vec3(7.72*u,1.64*u,0.);
          float spread=.056+.142*u;
          p.y+=.017*u*sin(u*49.-age*6.2);
        #endif
        p.yz+=position.yz*spread;
        vec4 v=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*v;
        float width=grain<.4 ? spread*2.4 : .009+.025*grain;
        gl_PointSize=clamp(width*pixels*projectionMatrix[1][1]/(-v.z),1.2,280.);
        flux=activity*(grain<.4 ? .042 : .48)*pow(1.-u,1.56);
      }`,
    fragmentShader: `
      varying float flux;
      void main(){
        vec2 q=gl_PointCoord-.5;
        #ifdef DUST
          vec3 tint=vec3(1.55,.82,.24);
        #else
          vec3 tint=vec3(.055,.66,2.15);
        #endif
        gl_FragColor=vec4(tint,flux*exp(-dot(q,q)*19.));
      }`,
  });
}
