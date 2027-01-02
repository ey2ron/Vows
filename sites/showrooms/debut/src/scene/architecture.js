import { runningWater } from './water'
import * as T from 'three'
import { add, basic, mesh, patch, tone, turn, tube, pi, tau, step, randomSequence } from './kit'
import { arches, lightTimes } from '../invitations/lights'
const { sin, cos } = Math
export function stonework(scene, m, batch, flowers) {
  const rng = randomSequence(731),
    { place } = batch
  const cube = new T.BoxGeometry(),
    disc = new T.CylinderGeometry(1, 1, 1, 48)
  const orb = new T.SphereGeometry(1, 12, 9)
  // Staggered weathered flagstones with a chamfer along each joint.
  const slab = new T.ExtrudeGeometry(
    new T.Shape(
      [
        [-0.5, -0.5],
        [0.5, -0.5],
        [0.5, 0.5],
        [-0.5, 0.5],
      ].map(([x, y]) => new T.Vector2(x, y)),
    ),
    { depth: 0.08, bevelSize: 0.007, bevelThickness: 0.007, bevelSegments: 1 },
  ).rotateX(-pi / 2)
  const paving = tone('#d1cbd1', 0.56, 0.085, {
    map: m.limestone,
    bumpMap: m.limestone,
    bumpScale: 0.01,
  })
  // Contact under the rose borders and pools of amber scattered along
  // the path. Sample in world space so the joints never break the penumbra.
  // Project the six rails around the actual wick. Each side ignites on its
  // own cue, so one lantern cannot light the paving under its opposite.
  const glowLevels = arches.map((z) => new T.Vector3(z + 0.729, 0, 0))
  const clock = { value: 0 }
  paving.onBeforeCompile = (shader) => {
    shader.uniforms.pools = { value: glowLevels }
    shader.uniforms.breath = clock
    shader.vertexShader =
      'varying vec3 ground;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
  ground=(instanceMatrix*vec4(position,1.)).xyz;
  #include <project_vertex>`,
      )
    shader.fragmentShader =
      'uniform vec3 pools[9]; uniform float breath; varying vec3 ground;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
  vec2 q=ground.xz;
  float d=abs(q.x);
  float shade=.39+.49*(1.-smoothstep(.25,2.32,d));
  float streaks=sin(q.x*8.+sin(q.y*7.))+sin(q.y*14.+q.x*5.+sin(q.x*14.));
  float rays=smoothstep(-.8,1.7,streaks);
  outgoingLight*=shade*(.78+.22*rays);
  vec3 bay=pools[0];
  for(int i=1;i<9;i++){
    if(abs(q.y-pools[i].x)<abs(q.y-bay.x))bay=pools[i];
  }
  float phase=4.72*breath+bay.x+sign(q.x);
  vec2 offset=vec2(d-1.648,q.y-bay.x);
  float r=(q.x<0.?bay.y:bay.z)*exp(-1.67*dot(offset,offset));
  float shutter=abs(sin(3.*atan(offset.y+.012*sin(phase),offset.x)+.054*sin(phase)));
  outgoingLight+=mix(.66,1.,smoothstep(.03,.48,shutter))*r*vec3(.49,.198,.062)*(.73+.11*streaks+.038*sin(breath*6.+q.y*2.));
  #include <opaque_fragment>`,
      )
  }
  const grass = tone('#141f18', 0.94, 0, { map: m.mineral })
  place(cube, grass, 0, -0.18, -17, 290, 0.18, 290)
  place(cube, m.limb, 0, -0.088, -17, 5.5, 0.126, 54)
  for (let row = -14; row < 66; row++) {
    const z = -row * 0.68
    const wide = z < -18.55 && z > -27.1
    let x = wide ? -4.3 : -2.52
    const end = -x
    while (end - x > 0.08) {
      let width = 0.66 + rng() * 0.58
      if (end - x - width < 0.46) width = end - x
      const k = 0.61 + rng() * 0.34
      place(
        slab,
        paving,
        x + width / 2,
        -0.088 - rng() * 0.006,
        z,
        width - 0.021,
        1,
        0.663,
        0,
        rng() * 0.004,
        0,
        new T.Color(k, k, k),
      )
      x += width
    }
  }
  m.stone.userData.cast = true
  const shaft = turn(
    [
      [0.29, 0],
      [0.29, 0.18],
      [0.254, 0.22],
      [0.254, 0.29],
      [0.224, 0.31],
      [0.212, 2.12],
      [0.24, 2.16],
      [0.24, 2.2],
      [0.29, 2.23],
      [0.29, 2.31],
      [0.27, 2.35],
    ],
    16,
  )
  const arch = new T.TorusGeometry(2.32, 0.095, 9, 48, pi)
  const rail = new T.TorusGeometry(2.32, 0.022, 6, 46, pi)
  const mortise = new T.TorusGeometry(0.22, 0.013, 6, 20).rotateX(pi / 2)
  const urn = turn(
    [
      [0.236, 0],
      [0.236, 0.04],
      [0.185, 0.056],
      [0.175, 0.09],
      [0.096, 0.14],
      [0.094, 0.21],
      [0.135, 0.24],
      [0.254, 0.28],
      [0.299, 0.37],
      [0.31, 0.52],
      [0.338, 0.55],
      [0.338, 0.595],
      [0.26, 0.59],
      [0.25, 0.49],
      [0, 0.31],
    ],
    32,
  )
  const foot = turn(
    [
      [0.32, 0],
      [0.32, 0.09],
      [0.27, 0.13],
      [0.265, 0.62],
      [0.31, 0.67],
      [0.31, 0.72],
      [0, 0.72],
    ],
    8,
  )
  for (const [i, z] of arches.entries()) {
    place(arch, m.bronze, 0, 2.31, z)
    for (const offset of [-0.19, 0.19]) place(rail, m.brass, 0, 2.31, z + offset)
    for (let h = 0; h < 25; h++) {
      const a = (pi * h) / 24
      place(cube, m.bronze, 2.32 * cos(a), 2.31 + 2.32 * sin(a), z, 0.043, 0.05, 0.41, 0, 0, a)
    }
    for (const side of [-1, 1]) {
      const x = side * 2.32
      place(shaft, m.stone, x, 0, z)
      flowers.column(x, z, 0.29, 2.35)
      for (let n = 1; n <= 5; n++) place(mortise, m.bronze, x, 0.29 + n * 0.371, z)
      m.shadow(scene, x, 0.008, z, 1.44)
      for (let j = 0; j < 6; j += 2)
        flowers.cluster(
          x + 0.145 * sin(j),
          1.88 + j * 0.191,
          z + 0.47,
          0.13 + rng() * 0.077,
          i === 3 && side === 1,
          false,
          -side * 0.35,
        )
      const ux = side * 2.065,
        uz = z - 1.53
      if (z < -33 || (i === 0 && side === -1)) continue
      place(foot, m.stone, ux, 0, uz)
      place(urn, m.marble, ux, 0.72, uz)
      flowers.column(ux, uz, 0.338, 1.315)
      for (let j = 0; j < 14; j++) {
        const a = (tau * j) / 14
        place(orb, m.marble, ux + 0.247 * cos(a), 1.13, uz + 0.247 * sin(a), 0.072, 0.14, 0.072)
      }
      for (let j = 0; j < 7; j++) {
        const a = j * 2.4,
          d = 0.34 * Math.sqrt(j / 7)
        flowers.cluster(
          ux + cos(a) * d,
          1.68 - 0.59 * d + rng() * 0.12,
          uz + sin(a) * d,
          0.115 + 0.047 * rng(),
          (i === 2 || i === 3) && side > 0,
          true,
          null,
          { x: ux + cos(a) * d * 0.28, y: 1.19, z: uz + sin(a) * d * 0.28 },
        )
      }
      m.shadow(scene, ux, 0.01, uz, 1.35)
    }
  }
  // Layered yews behind the borders keep the night sky between the crowns.
  const yew = patch(14, 22, (s, v) => {
    const a = s * tau,
      r = (0.79 + rng() * 0.27) * Math.pow(sin(pi * v), 0.38) * (1.35 - 0.7 * v)
    return [cos(a) * r, v * 2 - 1, sin(a) * r]
  })
  batch.simplify(
    yew,
    patch(8, 9, (s, v) => {
      const a = s * tau,
        r = 0.92 * Math.pow(sin(pi * v), 0.38) * (1.35 - 0.7 * v)
      return [cos(a) * r, v * 2 - 1, sin(a) * r]
    }),
    15,
  )
  const hedge = tone('#708178', 0.89, 0, { map: m.hedge, side: T.DoubleSide })
  const leafBed = new T.IcosahedronGeometry(1, 1)
  for (let j = 0; j < 930; j++) {
    const side = j % 2 ? 1 : -1,
      dx = rng() ** 1.85 * 23
    const k = 0.36 + rng() * 0.8
    const h = 0.68 + 1.1 * rng() + dx * 0.08
    place(
      leafBed,
      hedge,
      side * (4.61 + dx),
      0.19,
      -52 + rng() * 66,
      1.24,
      h,
      1.51,
      0,
      j * 0.26,
      0.37,
      new T.Color(k, k, k),
    )
  }
  // A low balustrade draws a border through the trees.
  const baluster = turn(
    [
      [0.09, 0],
      [0.092, 0.08],
      [0.058, 0.11],
      [0.087, 0.25],
      [0.046, 0.45],
      [0.06, 0.54],
      [0.094, 0.59],
      [0.094, 0.65],
    ],
    8,
  )
  for (const side of [-1, 1]) {
    place(cube, m.stone, side * 3.83, 0.72, -17, 0.3, 0.134, 46)
    place(cube, m.stone, side * 3.83, 0.08, -17, 0.32, 0.146, 46)
    for (let j = 0; j < 134; j++) place(baluster, m.stone, side * 3.83, 0.074, 5 - j * 0.34)
  }

  const crowns = randomSequence(1313)
  // Break up the skyline with overlapping branch tips, especially against the moon.
  const tufts = patch(9, 8, (s, v) => {
    const a = s * tau,
      r =
        Math.pow(sin(pi * v), 0.52) *
        (0.87 + 0.16 * sin(5 * a + v * 12) + 0.091 * cos(41 * v + 3 * a))
    return [r * sin(a) + 0.15 * v, 2 * v - 1, r * cos(a)]
  })
  batch.simplify(tufts, new T.SphereGeometry(0.95, 5, 4), 12)
  for (let i = 0; i < 440; i++) {
    const x = (i % 2 ? 1 : -1) * (4.5 + rng() ** 2 * 25)
    const z = 15 - rng() * 76,
      h = 1.6 + rng() ** 1.4 * 6
    const b = 0.35 + rng()
    const count = Math.abs(x) < 10 ? 17 : 6
    for (let j = 0; j < count; j++) {
      const elev = 0.35 + 0.61 * crowns()
      const a = tau * crowns(),
        r = b * (1.5 - elev) * (0.52 + 0.29 * crowns())
      const w = b * (0.27 + 0.43 * crowns()) * (1.41 - 0.64 * elev)
      const light = 0.42 + 0.33 * crowns()
      place(
        tufts,
        hedge,
        x + r * sin(a),
        h * elev,
        z + r * cos(a),
        w,
        w * (1.07 + crowns() * 0.58),
        w,
        0.14,
        a,
        -0.12,
        new T.Color(0.65 * light, light, 0.86 * light),
      )
    }
    place(
      yew,
      hedge,
      x,
      h * 0.38,
      z,
      b,
      h * 0.67,
      b,
      0,
      rng() * pi,
      0,
      new T.Color(0.3, 0.4 + rng() * 0.48, 0.47),
    )
  }
  // A rose-lined recess for the vellum portrait, and tight climbing sprays
  // up the pavilion columns. All branches start inside the masonry.
  for (let j = 0; j < 19; j += 2) {
    const a = (j * pi) / 18,
      x = 2.29 + cos(a),
      y = 1.46 + 1.04 * sin(a)
    flowers.cluster(x, y, -11.4, 0.135 + 0.065 * rng(), true, true)
  }
  flowers.column(-0.58, -23.9, 1.5, 0.561)
  // Trail down the sides and rear of the basin, clear of the lens on
  // the right. Each tip bends out over the rim.
  for (let j = 0; j < 15; j++) {
    const a = Math.PI * 0.27 + (Math.PI * 1.33 * j) / 14
    const ends = []
    for (let k = 0; k < 6; k++) {
      const dir = a + 0.047 * sin(1.7 * k + j),
        r = 1.435 + 0.051 * k
      const x = -0.58 + r * sin(dir),
        y = 0.682 + 0.094 * sin(0.94 * k) - 0.065 * k,
        z = -23.9 + r * cos(dir)
      ends.push([x, y, z])
      if (k === 1 || k === 4) flowers.cluster(x, y, z, 0.069 + 0.041 * rng())
    }
    mesh(scene, tube(ends, 0.013, 5, 11), m.limb)
  }
  const Z = -38
  // A glazed open crown with iron ribs and gilded beadwork. Clear oculus
  // above the paper for the final crane.
  for (let i = 0; i < 3; i++)
    place(disc, m.marble, 0, 0.046 + 0.09 * i, Z, 3.72 - 0.22 * i, 0.09, 3.72 - 0.22 * i)
  const roof = turn(
    [
      [3.32, 3.74],
      [3.28, 3.88],
      [3.14, 3.91],
      [3.07, 4.08],
      [2.81, 4.6],
      [2.35, 5.08],
      [1.74, 5.42],
      [1.05, 5.69],
      [0.86, 5.7],
    ],
    48,
  )
  mesh(scene, roof, tone('#3f5064', 0.34, 0.42, { side: T.DoubleSide }), 0, 0, Z)
  const beads = basic(new T.Color(3, 1.42, 0.45))
  for (const [rad, y, r, material] of [
    [3.2, 3.7, 0.12, m.marble],
    [3.2, 3.53, 0.055, m.brass],
    [3.3, 3.86, 0.056, m.brass],
    [0.9, 5.73, 0.07, m.brass],
    [2.72, 3.36, 0.033, beads],
  ]) {
    const o = mesh(scene, new T.TorusGeometry(rad, r, 8, 80), material, 0, y, Z)
    o.rotation.x = pi / 2
  }
  const rib = tube(
    [
      [3.26, 3.9, 0],
      [2.85, 4.64, 0],
      [2.38, 5.11, 0],
      [1.78, 5.48, 0],
      [0.87, 5.76, 0],
    ],
    0.046,
    7,
  )
  for (let j = 0; j < 12; j++) {
    const a = ((j + 0.5) * tau) / 12
    const x = 3.08 * sin(a),
      z = Z + 3.08 * cos(a)
    for (let i = 0; i < 19; i++) {
      const r = 1.11 + i * 0.103
      place(
        orb,
        beads,
        r * sin(a),
        4.93 - 1.62 * sin((r - 1) * 0.775),
        Z + r * cos(a),
        0.016 + rng() * 0.013,
      )
    }
    mesh(
      scene,
      tube(
        Array.from({ length: 24 }, (_, i) => [
          x + 0.25 * cos(i * 0.5),
          0.5 + i * 0.131,
          z + 0.25 * sin(i * 0.5),
        ]),
        0.032,
        6,
        44,
      ),
      m.limb,
    )
    place(rib, m.brass, 0, 0, Z, 1, 1, 1, 0, a - pi / 2)
    place(shaft, m.marble, x, 0.25, z, 1.1, 1.44, 1.1)
    flowers.column(x, z, 0.319, 3.634)
    m.shadow(scene, x, 0.275, z, 1.22)
    for (let k = 0; k < 12; k++) {
      const r = a + (tau * k) / 144
      place(orb, beads, 2.92 * sin(r), 3.46 - 0.39 * sin((k * pi) / 12), Z + 2.92 * cos(r), 0.021)
      if (k % 3 === 0)
        flowers.cluster(3.12 * sin(r), 3.56 + rng() * 0.34, Z + 3.12 * cos(r), 0.12 + rng() * 0.1)
      if (k % 2 === 0) {
        const radius = k === 0 || k === 10 ? 0.46 : 0.395
        flowers.cluster(
          x + radius * cos(k),
          0.55 + k * 0.276,
          z + radius * sin(k),
          0.174,
          false,
          false,
          pi / 2 - k,
        )
      }
    }
  }
  const flow = fountain(scene, m, batch)
  return (t, p, reflect) => {
    flow(t, p, reflect)
    clock.value = t
    glowLevels.forEach((pool, i) => {
      const left = lightTimes[i * 2],
        right = lightTimes[i * 2 + 1]
      pool.y = 0.25 + 0.75 * step(left - 0.044, left + 0.044, p)
      pool.z = 0.25 + 0.75 * step(right - 0.044, right + 0.044, p)
    })
  }
}
function fountain(scene, m, { place }) {
  const x = -0.58,
    z = -23.9
  m.shadow(scene, x, 0.008, z, 4.5)

  // Aged limestone. Lay out the texture by distance along the mouldings,
  // so a narrow bead has the same grain size as the broad coping.
  const stone = m.stone.clone()
  stone.vertexColors = true
  stone.color.set('#ead5bc')
  stone.roughness = 0.56
  stone.envMapIntensity = 1.36
  stone.bumpScale = 0.0026
  function carve(profile, lobes, repeats) {
    const geometry = turn(profile, 192)
    const { position, uv } = geometry.attributes
    const colors = []
    let distance = 0
    for (let i = 0; i < position.count; i++) {
      const j = i % profile.length
      const [r, y, relief = 0, light = 1] = profile[j]
      const u = uv.getX(i),
        a = tau * u
      distance = j ? distance + Math.hypot(r - profile[j - 1][0], y - profile[j - 1][1]) : 0
      const flute = Math.pow(0.5 + 0.5 * cos(lobes * a), 0.68)
      const radius = r + relief * flute
      position.setXYZ(i, radius * sin(a), y, radius * cos(a))
      uv.setXY(i, u * repeats, distance * 1.8)
      const shade = light * (1 - Math.min(0.34, relief * 11) * (1 - flute))
      colors.push(shade, shade, shade)
    }
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geometry.computeVertexNormals()
    const o = mesh(scene, geometry, stone, x, 0, z)
    o.castShadow = true
  }
  carve(
    [
      [1.51, 0],
      [1.51, 0.063],
      [1.495, 0.085],
      [1.455, 0.096],
      [1.455, 0.122],
      [1.423, 0.14],
      [1.38, 0.148, 0, 0.66],
      [1.35, 0.18, 0.012],
      [1.344, 0.34, 0.033],
      [1.374, 0.382, 0.01],
      [1.4, 0.397, 0, 0.68],
      [1.42, 0.41],
      [1.424, 0.434],
      [1.405, 0.446, 0, 0.66],
      [1.46, 0.463],
      [1.493, 0.484],
      [1.495, 0.521],
      [1.48, 0.55],
      [1.455, 0.561],
      [1.329, 0.561],
      [1.307, 0.545],
      [1.296, 0.514],
      [1.296, 0.47, 0, 0.53],
      [1.285, 0.21, 0, 0.42],
      [0, 0.18],
    ],
    48,
    14,
  )
  // Turned foot, reeded baluster and scalloped underside of the first bowl.
  carve(
    [
      [0.43, 0.2],
      [0.43, 0.477, 0, 0.5],
      [0.415, 0.516],
      [0.37, 0.533],
      [0.345, 0.55],
      [0.345, 0.57],
      [0.31, 0.589],
      [0.253, 0.603, 0, 0.69],
      [0.25, 0.622],
      [0.275, 0.644],
      [0.271, 0.664],
      [0.245, 0.685, 0.009],
      [0.19, 0.735, 0.03],
      [0.158, 0.818, 0.026],
      [0.151, 0.855, 0.012],
      [0.157, 0.866],
      [0.19, 0.88],
      [0.19, 0.902],
      [0.157, 0.911, 0, 0.65],
      [0.19, 0.934],
      [0.267, 0.94],
      [0.291, 0.958],
      [0.286, 0.976, 0, 0.63],
      [0.318, 0.994, 0.012],
      [0.415, 1.003, 0.034],
      [0.537, 1.035, 0.041],
      [0.644, 1.084, 0.031],
      [0.72, 1.147, 0.009],
      [0.736, 1.167],
      [0.733, 1.181, 0, 0.58],
      [0.769, 1.19],
      [0.789, 1.207],
      [0.789, 1.228],
      [0.778, 1.241],
      [0.735, 1.241],
      [0.712, 1.218, 0, 0.65],
      [0.68, 1.144],
      [0.44, 1.1],
      [0, 1.076],
    ],
    24,
    5,
  )
  carve(
    [
      [0.214, 1.087],
      [0.212, 1.243, 0, 0.52],
      [0.199, 1.268],
      [0.157, 1.28],
      [0.139, 1.294, 0, 0.64],
      [0.147, 1.311],
      [0.127, 1.328, 0.008],
      [0.093, 1.404, 0.019],
      [0.092, 1.467, 0.016],
      [0.132, 1.498],
      [0.133, 1.519],
      [0.115, 1.53, 0, 0.68],
      [0.171, 1.549, 0.012],
      [0.246, 1.57, 0.025],
      [0.324, 1.612, 0.027],
      [0.377, 1.662, 0.01],
      [0.39, 1.688],
      [0.39, 1.699, 0, 0.65],
      [0.417, 1.71],
      [0.428, 1.728],
      [0.426, 1.751],
      [0.411, 1.762],
      [0.377, 1.762],
      [0.351, 1.731],
      [0.32, 1.69],
      [0, 1.625],
    ],
    16,
    3,
  )
  // A weathered bronze bubbler at the centre of the upper pool.
  mesh(
    scene,
    turn(
      [
        [0.103, 1.65],
        [0.088, 1.773],
        [0.074, 1.793],
        [0.045, 1.804],
        [0.042, 1.84],
        [0.054, 1.846],
        [0.054, 1.862],
        [0.033, 1.867],
        [0.028, 1.825],
      ],
      48,
    ),
    m.bronze,
    x,
    0,
    z,
  )
  // Warm submerged lights graze the fluting above each waterline.
  for (const [height, power, reach] of [
    [0.54, 0.43, 1.17],
    [1.29, 0.18, 0.83],
  ]) {
    const lamp = add(
      scene,
      new T.PointLight('#ffcb8f', power, reach, 1.6),
      x + reach * 0.36,
      height,
      z + reach * 0.33,
    )
    lamp.castShadow = false
  }
  return runningWater(scene, m, place, x, z)
}

