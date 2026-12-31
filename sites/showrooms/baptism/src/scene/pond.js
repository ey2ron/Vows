import { waterfalls } from './waterfalls'
import { field } from './materials'
import { randomSequence } from './studio'
import * as T from 'three'

export const waveOrigin = new T.Vector2(-0.31, 3.25)

export const impactAt = 0.448
export const crest = (p) => {
  const t = p - 0.474
  return 4.2 * t + 12.5 * Math.max(0, t - 0.06) ** 2
}

// A tile of smooth, irregular focusing lines. Two offset projections move
// against each other over the stones under the surface.
function caustics() {
  const size = 256,
    n = 8,
    rnd = randomSequence(211),
    data = new Uint8Array(size * size)
  const cells = Array.from({ length: n * n }, () => [rnd() * 0.84 + 0.08, rnd() * 0.84 + 0.08])
  for (let i = 0; i < data.length; i++) {
    const x = (n * (i % size)) / size,
      y = (n * Math.floor(i / size)) / size
    let a = 3,
      b = 3
    for (let j = Math.floor(x) - 1; j <= Math.floor(x) + 1; j++)
      for (let k = Math.floor(y) - 1; k <= Math.floor(y) + 1; k++) {
        const [u, v] = cells[((j + n) % n) + n * ((k + n) % n)]
        const d = (x - j - u) ** 2 + (y - k - v) ** 2
        if (d < a) {
          b = a
          a = d
        } else if (d < b) b = d
      }
    data[i] = 255 * Math.exp(-14 * Math.abs(Math.sqrt(a) - Math.sqrt(b)))
  }
  const tex = new T.DataTexture(data, size, size, T.RedFormat)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.generateMipmaps = true
  tex.minFilter = T.LinearMipMapLinearFilter
  tex.magFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}

// The incoming water hollows the pool, then the cavity closes underneath
// the rebound jet. Use the same profile for geometry and reflected rays.
const cavity = `
 uniform float impactPhase;
 float impact(float r){
   float f=impactPhase;
   if (f<=0. || f>=1. || r>.3) return 0.;
   float w=.021+.093*f;
   float d=r/w;
   return sin(3.14159*f)*(.009*exp(-14.*(d-1.32)*(d-1.32))-.024*exp(-1.64*d*d));
 }
`

