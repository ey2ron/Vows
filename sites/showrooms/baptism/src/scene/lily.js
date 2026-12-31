import * as T from 'three'
import { PI, finish, grid, smooth, batch } from './forms'
import { waveOrigin, crest } from './pond'
import { steps } from './garden'
import { randomSequence } from './studio'
import { quadrant, daylight } from './materials'
import { inPlungePool } from './waterfalls'
import { macro } from './macro'

function blade(kind) {
  const geo = grid(10, 15, (u, s) => {
    const a = 2 * u - 1,
      arc = Math.sin(s * PI)
    const w = (0.258 + 0.026 * kind) * arc ** (0.53 + 0.051 * kind) * (1.09 - 0.24 * s) + 0.002
    const tip = s * s * (0.16 + 0.068 * kind) - 0.062 * Math.sin(PI * s)
    const curl = 0.433 * a * a * w + 0.027 * a * s + 0.036 * s ** 3 * Math.sin(kind * 3.57)
    const hue = new T.Color(0.94 + 0.19 * s, 0.91 + 0.22 * s, 0.93 + 0.24 * s).multiplyScalar(
      0.32 + 0.77 * smooth(0.03, 0.75, s),
    )
    return [
      s,
      tip + curl + 0.006 * Math.cos(4 * PI * u) * arc,
      a * w + 0.072 * s * s * (kind - 1),
      hue,
    ]
  })
  return quadrant(geo, 1, 1, true)
}
function pad(variant) {
  const g = grid(54, 7, (u, v) => {
    const a = (u - 0.5) * (2 * PI - 0.32 + 0.11 * variant)
    const edge =
      (1 - 0.15 * smooth(0.413, 0.5, Math.abs(u - 0.5))) *
      (0.97 +
        0.024 * Math.sin(6 * a + variant) +
        0.013 * Math.sin(11 * a + variant * 2) +
        0.012 * Math.cos(17 * a))
    const r = edge * v
    const x = r * Math.cos(a),
      z = r * Math.sin(a)
    const y =
      0.024 +
      0.025 * r * r +
      0.024 * r * Math.sin(a * 3 + variant) +
      0.026 * r ** 6 * Math.sin(a * 7 + variant) +
      0.021 * v ** 7 +
      0.02 * x
    const tint = new T.Color(0.64, 0.94, 0.93).lerp(new T.Color(1, 0.87, 0.66), v ** 12 * 0.78)
    return [x, y, z, tint]
  })
  const { position, uv } = g.attributes
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, 0.251 + 0.236 * position.getX(i), 0.753 + 0.236 * position.getZ(i))
  return g
}

