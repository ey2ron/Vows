import * as T from 'three'
import { designs } from '../invitations/designs'
import { PI, mesh, place, finish, grid, batch, fuse } from './forms'
import { randomSequence } from './studio'
import { crest } from './pond'
import { daylight } from './materials'
import { foliage } from './foliage'
import { cascade } from './cascade'
import { waterfalls, brink } from './waterfalls'

export const steps = []
designs.forEach(({ x, z }, i) => {
  steps.push([x, z, 0.94])
  const next = designs[i + 1]
  if (!next) return
  for (let j = 1; j <= 2; j++) {
    const f = j / 3
    steps.push([
      x + (next.x - x) * f + [-0.69, 0.68, -0.74, 0.48][i],
      z - 5.8 * f,
      0.674 + 0.056 * Math.sin(i * 3 + j),
    ])
  }
})
steps.push([-0.46, -23.56, 0.65], [3.36, -23.56, 0.65])

// The protruding lip goes below the water surface, with an eased edge on top.
function course() {
  const geom = new T.LatheGeometry(
    [
      [0, -0.14],
      [0.992, -0.14],
      [1, -0.02],
      [1, 0.119],
      [0.998, 0.135],
      [0.99, 0.149],
      [0.979, 0.155],
      [0.951, 0.156],
      [0, 0.156],
    ].map(([r, h]) => new T.Vector2(r, h)),
    112,
  )
  const pos = geom.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i)
    const k =
      1 +
      0.0028 * Math.sin(x * 36 + z * 11) * Math.cos(z * 43) +
      0.0016 * Math.cos(z * 55 + y * 81 + x * 78)
    pos.setXYZ(i, x * k, y, z * k)
  }
  return geom
}

function boulder(variant) {
  const g = new T.IcosahedronGeometry(1, 4)
  const p = g.attributes.position
  const soften = (x) => Math.sign(x) * Math.abs(x) ** (0.69 + variant * 0.05)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const ridges =
      0.095 * Math.sin(x * 7 + y * 6 + variant) * Math.sin(z * 5 + variant * 3) +
      0.071 * Math.cos(y * 6 - z * 4 + variant) +
      0.03 * Math.sin(x * 17 + z * 11)
    const k = 1 + ridges
    p.setXYZ(
      i,
      soften(x) * k + 0.18 * y,
      soften(y) * (1 + ridges * 0.72) - 0.1 * x + 0.06 * z,
      soften(z) * k + 0.09 * x,
    )
  }
  g.computeVertexNormals()
  return g
}

