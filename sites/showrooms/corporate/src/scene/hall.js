import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { mesh, drum, surface, basic, PI, smooth } from './kit.js'
import { garden, skyline } from './garden.js'

export function buildHall(scene, k, chairs, time) {
  const { beam, stone, iron, oak, walnut, brass, glass, cloth, lamp, shade, instance } = k
  const air = garden(scene, k, time),
    sky = skyline(scene, k)
  const floor = surface(0xc4ae99, 0.36, 0.04, { map: stone.map })
  beam(floor, 0, -0.062, 2, 20, 0.12, 30)
  const glint = new Reflector(new T.PlaneGeometry(3.93, 18), {
    color: 0xaaaaaa,
    textureWidth: 352,
    textureHeight: 256,
    multisample: 0,
    clipBias: 0.0005,
  })
  glint.material.transparent = true
  glint.material.depthWrite = false
  glint.material.fragmentShader = glint.material.fragmentShader.replace(
    'base.rgb, color ), 1.0',
    'base.rgb, color ), 0.18',
  )
  glint.rotation.x = -PI / 2
  glint.position.set(0, 0, 2.9)
  scene.add(glint)
  const seam = surface(0x998878)
  for (let i = 0; i < 17; i++) beam(seam, 0, -0.0017, 11.8 - i * 1.1, 3.94, 0.0004, 0.005)
  const aisle = []
  const registrationLight = basic(0x43342a)
  function strip(x, y, z, length) {
    const light = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        head: { value: 13 },
        lengthM: { value: length },
        start: { value: z + length / 2 },
        evening: { value: 0 },
      },
      vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 v;uniform float head,lengthM,start,evening;
   void main(){float d=start-v.y*lengthM-head;float x=abs(v.x-.5);
     gl_FragColor=vec4(mix(vec3(4.,2.25,.8),vec3(.15,2.4,2.2),evening*.77)*(1.+4.*exp(-abs(d)*2.)),smoothstep(-.65,.08,d)*(.97*(1.-smoothstep(.026,.05,x))+.32*exp(-x*7.)));
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
   }`,
    })
    mesh(scene, new T.PlaneGeometry(0.55, length), light, x, y, z).rotation.x = -PI / 2
    aisle.push(light.uniforms)
  }
  // The slatted vault runs into a fan of oak behind the screen.
  for (let i = -23; i <= 23; i++) {
    const x = i * 0.205
    beam(k.walnut, x, 10.05 - 0.032 * x * x, 2, 0.135, 0.35, 29)
    if (i % 8 === 0) {
      beam(iron, x + 0.102, 9.903 - 0.032 * x * x, 2, 0.065, 0.034, 29)
      for (let z = -11; z < 16; z += 1.12)
        beam(lamp, x + 0.102, 9.88 - 0.032 * x * x, z, 0.056, 0.019, 0.119)
    }
  }
  beam(iron, 0, 10.31, 2, 9.55, 0.14, 29)
  for (let i = -55; i <= 55; i++) {
    const x = i * 0.165,
      h = 9.72 - 0.03 * x * x
    beam(walnut, x, h / 2, -11.67, 0.092, h, 0.2)
    beam(iron, x, h / 2, -11.84, 0.17, h, 0.12)
  }
  for (const s of [-1, 1]) {
    // Curtain wall, skylight stack and lighting coves
    beam(glass, s * 9.2, 4.78, 2, 0.025, 9.55, 28)
    beam(glass, s * 7, 9.56, 2, 4.5, 0.023, 28)
    for (let i = -6; i < 9; i++) {
      beam(iron, s * 9.17, 4.79, i * 2, 0.135, 9.6, 0.094)
      beam(iron, s * 7, 9.49, i * 2, 4.46, 0.14, 0.095)
    }
    for (let i = 0; i <= 4; i++) {
      beam(iron, s * 9.16, 0.25 + 2.29 * i, 2, 0.085, 0.05, 28)
      beam(iron, s * (4.78 + 1.11 * i), 9.51, 2, 0.066, 0.109, 28)
    }
    for (let i = 0; i < 5; i++) {
      beam(oak, s * 8.81, 4.65, -10 + 6 * i, 0.27, 9.3, 0.4)
      beam(brass, s * 8.665, 4.65, -10 + 6 * i, 0.024, 9.3, 0.17)
      beam(lamp, s * 8.649, 4.65, -10 + 6 * i, 0.011, 9.3, 0.033)
    }
    strip(s * 1.965, 0.004, 2.94, 18.4)
    beam(brass, s * 1.965, -0.001, 2.94, 0.081, 0.004, 18.4)
    // Linen bolsters, cushions and rebated kickboards on five hardwood tiers.
    const cushion = new RoundedBoxGeometry(0.66, 0.156, 0.649, 2, 0.059)
    for (let j = 0; j < 5; j++) {
      const x = s * (2.45 + j * 0.86),
        h = 0.34 + j * 0.36
      beam(walnut, x, h / 2, 1.75, 0.87, h, 8.96)
      beam(oak, x - s * 0.016, h / 2 + 0.035, 1.75, 0.88, h - 0.068, 9.04)
      beam(brass, x - s * 0.45, h - 0.033, 1.75, 0.017, 0.022, 9.02)
      beam(lamp, x - s * 0.442, 0.047 + j * 0.36, 1.75, 0.017, 0.015, 9.02)
      for (let i = 0; i < 13; i++) {
        const z = -2.37 + i * 0.687
        const tint = [0xfffcf8, 0xf4e7dc, 0xeee4d9, 0xfffaf3][(i * 7 + j) % 4]
        instance(cushion, cloth, x - s * 0.069, h + 0.08, z, 1, 1, 1, 0, 0, 0, tint)
        instance(cushion, cloth, x + s * 0.312, h + 0.253, z, 0.56, 0.73, 1, 0, 0, s * 1.48, tint)
      }
    }
    // An open end on each meeting room keeps the crossing clear.
    for (const z of [-3.41, -6.31]) {
      beam(glass, 6.57 * s, 1.75, z, 4.58, 3.5, 0.021)
      for (const x of [4.28, 6.57, 8.84]) beam(brass, x * s, 1.75, z, 0.04, 3.5, 0.041)
      beam(k.frost, 6.57 * s, 1.1, z, 4.58, 0.11, 0.03)
    }
    beam(s < 0 ? oak : iron, s * 6.57, 3.56, -4.86, 4.64, 0.15, 3.04)
    beam(lamp, s * 6.57, 3.465, -4.86, 4.34, 0.023, 0.068)
    // Registration and networking lounge
    beam(walnut, s * 3.86, 0.51, 8.37, 4.19, 1.02, 0.85)
    beam(stone, s * 3.86, 1.036, 8.37, 4.24, 0.07, 0.94)
    beam(brass, s * 3.86, 0.943, 8.815, 4.2, 0.036, 0.025)
    beam(registrationLight, s * 3.86, 0.093, 8.825, 4.2, 0.026, 0.025)
    for (let i = 0; i < 65; i++) beam(oak, s * (1.8 + i * 0.064), 0.53, 8.804, 0.046, 0.74, 0.025)
    for (const z of [8.2, 11.7]) {
      drum(scene, stone, s * 7.16, 0.62, z, 0.61, 0.055)
      drum(scene, brass, s * 7.16, 0.3, z, 0.082, 0.6)
      drum(scene, brass, s * 7.16, 0.021, z, 0.34, 0.04)
    }
  }
  beam(glass, 0, 4.77, 16, 18.4, 9.55, 0.034)
  for (let x = -9; x <= 9; x += 1.5) beam(iron, x, 4.8, 16, 0.089, 9.6, 0.11)
  for (let y = 0; y < 10; y += 2.32) beam(iron, 0, y, 16, 18.4, 0.075, 0.1)
  // Illuminated, stepped stage
  for (let i = 0; i < 5; i++) {
    const z = -6.23 - i * 0.31
    beam(walnut, 0, 0.075 + i * 0.15, z, 6 + i * 0.53, 0.148, 0.327)
    beam(oak, 0, 0.142 + i * 0.15, z, 6.04 + i * 0.53, 0.035, 0.334)
    beam(lamp, 0, 0.111 + i * 0.15, z + 0.167, 6 + i * 0.53, 0.023, 0.018)
  }
  beam(walnut, 0, 0.368, -9.59, 17.9, 0.736, 4.95)
  beam(oak, 0, 0.748, -9.59, 17.91, 0.034, 4.96)
  beam(lamp, 0, 0.705, -7.1, 17.91, 0.031, 0.03)
  chairs.updateMatrixWorld()
  chairs.traverse((obj) => {
    if (!obj.isMesh) return
    const geo = obj.geometry.applyMatrix4(obj.matrixWorld)
    obj.material.dispose()
    const mat = obj.name.startsWith('Foot') ? brass : cloth
    for (const x of [-2.94, -1.51, 1.51, 2.94])
      instance(geo, mat, x, 0.773, -9.48, 1, 1, 1, 0, -x * 0.16)
    for (const s of [-1, 1])
      for (const z of [7.39, 9.07, 10.86, 12.54])
        instance(geo, mat, 7.15 * s, 0.01, z, 1, 1, 1, 0, z === 7.39 || z === 10.86 ? 0 : PI)
  })
  for (const x of [-2.94, -1.51, 1.51, 2.94]) shade(scene, x, 0.766, -9.48, 1.75, 1.31)
  for (const x of [-2.21, 2.21]) {
    drum(scene, brass, x, 1.006, -9.14, 0.16, 0.48, 0.237)
    drum(scene, stone, x, 1.26, -9.14, 0.29, 0.033)
  }
  const lamps = []
  for (const s of [-1, 1]) {
    const spot = new T.SpotLight(0xffc37a, 0, 13, 0.38, 0.72, 1.4)
    spot.position.set(s * 3.38, 9.5, -8)
    spot.target.position.set(s * 2, 0.78, -9.4)
    scene.add(spot, spot.target)
    lamps.push(spot)
    drum(scene, iron, s * 3.38, 9.55, -8, 0.16, 0.34)
    drum(scene, lamp, s * 3.38, 9.37, -8, 0.133, 0.02)
  }
  return {
    glint,
    update(p, t, dark, low) {
      sky(dark)
      registrationLight.color.setScalar(0.098).lerp(lamp.color, smooth(0.46, 0.594, p))
      for (const u of aisle) {
        u.head.value = 13 - 20 * smooth(0.563, 0.837, p)
        u.evening.value = dark
      }
      lamps.forEach((l) => (l.intensity = dark * 87))
      air.position.y = 0.22 * Math.sin(t * 0.24)
      air.position.x = 0.19 * Math.cos(t * 0.33)
      glint.visible =
        !low && p > 0.5 && p < 7.1 && (p < 1.8 || p > 6.25 || Math.abs(p - Math.round(p)) > 0.23)
    },
  }
}
