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
    pool: { value: new T.Vector3(1.3, 1.015, 12) },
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
    uniform vec3 pool;
    varying vec4 reflectedUV;
    varying vec3 eye;
    varying vec2 local;
    float swell(vec2 p){
      float r=length(p);
      float theta=atan(p.y,p.x);
      // Radially repeated disturbances spread from the individual spill points.
      vec2 splash=vec2(r-pool.y,(fract(theta*pool.z/6.283185+.5)-.5)*6.283185*pool.y/pool.z);
      float rings=length(splash)+.009*sin(39.*p.x+clock*5.)*sin(48.*p.y-clock*4.);
      float h=.0019*sin(103.*rings-16.*clock+3.*sin(theta*3.))*exp(-rings*10.);
      h+=.0008*sin(34.*r-6.*clock+sin(theta*11.));
      h+=.00055*cos(38.*p.x+19.*p.y+4.*clock);
      h+=.005*texture2D(ripple,p*.18+vec2(.013,-.033)*clock).r;
      return h;
    }
    void main(){
      float h=swell(local);
      vec2 slope=vec2(swell(local+vec2(.009,0.))-h,swell(local+vec2(0.,.009))-h)/.009;
      vec3 v=normalize(eye), n=normalize(vec3(-slope.x,1.,slope.y));
      float r=length(local);
      float fresnel=pow(1.-max(0.,dot(v,n)),3.);
      vec3 reflectedLight=vec3(.044,.059,.065);
      if(reflected>.001){
        vec2 uv=reflectedUV.xy/reflectedUV.w+slope*vec2(.065,.16);
        reflectedLight=mix(reflectedLight,texture2D(tDiffuse,clamp(uv,.001,.999)).rgb,reflected);
      }
      float impact=length(vec2(r-pool.y,(fract(atan(local.y,local.x)*pool.z/6.283185+.5)-.5)*6.283185*pool.y/pool.z));
      float foam=exp(-impact*34.)*smoothstep(.04,.17,length(slope));
      float edge=smoothstep(0.,.12,pool.x-r);
      vec3 deep=vec3(.025,.064,.056)*(.24+.76*edge);
      vec3 ray=reflect(-v,n);
      vec3 outColor=mix(deep,reflectedLight,.29+.66*fresnel);
      // Candle and sky highlights break up on the moving surface.
      float sky=pow(max(0.,dot(ray,normalize(vec3(-.27,.46,-.86)))),60.);
      float warm=pow(max(0.,dot(ray,normalize(vec3(.34,.28,-.91)))),100.);
      outColor+=vec3(.12,.15,.18)*sky+vec3(.64,.31,.09)*warm;
      vec2 light=local/pool.x-vec2(.47,-.44);
      outColor+=vec3(.31,.148,.048)*exp(-dot(light,light)*8.)*(.53+2.2*length(slope));
      outColor*=.45+.55*smoothstep(.19,.39,r/pool.x);
      outColor+=foam*vec3(.42,.48,.46);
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
  const g = patch(12, 60, (u, v) => {
    const dt = v * flight,
      vertical = up - gravity * dt
    const speed = Math.hypot(forward, vertical),
      angle = tau * u
    const radial = radius * Math.sqrt(Math.hypot(forward, up) / speed)
    const a = (radial * Math.cos(angle)) / speed
    return [
      r0 + forward * dt - a * vertical,
      y0 + dt * up - 0.5 * gravity * dt * dt + a * forward,
      radial * Math.sin(angle) * (r0 > 0.2 ? 2.3 - 0.95 * v : 1),
    ]
  })
  // Store elapsed flight time for features carried by the moving water.
  const uv = g.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setX(i, flight * uv.getY(i))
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
  function pool(radius, y, impact, count) {
    const small = new T.ShaderMaterial({
      vertexShader: surfaceShader.vertexShader,
      fragmentShader: surfaceShader.fragmentShader,
      uniforms: {
        ...uniforms,
        tDiffuse: { value: null },
        reflected: { value: 0 },
        pool: { value: new T.Vector3(radius, impact, count) },
      },
    })
    mesh(scene, new T.CircleGeometry(radius, 96), small, x, y, z).rotation.x = -pi / 2
  }
  pool(0.773, 1.244, 0.564, 8)
  pool(0.413, 1.765, 0.139, 9)
  const water = tone('#9daea6', 0.065, 0.27, {
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.54,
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
      float travel=(uv.x-flow)*48.+phase+position.z*74.;
      sparkle=sin(travel)*.52+.31*sin(2.74*travel)+.17*cos(travel*4.53);
      tail=smoothstep(.35,.98,u);
      vec3 transformed=position+normal*.0042*sparkle*(.28+tail);
      transformed.z+=sin(phase+u*12.-flow*5.)*.007*u;
      transformed.x+=.005*cos(travel*.49)*smoothstep(.02,.95,u);
    `,
      )
    shader.fragmentShader =
      'varying float sparkle; varying float tail;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float glint=smoothstep(.39,.93,sparkle);
      float broken=1.-tail*smoothstep(-.35,.55,-sparkle);
      float fresnel=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
      diffuseColor.a*=broken*(.34+.68*fresnel+.49*glint);
      outgoingLight+=vec3(.82,.86,.83)*(.09+.91*glint+.28*fresnel);
      #include <opaque_fragment>`,
      )
  }
  const rng = randomSequence(77)
  // Narrow, irregular rivulets run together at the lip before separating
  // as they accelerate. Splash particles use the same impact coordinates.
  const impacts = []
  function overflow(count, rim, y, impact, level, up, width) {
    const streams = [-1, 0, 1].map((k) =>
      jet(rim, y, impact + k * 0.012, level, up + k * 0.025, width * (1 + 0.26 * k)),
    )
    for (let j = 0; j < count; j++) {
      const a = (j * tau) / count
      const k = j % 3
      const r = impact + (k - 1) * 0.012
      place(streams[k], water, x, 0, z, 1, 1, 1, 0, a)
      impacts.push({ a, r, y: level })
      if (rim > 0.2) {
        for (const side of j % 3 === 1 ? [-1, 1] : [j % 2 ? 1 : -1]) {
          const angle = a + side * (0.018 + rng() * 0.046)
          place(streams[0], water, x, 0, z, 1, 1, 0.46 + rng() * 0.48, 0, angle)
        }
      }
    }
  }
  overflow(9, 0.019, 1.86, 0.139, 1.765, 1.58, 0.013)
  overflow(8, 0.401, 1.767, 0.564, 1.244, 0.095, 0.016)
  overflow(12, 0.765, 1.249, 1.015, 0.473, 0.103, 0.02)
  const drops = new T.InstancedMesh(
    new T.SphereGeometry(0.0055, 5, 4),
    tone('#ceecff', 0.13, 0.22, {
      emissive: '#b8c3bf',
      emissiveIntensity: 0.46,
      transparent: true,
      opacity: 0.74,
    }),
    impacts.length * 17,
  )
  scene.add(drops)
  drops.frustumCulled = false
  const paths = Array.from({ length: drops.count }, (_, i) => {
    const { a, r, y } = impacts[i % impacts.length]
    const b = tau * rng()
    const speed = (0.39 + 0.88 * rng()) * (r < 0.2 ? 0.6 : 1)
    return {
      dx: Math.cos(a) * r,
      dz: -Math.sin(a) * r,
      y,
      vx: 0.35 * Math.cos(b),
      vz: 0.35 * Math.sin(b),
      speed,
      flight: (2 * speed) / gravity,
      delay: 3 * rng(),
      size: 0.25 + 0.72 * rng(),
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