export function pond(scene, renderer, camera, mineral, occlusion) {
  const mirror = new T.PerspectiveCamera()
  const waterPlane = new T.Plane(),
    clip = new T.Vector4(),
    corner = new T.Vector4(),
    up = new T.Vector3(0, 1, 0)
  const target = new T.WebGLRenderTarget(768, 512)
  const u = {
    mineral: { value: mineral },
    occlusion: { value: occlusion },
    rays: { value: caustics() },
    reflection: { value: target.texture },
    project: { value: new T.Matrix4() },
    clock: { value: 0 },
    outlets: {
      value: waterfalls.map(
        ({ x, landing, width, height }) => new T.Vector4(x, landing, width * 0.41, height),
      ),
    },
    front: { value: 0 },
    impactPhase: { value: 0 },
    center: { value: waveOrigin },
    calm: { value: 0 },
  }
  const mat = new T.ShaderMaterial({
    uniforms: u,
    vertexShader:
      cavity +
      `
 uniform float front;
 uniform vec2 center;
 varying vec3 world;
 float excursion(float r,float f){
  float band=.043+.046*max(0.,f);
  float phase=(r-f)/band;
  return .0042*cos(phase*2.65)*exp(-phase*phase/2.1)*smoothstep(.0,.064,r)*smoothstep(-.07,.02,f)/(1.+r*.54);
 }
 void main(){
 world=(modelMatrix*vec4(position,1.)).xyz;
 float r=length(world.xz-center);
 float spacing=.078+.09*max(front,0.);
 world.y+=impact(r)+(excursion(r,front)+.67*excursion(r,front-spacing)+.39*excursion(r,front-1.94*spacing))*(1.-smoothstep(.83,1.96,r));
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }`,

    fragmentShader:
      field +
      cavity +
      `
 uniform sampler2D reflection,mineral,occlusion,rays;
 uniform vec4 outlets[${waterfalls.length}];
 uniform mat4 project;
 uniform float clock,front,calm;
 uniform vec2 center;
 varying vec3 world;

 float waves(vec2 p){
   float t=clock*.42;
   vec2 swirl=vec2(noise(p*.94+t*.23),noise(p*1.17-t*.24))-.5;
   p+=swirl*.129;
   float a=sin(dot(p,vec2(4.6,12.3))+t*2.8);
   float b=sin(dot(p,vec2(14.,-9.3))-t*3.6+a*.52);
   float c=sin(dot(p,vec2(-8.3,23.5))+t*4.2+b*.61);
   float d=sin(dot(p,vec2(28.,46.))+t*6.1+c*.82);
   return a*.0037+b*.0022+c*.0011+d*.00041+.0034*noise(p*6.-t)+.00142*noise(p*17.+t);
 }
 float ring(float r,float reach){
   float f=r-reach;
   float band=.043+.046*max(0.,reach);
   return sin(f*2.65/band)*exp(-f*f/(band*band*2.1))*smoothstep(.0,.064,r)*smoothstep(-.07,.02,reach)/(1.+r*.78);
 }
 vec2 outflow(vec2 v){
   float r=length(v);
   return normalize(v+.001)*.077*sin(r*27.-clock*4.4+noise(v*6.+clock*.4)*1.4)*exp(-r*1.47);
 }
 void main(){
  vec2 p=world.xz;
  vec3 v=normalize(cameraPosition-world);
  float dist=length(cameraPosition-world);
  vec2 coord=vec2(.5+p.x/16.,(40.+p.y)/48.);
  float ao=texture2D(occlusion,coord).r;
  float shade=mix(.075,1.,ao);
  vec2 dir=p-center;float r=length(dir);
  float w=waves(p);
  float delta=.008+.001*min(dist,17.);
  vec2 slope=(vec2(waves(p+vec2(delta,0)),waves(p+vec2(0,delta)))-w)/delta;
  float spacing=.078+.09*max(front,0.);
  float pulse=ring(r,front)+.67*ring(r,front-spacing)+.39*ring(r,front-1.94*spacing);
  slope*=vec2(.275,.381);
  float foam=0.;
  // Pressure spreads from the whole impact line. Turbulent foam is
  // carried forward and disperses toward the ends of each plunge pool.
  for(int i=0;i<${waterfalls.length};i++){
    vec4 outlet=outlets[i];
    vec2 offset=p-outlet.xy;
    if(dot(offset,offset)>6.) continue;
    vec2 d=offset;
    d.x-=clamp(d.x,-outlet.z,outlet.z);
    float radius=length(d);
    slope+=outflow(d+.032*sin(offset.yx*24.+clock*2.4))*min(1.,(2.45-radius)*2.);
    if(radius>.82) continue;
    vec2 flow=vec2(offset.x,offset.y-.48*clock);
    vec2 ripple=flow*8.+vec2(.25*sin(offset.y*26.+clock*2.),.21*cos(offset.x*34.));
    float churn=noise(ripple)*.54+noise(ripple*2.84)*.46;
    float bubbles=noise(flow*91.+1.4*churn);
    bubbles=.54*bubbles+.46*noise(flow*173.-1.3*churn);
    float tail=length(vec2(d.x,offset.y-.105)*vec2(1.,.71));
    float strength=1.-smoothstep(.01,.32*sqrt(outlet.w),tail+.31*(churn-.42));
    slope+=strength*vec2(churn-.5,bubbles-.5)*.49;
    foam=max(foam,strength*smoothstep(.35,.74,.45*churn+.55*bubbles));
  }
  float cavitySlope=(impact(r-.001)-impact(r+.001))/.002;
  slope+=normalize(dir+.000001)*(pulse*.247+cavitySlope);
  slope*=1.-calm;
  vec3 n=normalize(vec3(slope.x,1.,slope.y));
  vec4 projected=project*vec4(world,1.);
  vec2 uv=projected.xy/projected.w*.5+.5;
  vec2 shift=slope*vec2(.117,.194)*(.17+.83*ao);
  vec3 ref=texture2D(reflection,clamp(uv+shift,.002,.998)).rgb;
  vec3 ray=refract(-v,n,.7502);
  float depth=.29+.52*noise(p*.34)+.27*ao;
  vec2 bed=p-ray.xz*depth/ray.y;
  float lit=sunPatch(vec3(bed.x,-depth,bed.y),clock);
  vec3 gravel=texture2D(mineral,tileAt(bed*.44,vec2(0.))).rgb;
  vec2 warp=bed*.46+vec2(noise(bed*2.1+clock*.12),noise(bed*1.46-clock*.15))*.083;
  float caustic=texture2D(rays,warp+.024*clock).r*texture2D(rays,warp*1.14-.018*clock+.04).r;
  float pool=.24+.58*noise(bed*.43)+.18*noise(bed*1.7);
  vec3 tint=mix(vec3(.009,.062,.053),vec3(.033,.229,.204),pool);
  vec3 bottom=tint*(.84+.54*gravel.g)*(.34+.83*lit)+gravel*vec3(.041,.113,.075)*lit;
  bottom+=vec3(.29,.43,.28)*pow(caustic,.65)*(.2+.79*lit)*(1.-calm);
  float fresnel=.172+.73*pow(1.-clamp(dot(n,v),0.,1.),4.);
  float mirror=mix(fresnel,max(.65,fresnel),calm);
  vec3 c=mix(bottom,ref*vec3(.83,.97,.93),mirror);
  c*=.21+.79*shade;
  vec3 R=reflect(-v,n);
  vec3 sun=normalize(vec3(.27,.253,-1.));
  float peak=max(0.,dot(R,sun));
  float glitter=pow(peak,2850.)*5.8+pow(peak,342.)*.34;
  float glint=pow(max(.0,dot(R,normalize(vec3(.295,.47,-1.)))),1450.)*1.2;
  c+=vec3(1.,.79,.46)*(glitter+glint)*shade*(.35+.65*lit);
  c+=vec3(.39,.59,.5)*pow(abs(pulse),2.)*.39;
  c=mix(c,vec3(.74,.89,.86),foam*(1.-calm)*.71);
  c=mix(c,vec3(.61,.73,.64),smoothstep(12.,58.,dist)*.59);
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`,
  })
  // Concentrate vertices under the splash and let the grid open out
  // toward the banks, where ripples are subpixel.
  const grid = new T.PlaneGeometry(2, 2, 192, 192)
  const vertices = grid.attributes.position
  const spread = (v) => 0.47 * v + 2.7 * v ** 5 + 66 * v ** 21
  for (let i = 0; i < vertices.count; i++)
    vertices.setXY(i, spread(vertices.getX(i)), spread(vertices.getY(i)))
  const surface = new T.Mesh(grid, mat)
  surface.rotation.x = -Math.PI / 2
  surface.position.set(waveOrigin.x, 0, waveOrigin.y)
  scene.add(surface)
  const flip = new T.Vector3(1, -1, 1),
    aim = new T.Vector3()
  // Mirror the actual eye, including the rolled up vector. Project in world space
  // so the reflected contact points stay attached on both sides of every bend.
  return {
    draw(p, t, zoom) {
      u.front.value = crest(p)
      u.impactPhase.value = (p - impactAt) / 0.086
      u.clock.value = t
      u.calm.value = T.MathUtils.smoothstep(p, 5.74, 6.94)
      if (zoom > 0.84) return
      mirror.copy(camera)
      mirror.position.multiply(flip)
      camera.getWorldDirection(aim).multiply(flip).add(mirror.position)
      mirror.up.set(0, 1, 0).applyQuaternion(camera.quaternion).multiply(flip).negate()
      mirror.lookAt(aim)
      mirror.updateMatrixWorld()
      u.project.value.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse)
      // Oblique near plane through the waterline keeps submerged geometry
      // out of the reflected view, even during the macro shot.
      waterPlane.set(up, 0).applyMatrix4(mirror.matrixWorldInverse)
      clip.set(...waterPlane.normal.toArray(), waterPlane.constant)
      corner
        .set(Math.sign(clip.x), Math.sign(clip.y), 1, 1)
        .applyMatrix4(mirror.projectionMatrixInverse)
      clip.multiplyScalar(2 / clip.dot(corner))
      const e = mirror.projectionMatrix.elements
      e[2] = clip.x
      e[6] = clip.y
      e[10] = clip.z + 1
      e[14] = clip.w
      surface.visible = false
      renderer.setRenderTarget(target)
      renderer.render(scene, mirror)
      renderer.setRenderTarget(null)
      surface.visible = true
    },
    size(scale) {
      const h = Math.min(750, Math.floor(renderer.domElement.height * 0.77 * scale))
      target.setSize(Math.min(1300, Math.floor(h * camera.aspect)), h)
    },
    dispose() {
      target.dispose()
    },
  }
}
