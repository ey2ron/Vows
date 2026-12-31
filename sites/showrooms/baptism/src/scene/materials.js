import * as T from 'three'

// The atlases are split in UV space so all geometry uses the same four image uploads.
export function quadrant(g, col, row, reverse = false) {
  const uv = g.attributes.uv
  for (let i = 0; i < uv.count; i++)
    uv.setXY(
      i,
      col * 0.5 + 0.009 + 0.482 * uv.getX(i),
      row * 0.5 + 0.009 + 0.482 * (reverse ? 1 - uv.getY(i) : uv.getY(i)),
    )
  return g
}

export const field = `
float hash(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float sunPatch(vec3 p,float t){
 vec2 q=(p.xz-p.y*vec2(.69,-.84))*1.23+vec2(.048*sin(t*.57+p.z),.04*cos(t*.45+p.x));
 float n=noise(q)*.48+noise(q*2.63)*.29+noise(q*7.48)*.15+noise(q*17.)*.08;
 return smoothstep(.376,.57,n);
}
vec2 tileAt(vec2 p,vec2 q){
 return .01+.48*(abs(fract(.5*p)*2.-1.)+q)+.02*q;
}`

// All surfaces pass through the same moving pools of light. Sampling in world
// space keeps the shade continuous between the trunk, water, rock and foliage.
export function daylight(mat, clock, kind = 'leaf', textures = {}, front) {
  const uniforms = { uTime: clock }
  if (front) uniforms.uFront = front
  for (let [k, tex] of Object.entries(textures)) uniforms[k] = { value: tex }
  mat.customProgramCacheKey = () => kind
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms)
    s.vertexShader =
      'varying vec3 vGarden;uniform float uTime;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `
 vec4 pos=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 pos=instanceMatrix*pos;
 #endif
 vGarden=(modelMatrix*pos).xyz;
 ${
   kind === 'willow' || kind === 'cane'
     ? `
 float wave=.052*sin(uTime*.82+vGarden.z*1.37+vGarden.y*.43)+.021*sin(uTime*1.32+vGarden.x*1.21+.8*vGarden.y);
 float hang=clamp((4.5-vGarden.y)*.46,0.,1.5);
 vGarden.x+=hang*wave;
 vGarden.z+=hang*.04*cos(.77*uTime+vGarden.z+vGarden.y*.64);
 ${kind === 'willow' ? 'vGarden.x+=.012*smoothstep(.012,.25,uv.y)*sin(uTime*2.4+vGarden.x*6.+vGarden.z*2.);' : ''}`
     : ''
 }
 vec4 mvPosition=viewMatrix*vec4(vGarden,1.);
 gl_Position=projectionMatrix*mvPosition;
 `,
      )
    s.fragmentShader =
      `varying vec3 vGarden;
 uniform float uTime, uFront;
 uniform sampler2D mineral,botany;
 ${field}
 ` +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
 #include <color_fragment>
 vec3 g=vGarden;
 float lit=sunPatch(g,uTime);
 vec3 ambient=mix(vec3(.34,.50,.55),vec3(1.12,1.07,.97),lit);
 ${
   kind === 'marble'
     ? `
 vec2 proj=g.xz+vec2(.28,-1.9)*g.y;
 vec3 grain=texture2D(mineral,tileAt(proj*.58,vec2(0.,1.))).rgb;
 float vein=abs(sin(proj.x*2.+proj.y*3.+noise(proj*2.)*3.+.45*noise(proj*13.)+.14*noise(proj*47.)));
 vec3 base=mix(vec3(.92,.88,.78),grain,.67)*(1.-.19*exp(-vein*22.));
 float ring=abs(length(g.xz-vec2(-.31,3.25))-uFront);
 float patina=noise(proj*33.)*.025+.018*noise(proj*6.);
 float wet=smoothstep(.024,.121,g.y+patina);
 float wash=.5+.5*sin(proj.x*37.+proj.y*41.+11.*noise(proj*5.+uTime*.37));
 float moss=1.-smoothstep(.017,.071,g.y+.059*noise(proj*11.)-.048*noise(proj*34.));
 base*=mix(vec3(.24,.24,.21),vec3(1.),wet);
 base=mix(base,vec3(.094,.119,.032)*(.14+noise(proj*159.)*1.46),moss);
 base+=vec3(.6,.45,.19)*exp(-ring*ring*15.)+vec3(.14,.19,.13)*pow(wash,5.)*(1.-wet);
 diffuseColor.rgb*=base*(ambient*.84+.16);`
     : kind === 'granite'
       ? `
 vec3 normalRock=normalize(cross(dFdx(g),dFdy(g)));
 vec3 weight=pow(abs(normalRock),vec3(3.));
 weight/=dot(weight,vec3(1.));
 vec2 uvRock=vec2(g.x+.6*g.z,g.y+.51*g.z-.31*g.x);
 vec3 granite=texture2D(mineral,tileAt(g.zy*.76,vec2(1.,1.))).rgb*weight.x+
 texture2D(mineral,tileAt(g.xz*.74,vec2(1.,1.))).rgb*weight.y+
 texture2D(mineral,tileAt(g.xy*.67,vec2(1.,1.))).rgb*weight.z;
 vec3 moss=texture2D(botany,tileAt(g.zy*1.27,vec2(1.,0.))).rgb*weight.x+
 texture2D(botany,tileAt(g.xz*1.36,vec2(1.,0.))).rgb*weight.y+
 texture2D(botany,tileAt(g.xy*1.51,vec2(1.,0.))).rgb*weight.z;
 float up=normalRock.y;
 float cover=smoothstep(.5,.8,up*.41+noise(uvRock*2.3)*.55+noise(uvRock*13.)*.38+noise(uvRock*51.)*.12);
 float wet=smoothstep(-.04,.35,g.y+noise(uvRock*13.)*.12);
 diffuseColor.rgb*=mix(granite*vec3(.89,.95,.9),moss*vec3(.44,.74,.44),cover)*(.35+.65*wet)*ambient;`
       : kind === 'bark'
         ? `
 diffuseColor.rgb*=texture2D(mineral,tileAt(vec2(g.x*.65+.55*g.z,g.y*.51),vec2(1.,0.))).rgb*ambient;`
         : kind === 'willow' || kind === 'leaf' || kind === 'pad'
           ? `
 diffuseColor.rgb*=ambient;
 `
           : `
 diffuseColor.rgb*=mix(vec3(.32,.47,.51),vec3(1.08,1.04,.94),lit);
 `
 }
 `,
      )
    if (['leaf', 'willow', 'pad'].includes(kind))
      s.fragmentShader = s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
 outgoingLight+=diffuseColor.rgb*(.17+.42*lit)*vec3(.91,1.,.67);
 ${
   kind === 'willow'
     ? `
 float rimlight=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),1.7);
 outgoingLight+=diffuseColor.rgb*vec3(1.28,1.,.61)*(.43+1.81*lit+.71*rimlight)+vec3(.3,.26,.06)*lit*rimlight;`
     : ''
 }
 ${
   kind === 'pad'
     ? `
 vec3 nWorld=normalize((vec4(normal,0.)*viewMatrix).xyz);
 vec3 bounce=reflect(normalize(g-cameraPosition),nWorld);
 float hit=max(0.,dot(bounce,normalize(vec3(.26,.42,-1.))));
 float glint=smoothstep(.68,.98,noise(g.xz*81.));
 outgoingLight+=vec3(1.,.84,.51)*(.19*pow(hit,19.)+pow(hit,416.)*(.48+2.6*glint))*(.21+.79*lit);
 `
     : ''
 }
 #include <opaque_fragment>`,
      )
  }
  return mat
}

// A top-down contact texture accounts for light lost under overhangs, even
// when the actual light and camera are far away from the waterline.
export function contacts() {
  const c = document.createElement('canvas')
  c.width = 768
  c.height = 2304
  const g = c.getContext('2d')
  g.fillStyle = 'white'
  g.fillRect(0, 0, c.width, c.height)
  g.setTransform(48, 0, 0, -48, 384, 384)
  const disk = (x, z, r, k = 0.9) => {
    const a = g.createRadialGradient(x, z, r * 0.64, x, z, r * 1.65)
    a.addColorStop(0, 'rgba(0,0,0,' + k + ')')
    a.addColorStop(0.31, 'rgba(0,0,0,' + k * 0.91 + ')')
    a.addColorStop(0.46, 'rgba(0,0,0,' + k * 0.42 + ')')
    a.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = a
    g.fillRect(x - 1.7 * r, z - 1.7 * r, 3.4 * r, 3.4 * r)
  }
  return { disk, map: new T.CanvasTexture(c) }
}