export function garden(root, arch, canopy, shade, atlas, botany, mineral, occlusion) {
  const rand = randomSequence(46301)
  const bg = mesh(
    root,
    new T.CylinderGeometry(52, 52, 45, 72, 1, true),
    new T.MeshBasicMaterial({ map: canopy, side: T.BackSide, fog: false }),
    0,
    15,
    -12,
  )
  bg.rotation.y = -0.16
  bg.castShadow = false
  canopy.wrapS = T.MirroredRepeatWrapping
  canopy.repeat.x = 3

  const clock = { value: 0 },
    front = { value: 0 }
  const stone = daylight(
    finish(0xffffff, { roughness: 0.67, envMapIntensity: 0.3 }),
    clock,
    'marble',
    { mineral },
    front,
  )
  const disc = course()
  steps.forEach(([x, z, r], j) => {
    const step = mesh(root, disc, stone, x, 0, z)
    step.scale.set(r, j % 3 === 0 ? 1 : 0.91 + 0.1 * rand(), r)
    step.rotation.y = rand() * 6.28
    occlusion.disk(x, z, r, 0.96)
  })
  arch.traverse((o) => {
    if (o.isMesh) o.material = stone
  })
  fuse(arch)
  place(root, arch, 1.45, 0, -23.56)
  const rocks = [[], [], []]
  function rock(x, y, z, r, h, d = r * 0.85, angle = rand() * 6.28) {
    const i = Math.floor(rand() * 3)
    rocks[i].push([
      x,
      y,
      z,
      rand() * 0.16 - 0.08,
      angle,
      rand() * 0.22 - 0.11,
      r,
      h,
      d,
      new T.Color().setScalar(0.72 + rand() * 0.6),
    ])
    if (y < h) occlusion.disk(x, z, 0.89 * (r + d) * 0.5, 0.87)
  }
  const banks = []
  for (const side of [-1, 1]) {
    for (let i = 0; i < 56; i++) {
      const z = 7 - i * 0.91
      const x = side * (5.75 + 0.72 * Math.sin(0.71 * z + side) + rand() * 0.58) + (z < -15 ? 1 : 0)
      const h = 0.61 + rand() * 0.94
      const setback = waterfalls.some(
        (f) => Math.abs(f.x - x) < 2.4 && Math.abs(z - f.landing) < 1.86,
      )
        ? 0.84 * side
        : 0
      rock(x + setback, 0, z, 1.56, h, 1.49)
      banks.push([x + setback, h, z, side])
      for (let k = 0; k < 3; k++) {
        const r = 0.21 + rand() * 0.49
        let px = x + setback - side * (1.15 + rand() * 0.64)
        const pz = z + rand() - 0.36
        for (const f of waterfalls) {
          if (Math.abs(pz - f.landing) > r + 0.28 || side * f.x < 0) continue
          const edge = f.x + side * (f.width * 0.56 + 1.24 * r + 0.09)
          px = side * Math.max(side * px, side * edge)
        }
        rock(px, -0.04, pz, r, r * (0.56 + 0.45 * rand()))
      }
    }
  }
  const falls = []
  for (const fall of waterfalls) {
    const { x, z, height: h, width: w } = fall
    const paired = waterfalls.some((f) => f.x < x && x - f.x < 1.6 && Math.abs(f.landing - z) < 0.8)
    rock(x, 0.03, z - 1.04, w * (paired ? 0.64 : 1.14), h * 0.87, 1.05, 0)
    rock(x, h - 0.15, z - 0.88, w * (paired ? 0.59 : 0.86), 0.236, 0.58, 0)
    for (const side of [-1, 1]) {
      const below = paired && side === -1
      rock(
        x + side * (w * 0.55 + 0.51),
        0.1,
        z - (below ? -0.31 : 0.26),
        0.61,
        h * (below ? 0.34 : 0.84) + 0.15 * rand(),
        below ? 0.39 : 0.63,
      )
      rock(x + side * (w * 0.5 + 0.31), 0.03, z + 0.18, 0.265, 0.39, 0.32)
      banks.push([
        x + side * (w * 0.54 + 0.63),
        h * (below ? 0.36 : 0.77),
        z - (below ? -0.29 : 0.36),
        side,
      ])
      for (let j = 0; j < 7; j++) {
        let r = 0.079 + rand() * 0.23
        rock(
          x + side * (w * 0.54 + r + 0.064 + 0.31 * rand()),
          -0.05,
          z + 0.24 + rand() * 0.66,
          r,
          r * 0.78,
        )
      }
    }
    falls.push(cascade(root, fall, clock, rand, canopy))
  }
  // Break the far shore into overlapping islets instead of ending the pond
  // against a perfectly straight horizon.
  for (let i = 0; i < 33; i++) {
    const x = i * 0.62 - 9
    const z = -37 - 2.6 * Math.cos(x * 0.7) - rand() * 0.93
    const h = 0.28 + rand() * 0.58 + Math.abs(x) * 0.051
    rock(x, -0.04, z, 1.06, h, 0.88)
    banks.push([x, h, z, -Math.sign(x + 0.05)])
  }
  const slate = daylight(
    finish(0xffffff, { roughness: 0.82, envMapIntensity: 0.18 }),
    clock,
    'granite',
    { botany, mineral },
  )
  rocks.forEach((list, i) => batch(root, boulder(i), slate, list))
  for (const { x, z, width, height, phase } of waterfalls) {
    // Give the water a continuous bed up to the brink. The flanks rise
    // either side of the feeder stream and the face recedes under the fall.
    const sill = grid(56, 26, (u, v) => {
      const a = (u - 0.5) * 1.48
      const t = Math.min(v * 2, 1)
      const face = Math.max(0, 2 * v - 1)
      const lip = brink(a, phase)
      const ridge = 0.022 * Math.cos(32 * a + 7 * v) + 0.011 * Math.sin(67 * a + 22 * v)
      const bank = T.MathUtils.smoothstep(Math.abs(a), 0.39, 0.58)
      const smoothEdge = T.MathUtils.smoothstep(Math.abs(a), 0.59, 0.73)
      return [
        width * a,
        height -
          0.038 +
          ridge +
          bank * (0.059 + 0.041 * Math.sin(16 * a + phase)) -
          0.086 * smoothEdge -
          0.49 * face,
        lip - 0.024 - 0.87 * (1 - t) - 0.19 * face + face * ridge * 3,
      ]
    })
    // Grid rows advance toward the viewer, so the front normal points up.
    mesh(root, sill, slate, x, 0, z)
  }
  foliage(root, banks, atlas, botany, mineral, clock)
  const air = atmosphere(root, shade, rand)
  return (p, t) => {
    clock.value = t
    front.value = crest(p)
    for (const f of falls) f(t)
    air(t)
  }
}
function atmosphere(root, shade, rand) {
  const fog = [],
    rays = []
  for (let j = 0; j < 21; j++) {
    const o = mesh(
      root,
      new T.PlaneGeometry(6 + rand() * 5, 0.6 + rand() * 0.93),
      new T.MeshBasicMaterial({
        color: 0xfff9d8,
        map: shade,
        transparent: true,
        opacity: 0.055,
        depthWrite: false,
      }),
      rand() * 11 - 5,
      0.34 + rand() * 0.45,
      -rand() * 38,
    )
    fog.push([o, o.position.x])
  }
  for (let j = 0; j < 16; j++) {
    const o = mesh(
      root,
      new T.PlaneGeometry(0.34 + rand() * 1.32, 13),
      new T.MeshBasicMaterial({
        map: shade,
        color: 0xffdc90,
        transparent: true,
        opacity: 0.072,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
      rand() * 7 - 1.5,
      3,
      -rand() * 33,
    )
    o.rotation.z = -0.48
    rays.push(o)
  }
  const points = new T.BufferGeometry()
  const motes = Array.from({ length: 1150 }, () => [rand() * 12 - 6, rand() * 5, -rand() * 39 + 4])
  points.setAttribute('position', new T.Float32BufferAttribute(motes.flat(), 3))
  const pollen = new T.Points(
    points,
    new T.PointsMaterial({
      size: 0.015,
      map: shade,
      color: 0xffe4a4,
      transparent: true,
      opacity: 0.76,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  root.add(pollen)
  const drift = grid(5, 6, (u, v) => [
    (u - 0.5) * Math.sin(v * PI) ** 0.55,
    0.42 * (u - 0.5) ** 2 + 0.19 * Math.cos(v * 4),
    v - 0.5,
  ])
  const white = finish(0xfffdf5, { side: T.DoubleSide })
  const petals = Array.from({ length: 20 }, () => mesh(root, drift, white))
  return (t) => {
    pollen.position.set(0.24 * Math.sin(0.35 * t), 0.12 * Math.sin(0.55 * t), 0)
    fog.forEach(([o, x], i) => (o.position.x = x + 0.7 * Math.sin(0.21 * t + i)))
    rays.forEach((o, i) => (o.material.opacity = 0.068 + 0.02 * Math.sin(i + t * 0.55)))
    petals.forEach((o, i) => {
      const a = (t * 0.23 + i * 1.541) % 5
      o.position.set(
        (i % 2 ? 1 : -1) * (2.2 + Math.cos(i)) + 0.32 * Math.sin(a * 5 + i),
        4.1 - a,
        3 - ((i * 3.6) % 35),
      )
      o.rotation.set(a * 5, i + a * 3, a * 2.4)
      o.scale.set(0.034, 0.031, 0.052)
    })
  }
}
