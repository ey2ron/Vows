import * as T from 'three'
import { grid, mesh, place } from './forms'
import { field } from './materials'
import { gravity, brink } from './waterfalls'

// A parcel keeps its horizontal velocity as it leaves the ledge. Negative
// time is the shallow approach on the rock. After the brink gravity takes
// over. The same tracks supply both the visible sheet and the spray origins.
function track(fall, band, u, time) {
  const { width, height, duration, speed, phase } = fall
  const f = Math.max(0, time / duration)
  const a = band.center + (u - 0.5) * band.span
  const lip = brink(a, phase)
  const current = speed * band.speed * (1 + 0.065 * Math.cos(a * 19 + phase))
  const z = lip + current * time
  const drift = 0.04 * Math.sin(phase + a * 11) + 0.019 * Math.sin(51 * a - phase)
  const x = width * (a + f * (drift + 0.042 * a))
  const y = height + 0.009 * Math.sin(a * 32 + phase) - 0.5 * gravity * Math.max(time, 0) ** 2
  return [x, y, z]
}

export function cascade(root, fall, clock, rnd, canopy) {
  const { x, z, width, duration, phase } = fall
  const mat = new T.ShaderMaterial({
    uniforms: {
      clock,
      forest: { value: canopy },
      phase: { value: phase },
      duration: { value: duration },
    },
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    vertexShader:
      field +
      `
    attribute vec2 flow;
    uniform float clock,phase,duration;
    varying vec3 world;
    varying vec4 q;
    void main(){
      float age=flow.x;
      float f=max(0.,age/duration);
      float birth=clock-age;
      float across=position.x;
      vec2 a=vec2(across*9.+phase,birth*4.+flow.y);
      float eddy=noise(a)-.5;
      float riffle=noise(a*vec2(3.7,2.3))-.5;
      vec3 p=position;
      p.y+=(.021*eddy+.012*riffle)*(1.-smoothstep(0.,.3,f));
      p.z+=f*(.123*eddy+.043*riffle);
      p.x+=f*(.071*riffle+.039*eddy);
      world=(modelMatrix*vec4(p,1.)).xyz;
      q=vec4(uv.x,age,flow.y,across);
      gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    }`,
    fragmentShader:
      field +
      `
    uniform sampler2D forest;
    uniform float clock,phase,duration;
    varying vec3 world;
    varying vec4 q;
    void main(){
      // Advect every scale by release time. Uniform spacing in seconds
      // stretches into longer streaks as the sheet picks up speed.
      float age=q.y;
      float f=clamp(age/duration,0.,1.);
      float seed=phase+q.z*13.;
      float t=clock-age;
      float x=q.w;
      float swell=noise(vec2(x*8.+seed,t*3.6));
      x+=(swell-.5)*(.016+.053*f);
      float body=noise(vec2(x*15.+seed,t*4.3));
      float wave=noise(vec2(x*43.+seed,t*9.));
      float thread=noise(vec2(x*121.+seed,t*18.));
      float mist=noise(vec2(x*89.+seed,t*65.));
      float breakup=.34*body+.30*wave+.2*thread+.16*mist;
      float rim=min(q.x,1.-q.x);
      float edge=smoothstep(.0,.105,rim+(.02+.17*f)*(wave-.55));
      float channel=noise(vec2(x*12.+phase,phase+1.));
      float veil=1.-step(.5,q.z);
      float flux=.39*channel+.61*breakup;
      float lacing=noise(vec2(x*52.+seed,t*34.));
      flux+=f*f*.28*(lacing-.5);
      float density=smoothstep(.18+.19*f+.16*veil,.53+.12*f,flux);
      float air=smoothstep(.24,.86,breakup+.19*f*f+.20*(mist-.5));
      float churn=smoothstep(.85,1.,f);
      vec3 n=normalize(cross(dFdx(world),dFdy(world)));
      n=normalize(n+vec3(.48*(wave-.5)+.25*(thread-.5),.14*(mist-.5),0.));
      vec3 eye=normalize(cameraPosition-world);
      vec3 r=reflect(-eye,n);
      vec3 canopy=texture2D(forest,.5+.46*r.xy,1.7).rgb;
      float grazing=pow(1.-clamp(abs(dot(n,eye)),0.,1.),3.);
      float glint=pow(max(dot(r,normalize(vec3(.51,.7,-.64))),0.),48.);
      vec3 water=mix(vec3(.017,.087,.072),canopy,.29+.5*grazing);
      vec3 foam=vec3(.73,.91,.87)*(.64+.39*mist);
      vec3 c=mix(water,foam,clamp(.82*air+.31*churn,0.,1.));
      c+=vec3(1.,.93,.78)*(glint*1.6+.79*smoothstep(.67,.88,thread)*wave+.45*smoothstep(.72,.89,mist)*f);
      c*=.69+.34*sunPatch(world,clock);
      float opacity=edge*density*(.27+.35*air+.23*grazing+.17*churn)*(1.-.52*veil);
      gl_FragColor=vec4(c,opacity*smoothstep(-.029,.009,world.y));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  })
  const bands = []
  for (let i = 0; i < 5; i++) {
    const span = i ? 0.136 + 0.128 * rnd() : 0.958
    const band = {
      center: i ? (i - 2.5) * 0.222 : 0,
      span,
      speed: i ? 0.89 + 0.24 * rnd() : 0.83 + 0.06 * rnd(),
    }
    bands.push(band)
    const motion = []
    const strand = grid(i ? 22 : 56, 42, (u, v) => {
      const age = -0.31 + (duration + 0.325) * v
      motion.push(age, i)
      return track(fall, band, u, age)
    })
    strand.setAttribute('flow', new T.Float32BufferAttribute(motion, 2))
    mesh(root, strand, mat, x, 0, z)
  }

  whitewater(root, fall, clock)
  // Short-lived droplets arc out of the turbulent foot. Land each one
  // back at the waterline instead of wrapping it through the air.
  const count = 235
  const spray = new T.InstancedMesh(
    new T.SphereGeometry(1, 5, 3),
    new T.MeshBasicMaterial({
      color: 0xe7fff9,
      transparent: true,
      depthWrite: false,
      opacity: 0.64,
    }),
    count,
  )
  place(root, spray, x, 0, z)
  spray.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const hitSpeed = gravity * duration
  const beads = Array.from({ length: count }, (_, i) => {
    const [sx, , sz] = track(fall, bands[1 + (i % 4)], rnd(), duration)
    const offset = rnd(),
      energy = rnd(),
      angle = (rnd() - 0.5) * 4.32
    const r = 0.0024 + rnd() * 0.0052
    const vy = hitSpeed * (0.096 + 0.345 * energy ** 2)
    const speed = 0.28 + 0.94 * energy
    const life = (2 * vy) / gravity
    return {
      sx,
      sz,
      offset,
      r,
      vy,
      life,
      vx: speed * Math.sin(angle),
      vz: 0.24 + speed * Math.cos(angle),
    }
  })
  const o = new T.Object3D()
  return (t) => {
    beads.forEach(({ sx, sz, offset, r, vy, life, vx, vz }, i) => {
      const q = (offset + t / life) % 1
      const age = q * life
      o.position.set(sx + vx * age, 0.005 + age * (vy - 0.5 * gravity * age), sz + vz * age)
      const s = r * Math.sin(Math.PI * q) ** 0.45
      o.scale.set(s, s * (1 + 0.57 * Math.abs(vy - gravity * age)), s)
      o.updateMatrix()
      spray.setMatrixAt(i, o.matrix)
    })
    spray.instanceMatrix.needsUpdate = true
  }
}

// The fast sheet entrains air at impact. Lift the local surface into a
// low, broken roller, with the flecks carried out into the pond.
function whitewater(root, { x, landing, width, height, phase }, clock) {
  const foam = new T.ShaderMaterial({
    uniforms: {
      clock,
      phase: { value: phase },
      width: { value: width },
      strength: { value: Math.sqrt(height) },
    },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader:
      field +
      `
      uniform float clock,phase,width,strength;
      varying vec3 wash;
      void main(){
        vec2 p=position.xz;
        float a=p.x/width;
        float line=.044*sin(12.*a+phase)+.035*sin(22.*a-phase);
        float d=length(vec2(max(0.,abs(p.x)-width*.37),p.y-line));
        vec2 flow=vec2(p.x,p.y-clock*.67);
        float jet=noise(vec2(phase+a*12.,phase))*.54+.46;
        float rough=noise(flow*15.+phase)*.6+noise(flow*37.)*.4;
        float rise=exp(-72.*d*d)*jet;
        float h=strength*rise*(.009+.096*rough);
        wash=vec3(p,h);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p.x,h-.003,p.y,1.);
      }`,
    fragmentShader:
      field +
      `
      uniform float clock,phase;
      varying vec3 wash;
      void main(){
        vec2 p=wash.xy;
        vec2 flow=vec2(p.x,p.y-clock*.67);
        float eddy=noise(flow*19.+phase);
        float grains=noise(flow*68.+eddy*2.);
        float air=noise(flow*141.-eddy*2.);
        vec3 c=mix(vec3(.12,.32,.29),vec3(.95,1.,.98),smoothstep(.21,.78,.46*eddy+.32*grains+.22*air));
        float alpha=smoothstep(.002,.036,wash.z)*(.59+.39*grains);
        gl_FragColor=vec4(c,alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const g = grid(74, 32, (u, v) => [(u - 0.5) * (width + 0.63), 0, (v - 0.5) * 0.89])
  const roller = mesh(root, g, foam, x, 0, landing)
  roller.renderOrder = 1
}
