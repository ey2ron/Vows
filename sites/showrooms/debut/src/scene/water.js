import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { add, mesh, tone, patch, tau, pi, step, randomSequence } from './kit'

const surfaceShader = {
  name: 'Rippled pool',
  uniforms: {
    tDiffuse: { value: null },
    color: { value: null },
    textureMatrix: { value: null },
    clock: { value: 0 },
    reflected: { value: 0 },
    ripple: { value: null },
  },
  vertexShader: `
    varying vec4 reflectedUV;
    varying vec3 eye;
    varying vec2 local;
    uniform mat4 textureMatrix;
    void main(){
      local=position.xy;
      reflectedUV=textureMatrix*vec4(position,1.);
      eye=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader: `
    uniform sampler2D tDiffuse,ripple;
    uniform float clock,reflected;
    varying vec4 reflectedUV;
    varying vec3 eye;
    varying vec2 local;
    float swell(vec2 p){
      float r=length(p);
      float theta=atan(p.y,p.x);
      // Radially repeated disturbances spread from the individual spill points.
      vec2 splash=vec2(r-1.085,(fract(theta*4.45634+.5)-.5)*.244);
      float rings=length(splash);
      float h=.002*sin(81.*rings-14.*clock)*exp(-rings*7.);
      h+=.0008*sin(34.*r-6.*clock+sin(theta*11.));
      h+=.00055*cos(38.*p.x+19.*p.y+4.*clock);
      h+=.006*texture2D(ripple,p*.18+vec2(.013,-.033)*clock).r;
      return h;
    }
    void main(){
      float h=swell(local);
      vec2 slope=vec2(swell(local+vec2(.009,0.))-h,swell(local+vec2(0.,.009))-h)/.009;
      vec3 v=normalize(eye), n=normalize(vec3(-slope.x,1.,slope.y));
      float r=length(local);
      float fresnel=pow(1.-max(0.,dot(v,n)),3.);
      vec3 reflectedLight=vec3(.18,.21,.32);
      if(reflected>.001){
        vec2 uv=reflectedUV.xy/reflectedUV.w+slope*vec2(.065,.16);
        reflectedLight=mix(reflectedLight,texture2D(tDiffuse,clamp(uv,.001,.999)).rgb,reflected);
      }
      float foam=exp(-63.*abs(r-1.085))*smoothstep(.08,.24,length(slope));
      float edge=smoothstep(.275,.49,r)*(1.-smoothstep(1.17,1.31,r));
      vec3 deep=vec3(.027,.063,.079)*(.28+.72*edge);
      vec3 outColor=mix(deep,reflectedLight,.37+.57*fresnel);
      vec3 ray=reflect(-v,n);
      float path=exp(-36.*pow(abs(local.x-.14-.09*local.y+.4*slope.x),2.));
      outColor+=vec3(.36,.52,.81)*path*(.018+1.67*pow(abs(sin(5.*ray.y+17.*slope.y)),21.));
      outColor+=foam*vec3(.3,.33,.38);
      gl_FragColor=vec4(outColor,1.);
      #include <colorspace_fragment>
    }`,
}

const gravity = 9.81
// Solve the time of impact with the tier below. Mass conservation narrows
// each jet as it accelerates. The falling sheet breaks into beads near impact.
function jet(r0, y0, r1, y1, up, radius) {
  const flight = (up + Math.sqrt(up * up + 2 * gravity * (y0 - y1))) / gravity
  const forward = (r1 - r0) / flight
  const g = patch(7, 32, (u, v) => {
    const dt = v * flight,
      vertical = up - gravity * dt
    const speed = Math.hypot(forward, vertical),
      angle = tau * u
    const radial = radius * Math.sqrt(Math.hypot(forward, up) / speed)
    const a = (radial * Math.cos(angle)) / speed
    return [
      r0 + forward * dt - a * vertical,
      y0 + dt * up - 0.5 * gravity * dt * dt + a * forward,
      radial * Math.sin(angle),
    ]
  })
  return g
}
export function runningWater(scene, m, place, x, z) {
  const basin = add(
    scene,
    new Reflector(new T.CircleGeometry(1.307, 72), {
      textureWidth: 512,
      textureHeight: 320,
      multisample: 0,
      clipBias: 0.0001,
      shader: surfaceShader,
    }),
    x,
    0.473,
    z,
  )
  basin.rotation.x = -pi / 2
  const uniforms = basin.material.uniforms
  uniforms.ripple.value = m.mineral
  const mirror = basin.onBeforeRender
  basin.onBeforeRender = function (renderer, ...args) {
    if (uniforms.reflected.value > 0) mirror.call(this, renderer, ...args)
  }
  // The smaller bowl keeps the same wave scale without a recursive mirror.
  const small = new T.ShaderMaterial({
    vertexShader: surfaceShader.vertexShader,
    fragmentShader: surfaceShader.fragmentShader,
    uniforms: { ...uniforms, tDiffuse: { value: null }, reflected: { value: 0 } },
  })
  const tier = mesh(scene, new T.CircleGeometry(0.753, 52), small, x, 1.233, z)
  tier.rotation.x = -pi / 2
  const water = tone('#bcd5e7', 0.115, 0.38, {
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  })
  const time = uniforms.clock
  water.onBeforeCompile = (shader) => {
    shader.uniforms.flow = time
    shader.vertexShader =
      'uniform float flow; varying float sparkle; varying float tail;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      float phase=instanceMatrix[0].x*71.+instanceMatrix[0].z*23.;
      float u=uv.y;
      float travel=u*58.-31.*flow+phase;
      sparkle=sin(travel)*.52+.31*sin(2.74*travel)+.17*cos(travel*4.53);
      tail=smoothstep(.35,.98,u);
      vec3 transformed=position+normal*.003*sparkle*(.22+tail);
      transformed.z+=sin(phase+u*12.-flow*5.)*.005*u;
    `,
      )
    shader.fragmentShader =
      'varying float sparkle; varying float tail;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float glint=smoothstep(.39,.93,sparkle);
      float broken=1.-tail*smoothstep(.01,.62,-sparkle);
      diffuseColor.a*=broken*(.46+.77*glint);
      outgoingLight+=vec3(.48,.71,1.)*(.067+1.63*glint);
      #include <opaque_fragment>`,
      )
  }
  const rng = randomSequence(77)
  const jets = Array.from({ length: 4 }, (_, i) =>
    jet(0.041, 1.799, 0.69, 1.226, 1.98 + 0.074 * i, 0.009),
  )
  const falls = Array.from({ length: 4 }, (_, i) =>
    jet(0.756, 1.245, 1.06 + i * 0.014, 0.468, 0.32 + 0.025 * i, 0.0105),
  )
  for (let j = 0; j < 28; j++) {
    const a = (j * tau) / 28
    place(falls[j % 4], water, x, 0, z, 1, 1, 1, 0, a)
    if (j % 2) place(jets[(j >> 1) % 4], water, x, 0, z, 1, 1, 1, 0, a)
  }
  const drops = new T.InstancedMesh(
    new T.SphereGeometry(0.0055, 5, 4),
    tone('#ceecff', 0.13, 0.22, {
      emissive: '#93aece',
      emissiveIntensity: 0.46,
      transparent: true,
      opacity: 0.74,
    }),
    28 * 12,
  )
  scene.add(drops)
  drops.frustumCulled = false
  const paths = Array.from({ length: drops.count }, (_, i) => {
    const a = (tau * (i % 28)) / 28,
      b = tau * rng(),
      upper = i % 3 === 0
    const speed = 0.59 + 0.97 * rng()
    const r = upper ? 0.69 : 1.06 + (i % 4) * 0.014
    return {
      dx: Math.cos(a) * r,
      dz: -Math.sin(a) * r,
      y: upper ? 1.231 : 0.474,
      vx: 0.35 * Math.cos(b),
      vz: 0.35 * Math.sin(b),
      speed,
      flight: (2 * speed) / gravity,
      delay: 3 * rng(),
      size: 0.31 + 0.84 * rng(),
    }
  })
  const mat = new T.Matrix4()
  return (t, p, reflect) => {
    time.value = t
    uniforms.reflected.value = reflect ? step(3.64, 4.4, p) * (1 - step(5.48, 5.72, p)) : 0
    drops.visible = p > 2.45 && p < 5.78
    if (!drops.visible) return
    paths.forEach(({ dx, dz, y, vx, vz, speed, flight, delay, size }, i) => {
      const elapsed = (t + delay) % flight
      const a = speed - gravity * elapsed
      mat.makeScale(size, size * (1 + Math.abs(a)), size)
      mat.setPosition(
        x + dx + vx * elapsed,
        y + elapsed * (speed - 0.5 * gravity * elapsed),
        z + dz + vz * elapsed,
      )
      drops.setMatrixAt(i, mat)
    })
    drops.instanceMatrix.needsUpdate = true
  }
}
