import { tr } from './i18n.js';
import * as T from 'three';
import { mesh, group, vec, label, line, rad } from './view.js';

// Scaled diagram. At conjunction the apex lies just beyond the near
// surface for totality, and in front of it for an annular eclipse.
export const lunarOrbit = (annular) => (annular ? 4.12 : 3.74);
export function shadowCone(parent, r, lunar, annular) {
  const cone = group(parent);
  const length = lunar ? 6.5 : 4.45;
  const apex = lunar ? 11 : (r * (6.55 - lunarOrbit(annular))) / (1.14 - r);
  function layer(from, to, r0, r1, outer) {
    // Integrate a tapered density through the volume in cone coordinates.
    // Render the entry surface only, including the caps when viewed end-on.
    const material = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        tint: { value: new T.Color(outer ? 0x93b8ff : 0x0d061c) },
        absorption: { value: (outer ? 0.16 : 1.65) / r },
        shape: { value: vec(r0, r1, to - from) },
        receiver: { value: new T.Vector4(0, 0, 0, lunar ? 0 : 1.34) },
      },
      vertexShader: `varying vec3 entry,ray;
      void main(){
        entry=position;
        ray=position-inverse(modelViewMatrix)[3].xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `varying vec3 entry,ray;
      uniform vec3 shape,tint;uniform vec4 receiver;uniform float absorption;
      void main(){
        vec3 d=normalize(ray);
        float halfH=shape.z*.5;
        float span=length(vec2(shape.z,2.*max(shape.x,shape.y)));
        if(abs(d.y)>.0001)span=min(span,(sign(d.y)*halfH-entry.y)/d.y);
        // Stop integrating at the terrestrial surface, including oblique views.
        vec3 oc=receiver.xyz-entry;
        float along=dot(oc,d);
        float disc=receiver.w*receiver.w-dot(oc,oc)+along*along;
        if(along>0. && disc>0.)span=min(span,along-sqrt(disc));
        float ds=max(span,0.)/20.;
        float column=0.;
        for(int i=0;i<20;i++){
          vec3 p=entry+d*(float(i)+.5)*ds;
          float h=p.y/shape.z+.5;
          float radius=mix(shape.x,shape.y,h);
          float f=length(p.xz)/max(radius,.0001);
          column+=ds*(1.-smoothstep(.65,1.,f))*(1.-smoothstep(.78,1.,h));
        }
        gl_FragColor=vec4(tint,1.-exp(-absorption*column));
      }`,
    });
    const shell = mesh(cone, new T.CylinderGeometry(r1, r0, to - from, 96, 1, false), material);
    shell.position.y = (from + to) / 2;
    if (!lunar) {
      const center = vec();
      shell.onBeforeRender = () => {
        parent.getWorldPosition(center);
        shell.worldToLocal(center);
        material.uniforms.receiver.value.set(center.x, center.y, center.z, 1.34);
      };
    }
    for (const sign of [-1, 1]) {
      line(
        cone,
        [vec(sign * r0, from, 0), vec(sign * r1, to, 0)],
        outer ? 0xa4cfff : 0xffca86,
        0.65,
      );
    }
  }
  layer(0, length, r, r * (lunar ? 2 : 3.26), true);
  layer(0, Math.min(apex, length), r, Math.max(0, r * (1 - length / apex)), false);
  if (annular) layer(apex, length, 0, r * (length / apex - 1), false);
  for (const [name, y, z, dy] of [
    [tr('本影锥'), 1.17, 0, -33],
    [tr('半影锥'), 1.88, r * 1.3, 31],
  ]) {
    const mark = group(cone);
    mark.position.set(0, y, z);
    label(mark, name, null, dy).className = 'arm';
  }
  return cone;
}

// Project a soft penumbra and a much smaller central shadow onto the
// rotating globe. The position is in the unrotated terrestrial frame.
export function solarSpot(earth, annular) {
  return mesh(
    earth,
    new T.SphereGeometry(earth.radius * 1.013, 96, 64),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { darkness: { value: annular ? 0.69 : 0.99 } },
      vertexShader: `varying vec3 p;void main(){p=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform float darkness;varying vec3 p;void main(){
      float d=length(p-vec3(0.,0.,1.));
      float a=mix(darkness,.44,smoothstep(.118,.178,d))*(1.-smoothstep(.14,.55,d));
      gl_FragColor=vec4(.002,.001,.006,a);
    }`,
    }),
  );
}

export function solarPreview(c, angle, annular) {
  const orbit = lunarOrbit(annular);
  const separation = orbit * Math.cos(angle * rad) - 1.34;
  const x = 90 - (60 * orbit * Math.sin(angle * rad) * 5.21) / (1.14 * separation);
  const radius = (60 * 0.55 * 5.21) / (1.14 * separation);
  const total = Math.abs(x - 90) + 60 <= radius;
  const ring = Math.abs(x - 90) + radius < 60;
  c.clearRect(0, 0, 180, 180);
  const disk = (x, r, color) => {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, 90, r, 0, 2 * Math.PI);
    c.fill();
  };
  c.save();
  c.translate(90, 90);
  for (let j = 0; j < 680; j++) {
    c.rotate(Math.PI / 340);
    const len = 8 + 15 * Math.sin(j * 113) ** 2 + 8 * Math.sin(j * 0.036) ** 4;
    c.strokeStyle = total ? 'rgba(213,232,255,.25)' : 'rgba(255,182,59,.075)';
    c.beginPath();
    c.moveTo(57, 0);
    c.lineTo(60 + len, 0);
    c.stroke();
  }
  c.restore();
  c.shadowBlur = 16;
  c.shadowColor = total ? 'white' : 'orange';
  disk(90, 60, total ? '#faffff' : '#ffb720');
  disk(90, 58, total ? 'white' : '#fff2a8');
  c.shadowBlur = 0;
  disk(x, radius, '#080c16');
  if (total) {
    const corona = c.createRadialGradient(90, 90, 61, 90, 90, 91);
    corona.addColorStop(0, '#ffffff');
    corona.addColorStop(0.25, '#dceeffab');
    corona.addColorStop(1, '#b7d6ff00');
    c.fillStyle = corona;
    c.beginPath();
    c.arc(90, 90, 91, 0, Math.PI * 2);
    c.arc(x, 90, radius, 0, Math.PI * 2, true);
    c.fill();
  }
  return total
    ? tr('日全食 · 日冕')
    : ring
      ? tr('日环食 · 金环')
      : Math.abs(x - 90) < radius + 60
        ? tr('日偏食')
        : tr('太阳');
}
