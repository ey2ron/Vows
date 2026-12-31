import * as T from 'three'
import { V, PI, drum, surface, ctx, texture, mesh } from './kit.js'
export function garden(scene, k, time) {
  const { rng, instance } = k
  const bark = surface(0x7c5738),
    branch = new T.CylinderGeometry(0.55, 1, 1, 6)
  const leaves = [],
    colors = []
  const base = new T.Color(),
    axis = new V(0, 1, 0),
    rod = new T.Quaternion(),
    rot = new T.Euler()
  function twig(from, to, r) {
    const dir = to.clone().sub(from)
    rot.setFromQuaternion(rod.setFromUnitVectors(axis, dir.clone().normalize()))
    instance(
      branch,
      bark,
      ...from.clone().lerp(to, 0.5).toArray(),
      r,
      dir.length(),
      r,
      rot.x,
      rot.y,
      rot.z,
    )
  }
  function spray(p, s, n) {
    for (let i = 0; i < n; i++) {
      const v = new V(rng() - 0.5, rng() - 0.5, rng() - 0.5).normalize()
      const pos = p.clone().addScaledVector(v, s * rng() ** 0.45)
      const length = (0.127 + 0.139 * rng()) * Math.min(1, s * 5)
      const across = new V(v.z, 0.18 * rng(), -v.x).normalize().multiplyScalar(length * 0.29)
      const tip = pos.clone().addScaledVector(v, length)
      const mid = pos.clone().lerp(tip, 0.5)
      mid.y += length * 0.18
      tip.y -= length * 0.16
      const shade = T.MathUtils.clamp(0.24 + 0.39 * rng() + (0.36 * (pos.y - p.y)) / s, 0, 1)
      base.setHSL(0.202 + 0.08 * rng(), 0.42 + 0.27 * rng(), 0.074 + 0.4 * shade)
      for (const pt of [pos, mid.clone().add(across), tip, pos, tip, mid.sub(across)]) {
        leaves.push(...pt.toArray())
        colors.push(...base.toArray())
      }
    }
  }
  function tree(x, z, h, r = 0.8) {
    drum(scene, k.stone, x, 0.39, z, r, 0.78, r * 0.86)
    drum(scene, k.walnut, x, 0.78, z, r * 0.97, 0.02)
    drum(scene, k.brass, x, 0.09, z, r * 0.89, 0.026)
    k.shade(scene, x, 0, z, r * 3.7, r * 3.7)
    const origin = new V(x, 0.77, z),
      fork = new V(x + 0.075 * rng(), h * 0.39, z)
    twig(origin, fork, 0.022 * h)
    for (let i = 0; i < 8; i++) {
      const angle = i * 2.4,
        distance = (1 - i / 10) * h * 0.215
      const end = new V(
        x + Math.cos(angle) * distance,
        h * (0.57 + i * 0.049),
        z + Math.sin(angle) * distance,
      )
      const knot = fork.clone().lerp(end, 0.54)
      knot.y -= h * 0.057
      twig(fork, knot, h * 0.009)
      twig(knot, end, h * 0.006)
      for (let j = 0; j < 5; j++) {
        const tip = end
          .clone()
          .addScaledVector(new V(rng() - 0.5, rng() * 0.8, rng() - 0.5), h * 0.213)
        twig(end, tip, h * 0.0028)
        spray(tip, h * (0.076 + rng() * 0.062), 76)
      }
    }
    for (let i = 0; i < 10; i++)
      spray(
        new V(x + r * 0.64 * Math.cos(i * 2.4), 0.91, z + r * 0.64 * Math.sin(i * 2.4)),
        r * 0.45,
        105,
      )
  }
  for (const sign of [-1, 1]) {
    tree(sign * 5.28, 7.65, 6.65)
    tree(sign * 6.55, -2.25, 6.45)
    tree(sign * 5.29, -9.46, 6.15)
    tree(sign * 7.4, 13, 5.35)
    for (let j = 0; j < 4; j++) {
      const x = sign * (2.45 + j * 0.86),
        y = 0.44 + j * 0.36
      for (const z of [-3, 6.46]) {
        k.beam(k.walnut, x, y / 2, z, 0.88, y, 0.56)
        for (let l = -1; l <= 1; l++) spray(new V(x + 0.27 * l, y + 0.16, z), 0.32, 110)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(leaves, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  const green = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true })
  const wind = (shader) => {
    shader.uniforms.uTime = time
    shader.vertexShader =
      'uniform float uTime;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
    vec3 transformed=position;
    transformed.x+=.006*max(position.y-.6,0.)*sin(uTime*1.1+position.x*.8+position.z*1.7+position.y);
  `,
      )
  }
  green.onBeforeCompile = wind
  const canopy = mesh(scene, geo, green)
  const depth = (canopy.customDepthMaterial = new T.MeshDepthMaterial({
    depthPacking: T.RGBADepthPacking,
    side: T.DoubleSide,
  }))
  depth.onBeforeCompile = wind
  const dust = []
  for (let i = 0; i < 960; i++) dust.push(rng() * 15 - 7.5, rng() * 8, rng() * 26 - 11)
  const motes = new T.BufferGeometry()
  motes.setAttribute('position', new T.Float32BufferAttribute(dust, 3))
  const air = new T.Points(
    motes,
    new T.PointsMaterial({
      color: 0xffedc5,
      size: 0.012,
      transparent: true,
      opacity: 0.17,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  scene.add(air)
  return air
}

export function skyline(scene, k) {
  const { rng } = k
  const g = ctx(512, 1024)
  g.fillStyle = '#0c1924'
  g.fillRect(0, 0, 512, 1024)
  for (let y = 0; y < 64; y++)
    for (let x = 0; x < 24; x++) {
      g.fillStyle = rng() < 0.22 ? (rng() < 0.45 ? '#ffda93' : '#97d6f2') : '#25394a'
      g.fillRect(x * 21 + 1, y * 16 + 2, 16, 9)
    }
  const windows = new T.MeshBasicMaterial({ map: texture(g) })
  const haze = { value: 0.56 }
  windows.onBeforeCompile = (shader) => {
    shader.uniforms.skyHaze = haze
    shader.fragmentShader =
      'uniform float skyHaze;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
   #include <map_fragment>
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75,.93,1.05),skyHaze);
  `,
      )
  }
  for (let i = 0; i < 54; i++) {
    const a = (PI * 2 * i) / 54,
      r = 27 + rng() * 13,
      h = 9 + rng() * 26
    k.beam(windows, r * Math.sin(a), h / 2 - 17, r * Math.cos(a), 3 + rng() * 4, h, 4, 0, a)
  }
  const sky = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: { dusk: { value: 0 } },
    vertexShader: `varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float dusk;varying vec3 v;void main(){
 vec3 d=normalize(v);
 float a=smoothstep(-.065,.75,d.y);
 vec3 c=mix(mix(vec3(2.9,2.57,1.9),vec3(.34,.68,1.21),a),mix(vec3(.145,.081,.10),vec3(.002,.013,.047),sqrt(a)),dusk);
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  })
  mesh(scene, new T.SphereGeometry(64, 32, 16), sky).castShadow = false
  return (dark) => {
    sky.uniforms.dusk.value = dark
    haze.value = 0.58 * (1 - dark)
    windows.color.setScalar(0.56 + dark * 0.98)
  }
}
