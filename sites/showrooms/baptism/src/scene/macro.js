import * as T from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { V, PI, mesh, grid, smooth } from './forms'
import { impactAt, waveOrigin } from './pond'
import { quadrant } from './materials'
import { randomSequence } from './studio'
import { dew, silkDetail, waterVertex } from './dew'

// A trajectory with continuous speed at the lip and at detachment.
// Slopes are in scene units per unit of tour progress. Deriving everything
// from the same coordinate also makes reversing a swipe deterministic.
function glide(p, from, to, a, b, va, vb) {
  const span = to - from
  const t = (p - from) / span
  return a + (b - a) * t * t * (3 - 2 * t) + span * t * (1 - t) * ((1 - t) * va - t * vb)
}

function travel(p) {
  if (p < 0.04) return glide(p, 0, 0.04, -0.3354, -0.339, 0, 0)
  if (p < 0.093) return glide(p, 0.04, 0.093, -0.339, -0.31, 0, 1.1)
  if (p < 0.18) return glide(p, 0.093, 0.18, -0.31, -0.169, 1.1, 2.25)
  if (p < 0.264) return glide(p, 0.18, 0.264, -0.169, 0, 2.25, 1.44)
  if (p < 0.315) return glide(p, 0.264, 0.315, 0, 0.058, 1.44, 0.15)
  if (p < 0.355) return glide(p, 0.315, 0.355, 0.058, 0.062, 0.15, 0.118)
  return 0.062 + 0.118 * (p - 0.355)
}

// Deform the liquid surface itself. Compensate the two lateral axes for
// vertical stretch and draw a small neck back towards the petal's tip.
// Shared pole and seam vertices keep the refracted image continuous.
function liquidSurface(sphere) {
  const position = sphere.attributes.position
  position.setUsage(T.DynamicDrawUsage)
  const rest = position.array.slice()
  return ({ p, stretch, radial, shear, taper, neck, dx, dy, twist, height, enter }) => {
    const length = Math.hypot(dx, dy) || 1
    const nx = -dx / length,
      ny = -dy / length
    const skirt = (0.06 + 0.018 * Math.sin(22 * p)) * (1 - smooth(0.203, 0.303, p))
    // Pin the uppermost point to the tip, thinning the connecting neck as
    // the centre moves away. Once it parts the surface retracts into the bead.
    const tension = 0.23 * smooth(0.26, 0.31, p) + 0.77 * smooth(0.325, 0.357, p)
    const reach = length / 0.05 + 0.034
    const pullX = nx * (reach - radial * (1 - ny * taper)) - shear * ny
    const pullY = ny * (reach - stretch)
    for (let i = 0; i < rest.length; i += 3) {
      const x = rest[i],
        y = rest[i + 1],
        z = rest[i + 2]
      const foot = Math.max(0, 1 - Math.abs(height + 0.05 * stretch * y) / 0.055)
      const side =
        radial * (1 - y * taper - skirt * y + skirt * 0.65 * (x * z * 2 + x * x * x)) +
        enter * foot * foot * 0.18
      const alignment = Math.max(0, nx * x + ny * y)
      const fourth = alignment * alignment * alignment * alignment
      const broad = fourth * alignment
      const eighth = fourth * fourth
      const narrow = eighth * eighth * eighth * eighth
      const pull = neck * (broad + (narrow - broad) * tension)
      const waist = ((0.14 + 0.19 * tension) * broad + 0.17 * narrow * tension) * neck
      position.setXYZ(
        i / 3,
        x * side + shear * y + pullX * pull - (x - alignment * nx) * waist,
        stretch * y + pullY * pull - (y - alignment * ny) * waist,
        z * (side - waist) + twist * y,
      )
    }
    position.needsUpdate = true
    sphere.computeVertexNormals()
  }
}