export function lanterns(scene, m, { place }, flowers) {
  const rng = randomSequence(4107)
  const gold = m.brass
  gold.side = T.DoubleSide
  const post = new T.CylinderGeometry(0.009, 0.012, 0.48, 6)
  const cap = turn(
    [
      [0, 0.216],
      [0.218, 0.216],
      [0.225, 0.241],
      [0.198, 0.254],
      [0.105, 0.36],
      [0.09, 0.376],
      [0.09, 0.405],
      [0.06, 0.424],
      [0.025, 0.43],
      [0, 0.43],
    ],
    6,
  )
  const base = turn(
    [
      [0, -0.345],
      [0.052, -0.32],
      [0.086, -0.29],
      [0.168, -0.252],
      [0.177, -0.21],
      [0, -0.21],
    ],
    6,
  )
  const glass = new T.CylinderGeometry(0.2, 0.157, 0.436, 6, 1, true)
  const panes = tone('#ffcf94', 0.14, 0.26, {
    transparent: true,
    opacity: 0.17,
    depthWrite: false,
    side: T.DoubleSide,
  })
  panes.flatShading = true
  panes.roughness = 0.086
  panes.envMapIntensity = 2.45
  panes.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      float grazing=1.-abs(dot(normal,normalize(vViewPosition)));
      diffuseColor.a=.062+.32*grazing*grazing;
      outgoingLight+=vec3(.89,.65,.38)*grazing*grazing;
      #include <opaque_fragment>`,
    )
  }
  const hook = tube(
    [
      [0, -0.46, -0.727],
      [0.04, -0.15, -0.31],
      [0.135, 0.125, 0.19],
      [0.42, 0.24, 0.32],
      [0.68, 0.17, 0.32],
      [0.75, 0.025, 0.32],
      [0.665, -0.061, 0.32],
      [0.58, 0, 0.32],
      [0.617, 0.064, 0.32],
    ],
    0.021,
    7,
    24,
  )
  const reflected = hook.clone().scale(-1, 1, 1)
  const ring = new T.TorusGeometry(0.074, 0.012, 7, 24)
  const trim = new T.TorusGeometry(0.213, 0.012, 6, 6).rotateX(pi / 2)
  const finial = new T.SphereGeometry(0.036, 10, 8)
  const clock = { value: 0 },
    progress = { value: 0 }
  const wax = tone('#e6cba7', 0.64, 0, { bumpMap: m.mineral, bumpScale: 0.00035 })
  wax.onBeforeCompile = (shader) => {
    shader.uniforms.progress = progress
    shader.uniforms.clock = clock
    shader.vertexShader =
      'uniform float progress,clock; varying float waxHeight, candleHeat;\n' +
      shader.vertexShader.replace(
        '#include <color_vertex>',
        `
      // Instance red holds the ignition time. Pillars have a negative time.
      vColor=vec3(1.);
      float phase=instanceMatrix[3].z*29.+instanceMatrix[3].x*13.;
      candleHeat=smoothstep(instanceColor.r-.044,instanceColor.r+.044,progress)
        *(.93+.051*sin(6.6*clock+phase)+.025*cos(15.*clock+phase*1.61));
      waxHeight=position.y;
    `,
      )
    shader.fragmentShader =
      'varying float waxHeight,candleHeat;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float d=max(0.,1.-waxHeight);
      outgoingLight*=.58+.42*smoothstep(0.,.35,waxHeight);
      outgoingLight+=vec3(1.,.39,.092)*candleHeat*(.076+.92*exp(-7.1*d));
      outgoingLight+=vec3(.88,.54,.25)*exp(-31.*d)*candleHeat;
      #include <opaque_fragment>
    `,
      )
  }
  // Rim height, scalloped lip and a small run of set wax along the side.
  const pillar = patch(36, 20, (u, v) => {
    const a = u * tau
    const rim = 1 + 0.022 * sin(3 * a) + 0.018 * cos(5 * a + 0.4) + 0.014 * sin(8 * a)
    const y = v <= 0.75 ? (v / 0.75) * rim : rim - (rim - 0.907) * step(0.8, 0.95, v)
    const run =
      Math.exp(-((a - 2.28) ** 2) * 138) * step(0.26, 0.33, y) +
      Math.exp(-((a - 4.1) ** 2) * 110) * step(0.6, 0.65, y)
    const rad = (1 + 0.013 * cos(6 * a) + run * 0.061) * (1 - step(0.75, 1, v))
    return [rad * sin(a), y, rad * cos(a)]
  })
  wax.side = T.DoubleSide
  const wickThread = new T.CylinderGeometry(0.0024, 0.003, 0.043, 6)
  const charcoal = tone('#24120c')
  const flame = turn(
    [
      [0, -1],
      [0.55, -0.89],
      [0.91, -0.62],
      [0.98, -0.33],
      [0.78, 0.04],
      [0.33, 0.63],
      [0.06, 0.96],
      [0, 1.04],
    ],
    10,
  )
  const core = basic('#fff3ce')
  core.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying float fireHeight;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      vec3 transformed=position;
      fireHeight=position.y;
      transformed.x+=smoothstep(.1,1.,position.y)*.34;
    `,
      )
    shader.fragmentShader =
      'varying float fireHeight;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      outgoingLight=mix(vec3(.58,.34,.57),vec3(6.1,3.21,1.27),smoothstep(-.95,-.47,fireHeight));
      outgoingLight=mix(outgoingLight,vec3(3.7,1.18,.15),smoothstep(-.23,.99,fireHeight));
      #include <opaque_fragment>
    `,
      )
  }
  const lights = [],
    candles = []
  function halo(x, y, z, size, color) {
    const o = add(
      scene,
      new T.Sprite(
        new T.SpriteMaterial({
          map: m.glow,
          color,
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
        }),
      ),
      x,
      y,
      z,
    )
    o.scale.setScalar(size)
    return o
  }
  function candle(x, y, z, r, h, index) {
    if (index < 0) flowers.column(x, z, r + 0.035, y + h + 0.125)
    place(
      pillar,
      wax,
      x,
      y,
      z,
      r,
      h,
      r,
      0,
      x * 54 + z * 83,
      0,
      new T.Color(index < 0 ? -1 : lightTimes[index], 1, 1),
    )
    place(wickThread, charcoal, x, y + h * 0.959, z)
    const wick = new T.Object3D()
    wick.position.set(x, y + h + 0.041, z)
    const fire = halo(x, y + h + 0.031, z, index < 0 ? 0.85 : 1.65, '#ff9c3a')
    const pool = halo(x, y + h * 0.6, z, index < 0 ? 0.46 : 1.14, '#ff641f')
    const node = { x, y: y + h, z, wick, fire, pool, index, phase: rng() * tau }
    candles.push(node)
    if (index >= 0) lights.push(node)
  }
  for (const [i, bay] of arches.entries())
    for (const side of [-1, 1]) {
      const x = side * 1.648,
        y = 2.084 + 0.15 * cos(i * 2) + (i === 0 ? 0.11 : 0),
        z = bay + 0.729
      place(side === 1 ? reflected : hook, gold, side * 2.32, y + 0.527, z - 0.32)
      place(ring, gold, x, y + 0.473, z)
      place(cap, gold, x, y, z)
      place(finial, gold, x, y - 0.335, z)
      place(trim, gold, x, y + 0.229, z, 1, 1, 1, 0, pi / 6)
      place(trim, gold, x, y - 0.216, z, 0.808, 0.808, 0.808, 0, pi / 6)
      place(base, gold, x, y, z)
      place(glass, panes, x, y, z)
      for (let j = 0; j < 6; j++) {
        const a = (tau * j) / 6
        place(post, gold, x + 0.18 * sin(a), y, z + 0.18 * cos(a), 1, 1, 1, 0.092, a)
      }
      candle(x, y - 0.209, z, 0.074, 0.254, lights.length)
      for (let j = 0; j < 5; j++) {
        const cx = side * (1.62 + rng() * 0.37),
          cz = bay + 0.87 + 0.26 * (j - 2)
        candle(cx, -0.004, cz, 0.052 + 0.042 * rng(), 0.115 + rng() * 0.41, -1)
        m.shadow(scene, cx, 0.005, cz, 0.48)
      }
    }
  for (let i = 0; i < 30; i++) {
    const a = (tau * i) / 30
    candle(sin(a) * 2.57, 0.271, -38 + cos(a) * 2.57, 0.09, 0.13 + rng() * 0.39, -1)
    m.shadow(scene, sin(a) * 2.57, 0.272, -38 + cos(a) * 2.57, 0.48)
  }
  const flames = new T.InstancedMesh(flame, core, candles.length)
  flames.frustumCulled = false
  flames.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(flames)
  const nearby = Array.from({ length: 4 }, () =>
    add(scene, new T.PointLight('#ffae64', 0, 4, 1.65)),
  )
  // The nearest two pairs drive real surface highlights. All eighteen
  // retain their own flames, glass, soft pools of light and distant halos.
  return (p, t, eye) => {
    clock.value = t
    progress.value = p
    const high = step(6.34, 6.93, p)
    let slot = 0
    for (const c of candles) {
      const { wick, fire, pool, index, phase } = c
      const lit = index < 0 ? 1 : step(lightTimes[index] - 0.044, lightTimes[index] + 0.044, p)
      const f = 0.93 + 0.057 * sin(t * 7 + phase) + 0.038 * sin(t * 13.6 + phase * 4)
      c.level = lit * f
      const gust = 0.11 * sin(t * 1.27 + c.z * 0.64) + 0.055 * sin(t * 3.6 + c.x)
      wick.scale.set(0.0145 / f, 0.045 * f, 0.014).multiplyScalar(lit)
      wick.rotation.z = gust + 0.071 * sin(t * 7.56 + phase)
      wick.position.x = c.x - 0.029 * wick.rotation.z
      wick.position.y = c.y + 0.035 * f
      fire.position.x = wick.position.x
      wick.updateMatrix()
      flames.setMatrixAt(slot++, wick.matrix)
      fire.material.opacity = c.level * (index < 0 ? 0.67 : 0.96)
      pool.material.opacity = c.level * 0.59
      if (index >= 0) {
        fire.scale.setScalar(1.42 + high * 2.72)
        fire.position.y = c.y + 0.04
        fire.material.depthTest = high < 0.88
      }
    }
    flames.instanceMatrix.needsUpdate = true
    const closest = lights.slice().sort((a, b) => Math.abs(eye.z - a.z) - Math.abs(eye.z - b.z))
    nearby.forEach((l, i) => {
      const c = closest[i]
      l.position.set(c.x, c.y + 0.03, c.z)
      // Fade the outer pair before a nearer arch takes these light slots.
      const gap = Math.abs(eye.z - closest[4].z) - Math.abs(eye.z - c.z)
      l.intensity = c.level * 1.57 * step(0, 1.6, gap)
    })
  }
}