export function flowers(root, canopy, botany, contacts) {
  const rand = randomSequence(778)
  const clock = { value: 0 }
  const silk = finish(0xffffff, {
    map: botany,
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.63,
    envMapIntensity: 0.18,
    emissive: 0x6a6250,
    emissiveMap: botany,
  })
  const pollen = finish(0xffb01e, { emissive: 0x692e03 })
  const buds = [[], [], []],
    gold = [],
    pod = [],
    stems = [],
    leaves = [],
    opening = [],
    cups = [],
    pads = [[], [], []]
  function flower(x, z, r, hero = false, bloom = false, bud = false) {
    const y = hero ? 0.225 : 0.03 + r * 0.043
    const start = hero ? 0 : rand() * 6.28
    cups.push([x, z, r])
    // Keep the seeded planting pattern, moving only blooms in the whitewater.
    if (inPlungePool(x, z, r)) z += 0.48 + r
    contacts.disk(x, z, r * 0.91, 0.73)
    for (let k = 0; k < (bud ? 10 : 31); k++) {
      // Fibonacci phyllotaxis. Inner petals are younger, shorter and tightly cupped.
      const f = k / 31
      const a = start + k * 2.39996 + 0.097 * rand()
      if (hero && Math.cos(a) > 0.28 && Math.sin(a) < 0.86) continue
      const s = r * (1 - f * 0.474) * (0.87 + 0.17 * rand())
      const angle = bud ? 1.12 + 0.13 * rand() : -0.052 + 0.968 * f ** 1.375 + 0.13 * rand()
      const target = bloom ? opening : buds[k % 3]
      target.push([
        x,
        y,
        z,
        (rand() - 0.5) * 0.227,
        a,
        angle,
        s,
        s * (0.85 + 0.14 * rand()),
        s * (0.834 + rand() * 0.41),
        new T.Color(1, 1, 0.99).multiplyScalar(0.925 + 0.24 * rand()),
      ])
    }
    for (let i = 0; i < 6; i++) {
      const a = start + (i * PI) / 3
      if (hero && Math.cos(a) > 0.33) continue
      const s = r * (bud ? 0.73 : 0.51)
      leaves.push([x, y - 0.014, z, 0, a, bud ? 1.15 : -0.138, s, s, s])
    }
    const stemHeight = y + 0.125
    stems.push([x, (y - 0.125) / 2, z, 0, 0, 0, r * 0.061, stemHeight, r * 0.061])
    if (bud) return
    pod.push([x, y + 0.107 * r, z, 0, 0, 0, r * 0.154, r * 0.13, r * 0.154])
    for (let i = 0; i < 55; i++) {
      const f = i / 55,
        a = i * 2.39996
      const d = r * (0.022 + 0.126 * f)
      const s = (0.281 + 0.093 * rand() - 0.047 * f) * r
      gold.push([
        x + d * Math.cos(a),
        y + 0.087 * r,
        z - d * Math.sin(a),
        0,
        a,
        -0.09 - 0.52 * f,
        s,
        s,
        s * (0.85 + rand() * 0.36),
      ])
    }
  }
  const startX = waveOrigin.x - 0.933
  flower(startX, waveOrigin.y, 0.707, true)
  for (const [x, z, r] of [
    [-1.87, 0.38, 0.34],
    [-2.59, 0.62, 0.192],
    [-2.9, -0.06, 0.201],
    [0.977, 0.368, 0.322],
    [1.71, 0.72, 0.194],
    [1.49, 1.61, 0.152],
    [-2.13, -2.31, 0.234],
    [2.49, -2.73, 0.264],
    [-0.284, -5.54, 0.451],
    [2.173, -5.532, 0.415],
    [1.169, -4.584, 0.249],
    [0.274, -4.835, 0.271],
    [0.35, -11.32, 0.289],
    [-0.98, -17.31, 0.287],
    [1.9, -17.54, 0.33],
    [0.131, -23.13, 0.37],
    [2.81, -23.2, 0.305],
    [-1, -30, 0.29],
    [3, -31, 0.339],
  ])
    flower(x, z, r, false, x === -0.284)
  const clear = (x, z, r) =>
    steps.every(([a, b, s]) => Math.hypot(a - x, b - z) > 1.005 * (r + s)) &&
    Math.hypot(x - waveOrigin.x, z - waveOrigin.y) > r + 0.67
  for (let i = 0; i < 49; i++) {
    const x = (i % 2 ? 1 : -1) * (1.95 + rand() * 1.98),
      z = rand() * 37 - 32
    const s = 0.15 + 0.14 * rand()
    if (clear(x, z, s) && cups.every(([a, b, r]) => Math.hypot(x - a, z - b) > 1.34 * (s + r)))
      flower(x, z, s, false, false, i % 4 === 0)
  }
  const occupied = []
  for (const [x, z, s] of cups) {
    const start = rand() * PI * 2
    for (let i = 0; i < 12; i++) {
      const a = start + i * 2.4
      const r = Math.min(s, 0.36) * (0.56 + rand() * 0.78)
      const dx = x + Math.cos(a) * (s * 0.58 + 0.173 * i),
        dz = z + Math.sin(a) * (s * 0.59 + 0.176 * i)
      if (
        !clear(dx, dz, r) ||
        occupied.some(([u, v, h]) => Math.hypot(u - dx, v - dz) < 0.92 * (h + r))
      )
        continue
      if (i > 5 && rand() < 0.73) continue
      occupied.push([dx, dz, r])
      const k = Math.floor(rand() * 3)
      const pad = [
        dx,
        0.002 + rand() * 0.005,
        dz,
        0,
        a,
        0,
        r,
        r,
        r * (0.87 + 0.22 * rand()),
        new T.Color(0.75, 0.94, 1.34).multiplyScalar(0.69 + 0.68 * rand()),
      ]
      if (inPlungePool(dx, dz, r)) continue
      pads[k].push(pad)
      contacts.disk(dx, dz, r * 0.98, 0.89)
    }
  }
  // The macro petal is part of the first flower, with two lower blades
  // curving away from its free edge.
  buds[0].push([
    startX,
    0.151,
    waveOrigin.y,
    0.02,
    0.747,
    -0.185,
    0.689,
    0.579,
    0.594,
    new T.Color(1, 1, 0.98),
  ])
  buds[2].push([
    startX,
    0.181,
    waveOrigin.y,
    0.16,
    0.954,
    0.024,
    0.628,
    0.495,
    0.609,
    new T.Color(1, 1, 1),
  ])
  const petalGeo = buds.map((list, i) => {
    const g = blade(i)
    batch(root, g, silk, list, false)
    return g
  })
  const bloom = batch(root, petalGeo[1], silk, opening, false)
  batch(root, petalGeo[0], finish(0x577535, { side: T.DoubleSide }), leaves, false)
  batch(root, new T.CylinderGeometry(0.84, 1, 1, 14), finish(0x364e23), stems, false)
  batch(root, new T.SphereGeometry(1, 14, 8), pollen, pod, false)
  const stamen = grid(5, 6, (u, v) => {
    const w = 0.043 * Math.sin(PI * v) ** 0.44 * (0.72 + 0.69 * smooth(0.44, 0.8, v))
    const hue = new T.Color(0xfff6a2).lerp(new T.Color(0xffb035), smooth(0.36, 0.96, v))
    return [v * v * 0.12 + Math.cos(u * PI * 2) * w, v, Math.sin(u * PI * 2) * w, hue]
  })
  batch(
    root,
    stamen,
    finish(0xffffff, { vertexColors: true, emissive: 0x562903, side: T.DoubleSide }),
    gold,
    false,
  )
  const padMat = daylight(
    new T.MeshLambertMaterial({ map: botany, vertexColors: true, side: T.DoubleSide }),
    clock,
    'pad',
  )
  const disks = pads.map((list, i) => batch(root, pad(i), padMat, list, false))
  const tmp = new T.Object3D()
  const dewdrop = macro(root, canopy, silk, startX)
  let last
  return (p, t) => {
    clock.value = t
    const still = 1 - smooth(5.8, 7, p)
    const folded = 1 - smooth(2.32, 2.888, p)
    if (folded !== last) {
      opening.forEach(([x, y, z, rx, ry, rz, s, sy, sz], i) => {
        tmp.position.set(x, y, z)
        tmp.rotation.set(rx, ry, rz + (1.084 - rz) * folded, 'YXZ')
        tmp.scale.set(s, sy, sz)
        tmp.updateMatrix()
        bloom.setMatrixAt(i, tmp.matrix)
      })
      bloom.instanceMatrix.needsUpdate = true
      last = folded
    }
    const reach = crest(p)
    disks.forEach((disk, k) => {
      pads[k].forEach(([x, y, z, , a, , s, , sz], i) => {
        const dx = x - waveOrigin.x,
          dz = z - waveOrigin.y
        const dist = Math.hypot(dx, dz),
          f = (dist - reach) / (0.12 + 0.071 * dist)
        const wave = (Math.exp(-f * f * 0.54) * smooth(0.485, 0.53, p)) / (1 + 0.71 * dist)
        const bob = Math.sin(f * 3.1) * wave
        const tilt = Math.cos(f * 3.1) * wave
        tmp.position.set(x, y + 0.014 * bob + still * 0.0024 * Math.sin(t * 1.16 + z), z)
        tmp.rotation.set(
          0.021 * Math.cos(t * 0.87 + z) * still - (0.109 * tilt * dz) / dist,
          a,
          0.018 * Math.sin(t * 0.97 + x) * still + (0.109 * tilt * dx) / dist,
        )
        tmp.scale.set(s, s, sz)
        tmp.updateMatrix()
        disk.setMatrixAt(i, tmp.matrix)
      })
      disk.instanceMatrix.needsUpdate = true
    })
    return dewdrop(p, t)
  }
}