export function macro(root, canopy, silk, startX) {
  const z = waveOrigin.y
  const rnd = randomSequence(113)
  const width = (u) =>
    (0.256 - 0.084 * u * u) * Math.sin(PI * u) ** 0.68 * (1.32 - u * 0.56) + 0.002
  const curvature = (u, v) =>
    ((0.09 + 0.049 * Math.sin(u * 8)) * v * v) / width(u) +
    0.076 * v * Math.sin(u * 6.1) +
    0.00017 * Math.sin(v * 154 + u * 3)
  const geo = quadrant(
    grid(72, 74, (u, v) => {
      const w = (u * 2 - 1) * width(v)
      const tint = new T.Color(1, 1, 1).multiplyScalar(0.68 + 0.47 * v + 0.025 * Math.sin(93 * u))
      return [0.86 * v, curvature(v, w), w, tint]
    }),
    1,
    1,
    true,
  )
  const surface = silk.clone()
  surface.bumpMap = surface.map
  surface.bumpScale = 0.00024
  const contact = { value: new T.Vector3() }
  const beads = []
  surface.onBeforeCompile = (s) => {
    s.uniforms.contact = contact
    s.uniforms.beads = { value: beads }
    s.vertexShader =
      'varying vec2 silkCoord;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        'silkCoord=position.xz;\n#include <project_vertex>',
      )
    s.fragmentShader =
      silkDetail +
      'uniform vec3 beads[' +
      beads.length +
      ']; varying vec2 silkCoord;uniform vec3 contact;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
   vec2 d=(silkCoord-contact.xy)/.053;
   float grit=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
   outgoingLight*=vec3(.99,.991,1.)*(1.-veins(silkCoord)+.048*(grit-.5));

   // A broad penumbra and a narrow ring of occlusion at the wetted edge.
   // Light is concentrated on the far side along the projected sun vector.
   float radius=length(d);
   vec2 sunDir=normalize(vec2(-5.1,6.4));
   vec2 a=vec2(dot(d,sunDir),dot(d,vec2(sunDir.y,-sunDir.x)));
   vec2 shade=(a-vec2(.43,0.))*vec2(.83,1.);
   float penumbra=1.-smoothstep(.46,1.34,length(shade));
   float wet=1.-smoothstep(.925,1.135,radius);
   float light=exp(-pow(abs(length((a-vec2(.44,0.))*vec2(.78,1.))-.68)*12.,2.))
     *smoothstep(.58,1.22,a.x);
   outgoingLight*=1.-contact.z*(.42*penumbra+.57*wet);
   outgoingLight+=vec3(2.6,2.1,1.4)*contact.z*(.37*light+.104*exp(-dot(shade,shade)*2.));
   for(int i=0;i<${beads.length};i++){
     vec2 local=(silkCoord-beads[i].xy)/beads[i].z;
     float occlusion=1.-smoothstep(.8,1.46,length(local-sunDir*.2));
     float sparkle=1.-smoothstep(.0,.46,length(local-sunDir*1.21));
     outgoingLight=outgoingLight*(1.-.69*occlusion)+vec3(1.,.9,.69)*sparkle;
   }
   #include <opaque_fragment>`,
      )
  }
  const petal = mesh(root, geo, surface, startX, 0.225, z)
  const base = geo.attributes.position.array.slice()
  const glass = dew(canopy, silk.map, new T.Vector2(startX, z))
  const sphere = mergeVertices(
    new T.SphereGeometry(1, 108, 76).deleteAttribute('normal').deleteAttribute('uv'),
  )
  const deform = liquidSurface(sphere)
  const drop = mesh(root, sphere, glass)
  drop.castShadow = false
  const pearl = new T.SphereGeometry(1, 28, 20)
  const remnant = mesh(root, pearl, glass)
  remnant.castShadow = false
  const tiny = []
  for (const [u, v, r] of [
    [0.745, 0.081, 0.006],
    [0.421, -0.08, 0.01],
    [0.592, -0.119, 0.006],
    [0.331, 0.106, 0.01],
    [0.82, 0.073, 0.003],
    [0.455, 0.116, 0.005],
    [0.694, 0.108, 0.004],
    [0.755, 0.107, 0.0024],
    [0.486, -0.078, 0.003],
    [0.461, -0.099, 0.0022],
    [0.68, 0.124, 0.00175],
    [0.723, 0.088, 0.0023],
  ]) {
    beads.push(new V(u * 0.86, v, r))
    const o = mesh(root, pearl, glass)
    o.castShadow = false
    tiny.push({ u, v, r, o })
  }
  const center = waveOrigin.x
  const sheet = new T.ShaderMaterial({
    uniforms: { forest: { value: canopy } },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: waterVertex,
    fragmentShader: `varying vec3 wp,N;varying vec2 q;uniform sampler2D forest;
   void main(){
    vec3 v=normalize(cameraPosition-wp);
    vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
    vec3 reflected=reflect(-v,n);
    float edge=pow(max(0.,1.-abs(dot(n,v))),2.);
    vec3 env=texture2D(forest,.5+reflected.xy*.46).rgb;
    float rim=1.-smoothstep(.025,.17,q.y);
    float folds=.5+.5*sin(43.982*q.x+.7*sin(q.y*8.)+1.7*sin(q.x*31.416));
    float shine=pow(max(0.,dot(reflected,normalize(vec3(.32,.38,-1.)))),36.);
    vec3 c=mix(vec3(.014,.099,.079),env*.86+.04,.16+.68*edge+.16*folds);
    float sun=pow(max(0.,dot(reflected,normalize(vec3(.51,.7,-.64)))),110.);
    c+=vec3(1.,.95,.78)*(sun*3.+edge*edge*.44);
    c+=vec3(1.,.85,.64)*(shine*1.9+rim*.23);
    gl_FragColor=vec4(c,min(.97,.6+edge*.31+rim*.41+shine)*smoothstep(.0001,.009,wp.y));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`,
  })
  // A rounded rim gathers into ligaments. Let it overhang the base,
  // with variation in the height, width and angle of each jet.
  const ligament = (a) =>
    (0.5 + 0.5 * Math.cos(10 * a + 1.34 * Math.sin(3 * a) + 0.67 * Math.sin(4 * a))) ** 3.1
  const lip = (a) =>
    0.932 + 0.043 * Math.sin(5 * a) + 0.073 * ligament(a) + 0.021 * Math.cos(11 * a)
  const heightAt = (a) =>
    0.341 +
    (0.318 + 0.153 * Math.sin(4 * a)) * ligament(a) +
    0.078 * Math.cos(3 * a + 0.64) +
    0.045 * Math.cos(13 * a + 0.4)
  const crown = mesh(
    root,
    grid(250, 22, (u, t) => {
      const a = u * PI * 2
      const v = Math.min(1, (t * 22) / 18)
      const edge = Math.max(0, (t * 22 - 18) * 0.25)
      const r =
        0.77 +
        0.255 * (1 - v) ** 4 +
        (lip(a) - 0.77) * v ** 2.2 +
        0.036 * Math.sin(PI * edge) -
        0.012 * edge
      const h = v * heightAt(a) + 0.036 * edge + (0.043 + 0.049 * ligament(a)) * Math.sin(PI * edge)
      return [r * Math.cos(a), h, r * Math.sin(a)]
    }),
    sheet,
    center,
    0,
    z,
  )
  // As individual crests break, their spray follows a ballistic path and
  // the remaining sheet drains into the expanding wave.
  const rim = crown.geometry.attributes.position
  const rimRest = rim.array.slice()
  const drainage = Float32Array.from({ length: rim.count }, (_, i) => {
    const a = 2 * PI * crown.geometry.attributes.uv.getX(i)
    return 0.48 + 0.26 * Math.sin(7 * a) + 0.18 * Math.sin(11 * a + 0.5)
  })
  const crownRadius = (f) => 0.019 + 0.163 * (1 - (1 - f) ** 2)
  const crownHeight = (f) => 0.087 * 4 * f * (1 - f) * (1.14 - 0.68 * f)
  const column = mesh(
    root,
    grid(48, 28, (u, v) => {
      const a = u * PI * 2,
        r = (1 - v) ** 3 + 0.156 * Math.sin(v * PI) + 0.18 * Math.sin(v ** 6 * PI) ** 0.58
      return [r * Math.cos(a), v, r * Math.sin(a)]
    }),
    sheet,
    center,
    0,
    z,
  )
  const spray = Array.from({ length: 23 }, (_, i) => ({
    mesh: mesh(root, pearl, glass),
    ang: ((i + 0.58 * rnd()) * PI) / 5,
    offset: rnd() * 0.018,
    life: 0.077 + rnd() * 0.086,
    radius: 0.074 + 0.168 * rnd(),
    height: 0.024 + 0.083 * rnd(),
    size: 0.0015 + rnd() * 0.0043,
  }))
  for (const b of spray) b.mesh.castShadow = false
  const aim = new V()
  let previous
  return (p, time = 0) => {
    const air = Math.max(p - 0.355, 0)
    const breeze = (1 - smooth(0, 0.13, p)) * (Math.sin(1.62 * time) + 0.41 * Math.sin(2.36 * time))
    const impulse = Math.sin(p * 117) * Math.exp(-p * 13) * (1 - smooth(0.21, 0.264, p))
    const load = 0.58 * smooth(0, 0.102, p) + 0.42 * smooth(0.075, 0.264, p)
    const bend =
      load * (1 - smooth(0.355, 0.475, p)) +
      0.065 * impulse -
      0.028 * breeze -
      0.159 *
        smooth(0.38, 0.46, p) *
        Math.cos(air * 42 - 4.7) *
        Math.exp(-Math.max(0, air - 0.115) * 16) *
        (1 - smooth(0.55, 0.75, p))
    const dx = travel(Math.min(0.45, p))
    const u = 1 + Math.min(0, dx) / 0.86
    const roll = smooth(0.04, 0.264, p)
    const curve = (x) => 0.237 + 0.072 * x * x - 0.133 * bend * x * x - 0.029 * Math.sin(x * PI)
    if (previous !== bend && p < 1.65) {
      for (let j = 0; j < base.length; j += 3)
        geo.attributes.position.setY(j / 3, curve(base[j] / 0.86) - 0.225 + base[j + 1])
      geo.attributes.position.needsUpdate = true
      geo.computeVertexNormals()
      previous = bend
    }
    petal.visible = p < 1.65
    for (const { u, v, r, o } of tiny) {
      o.position.set(startX + 0.86 * u, curve(u) + curvature(u, v) + 0.48 * r, z + v)
      o.scale.set(r, r * 0.91, r)
      o.visible = petal.visible
    }
    // The torn end of the neck draws back onto the springing petal.
    remnant.visible = p > 0.346 && petal.visible
    if (remnant.visible) {
      const r = 0.0034 * smooth(0.346, 0.359, p)
      const recoil = 0.52 * Math.sin(air * 178) * Math.exp(-air * 55)
      remnant.position.set(startX + 0.858, curve(1) - r * 0.42, z)
      remnant.scale.set(r, r * (1 + recoil), r)
    }
    // Keep the tangent plane deterministic when scrubbing back from the garden.
    if (petal.visible) {
      const slope = (curve(u + 0.001) - curve(u - 0.001)) / 0.00172
      const cross = 0.076 * Math.sin(u * 6.1)
      glass.uniforms.bed.value.set(
        -slope,
        1,
        -cross,
        slope * (startX + 0.86 * u) + cross * z - curve(u),
      )
    }
    contact.value.z = 1 - smooth(0.17, 0.295, p)
    drop.visible = p < 0.5
    if (drop.visible) {
      const release = smooth(0.263, 0.348, p)
      const pinch = smooth(0.206, 0.257, p) * (1 - smooth(0.355, 0.375, p))
      // Stretch and shear are different modes of capillary recoil. They
      // reach equilibrium at different times, even in the first free swing.
      const decay = Math.exp(-air * 15)
      const recoil = decay * Math.cos(air * 92)
      const swing = decay * (Math.cos(air * 83) + 0.58 * Math.sin(air * 83))
      const tremor = impulse * 0.066 + 0.005 * breeze
      const slack = smooth(0.252, 0.33, p)
      const enter = smooth(impactAt, 0.493, p)
      const stretch = 0.934 + 0.066 * release - tremor + 0.184 * slack * recoil - 0.31 * enter
      const shear =
        0.13 * roll * (1 - release) +
        0.075 * impulse +
        0.008 * breeze -
        0.245 * smooth(0.245, 0.31, p) * swing
      // The contact patch narrows as the bead curls around the edge.
      // After it lets go the centre of mass follows a ballistic arc.
      const lift =
        0.022 + 0.018 * smooth(0.165, 0.237, p) - 0.003 * smooth(0.237, 0.264, p) - 0.021 * tremor
      const y =
        p < 0.264
          ? curve(u) + lift
          : p < 0.315
            ? glide(p, 0.264, 0.315, 0.213, 0.172, -0.045, -1.31)
            : p < 0.355
              ? glide(p, 0.315, 0.355, 0.172, 0.119, -1.31, -0.33)
              : 0.119 - air * (0.33 + 4.45 * air) - 0.044 * enter
      const lateral = Math.sin(PI * roll) * (0.0055 + 0.002 * Math.sin(roll * PI * 2))
      // A resting drop is a spherical cap. Recover the volume cut off
      // below the petal by spreading the contact area sideways.
      const h = 1 - T.MathUtils.clamp(lift / (0.05 * stretch), 0, 1)
      const missing = h * h * (3 - h) * 0.25 * (1 - smooth(0.18, 0.264, p))
      const radial = 1 / Math.sqrt(stretch * (1 - missing))
      deform({
        p,
        stretch,
        radial,
        shear,
        taper: 0.167 * smooth(0.215, 0.324, p) * decay * Math.cos(air * 61),
        neck: pinch,
        // Track the receding contact line across the upper surface. The
        // trailing edge reaches the point only after the mass rolls over it.
        dx: Math.max(0, dx) + 0.048 * (1 - smooth(0.252, 0.315, p)),
        dy: y - curve(u),
        twist: 0.04 * impulse + 0.011 * breeze,
        height: y,
        enter,
      })
      drop.scale.setScalar(0.05)
      drop.position.set(startX + 0.86 + dx, y, z + lateral)
      contact.value.x = 0.86 * u
      contact.value.y = lateral
      glass.uniforms.radii.value.set(radial, stretch)
    }
    // The drop spreads into the pond while the rim grows around it.
    const split = T.MathUtils.clamp((p - impactAt) / 0.148, 0, 1)
    const radius = crownRadius(split)
    const height = crownHeight(split)
    crown.visible = height > 0.001
    if (crown.visible) {
      const breakUp = smooth(0.25, 0.78, split)
      for (let i = 0; i < rim.count; i++) {
        rim.setY(i, rimRest[i * 3 + 1] * (1 - breakUp * drainage[i]))
      }
      rim.needsUpdate = true
      crown.geometry.computeVertexNormals()
      crown.position.y = -0.005
      crown.scale.set(radius, height, radius)
    }
    const rise = smooth(0.501, 0.64, p)
    column.visible = rise > 0 && rise < 1
    column.scale.set(
      0.061 * Math.sin(PI * rise),
      0.084 * Math.sin(PI * rise),
      0.061 * Math.sin(PI * rise),
    )
    for (const b of spray) {
      const q = (p - 0.493 - b.offset) / b.life
      b.mesh.visible = q > 0 && q < 1
      if (!b.mesh.visible) continue
      const launch = (0.493 + b.offset - impactAt) / 0.148
      const r = crownRadius(launch) * lip(b.ang) + b.radius * q
      const start = crownHeight(launch) * heightAt(b.ang)
      b.mesh.position.set(
        center + Math.cos(b.ang) * r,
        start * (1 - q) + b.height * 4 * q * (1 - q),
        z + Math.sin(b.ang) * r,
      )
      const diameter = b.size * smooth(0, 0.11, q) * (1 - smooth(0.91, 1, q))
      b.mesh.scale.set(diameter, diameter * (1 + 0.47 * Math.abs(2 * q - 1)), diameter)
    }
    // The lens follows a gentler arc, leaving the small oscillations and
    // final acceleration visible inside the frame.
    return aim.set(
      startX +
        0.86 +
        dx -
        0.009 * Math.sin(PI * smooth(0.264, 0.45, p)) -
        0.021 * Math.sin(PI * roll),
      0.256 - 0.047 * smooth(0.026, 0.187, p) - 0.165 * smooth(0.216, 0.48, p),
      z,
    )
  }
}
