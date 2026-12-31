import * as T from 'three'
import { V, PI, grid, batch, finish } from './forms'
import { randomSequence } from './studio'
import { daylight, quadrant } from './materials'

export function foliage(root, banks, atlas, botany, mineral, clock) {
  let rnd = randomSequence(857)
  const tint = (a, b) => new T.Color(a).lerp(new T.Color(b), rnd())
  const clusters = [[], [], [], []],
    twigs = [],
    limbs = [],
    leaves = [],
    ferns = [],
    blooms = [],
    stems = []
  const turn = new T.Quaternion(),
    up = new V(0, 1, 0),
    euler = new T.Euler(0, 0, 0, 'YXZ')
  function link(list, a, b, r) {
    const dir = b.clone().sub(a),
      len = dir.length()
    euler.setFromQuaternion(turn.setFromUnitVectors(up, dir.normalize()), 'YXZ')
    list.push([
      (a.x + b.x) / 2,
      (a.y + b.y) / 2,
      (a.z + b.z) / 2,
      euler.x,
      euler.y,
      euler.z,
      r,
      len * 1.055,
      r,
    ])
  }
  function brush(i, x, y, z, s, side = 1) {
    const a = (rnd() - 0.5) * 1.4
    clusters[i].push([
      x,
      y,
      z,
      0.16 * rnd(),
      a - 0.42 * side,
      rnd() * 0.48 - 0.24,
      s * (1.36 + rnd() * 0.59),
      s * (0.92 + 0.39 * rnd()),
      s,
      tint(0x668581, 0xd2e0cc),
    ])
  }
  function bush(x, y, z, s, density) {
    for (let i = 0; i < density; i++) {
      const a = i * 2.399 + z
      const l = s * (0.53 + rnd() * 0.65)
      ferns.push([
        x,
        y,
        z,
        0.91 * rnd(),
        a,
        (rnd() - 0.5) * 0.7,
        l * (0.72 + 0.41 * rnd()),
        l,
        l,
        tint(0x517877, 0xc0d5a5),
      ])
    }
  }
  function jasmine(x, y, z, s, n) {
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + z,
        r = s * (0.23 + 0.41 * rnd())
      const p = new V(x + Math.cos(a) * r, y + s * (0.26 + rnd() * 0.78), z + Math.sin(a) * r)
      link(stems, new V(x, y, z), p, 0.0038)
      const w = s * (0.086 + rnd() * 0.081)
      blooms.push([
        p.x,
        p.y,
        p.z,
        0.33 + rnd() * 1.43,
        rnd() * 6,
        rnd() * 0.82 - 0.41,
        w,
        w,
        w,
        tint(0xe4e9da, 0xfffffb),
      ])
    }
  }
  for (const [x, y, z, side] of banks) {
    const small = Math.abs(x) < 4.3 || z < -33
    const edge = x - side * (small ? 0.14 : 1.27)
    bush(edge, y * 0.46, z, 0.61, 9)
    if (rnd() < 0.52) jasmine(edge, y * 0.5, z, 0.35 + rnd() * 0.37, 7)
    brush(rnd() < 0.19 ? 1 : 3, edge, y * 0.43, z, 0.48 + rnd() * 0.34, side)
    if (small) continue
    for (let j = 0; j < 4; j++) {
      const a = x + side * (rnd() * 1.22 - 0.64)
      brush(
        j === 0 && rnd() < 0.46 ? 1 : 0,
        a,
        y * 0.48 + rnd() * 0.26,
        z + rnd() - 0.5,
        0.8 + rnd() * 0.94,
        side,
      )
    }
    if (rnd() < 0.45) {
      const p = new V(x + side, 0.26, z)
      let start = p
      for (let k = 1; k <= 6; k++) {
        const end = new V(
          p.x + 0.42 * Math.sin(z + k * 0.62) + side * 0.34 * Math.max(0, k - 3),
          k * 2.43,
          z + k * 0.31,
        )
        link(limbs, start, end, 0.57 - 0.089 * k)
        if (k >= 3) {
          const fork = new V(
            end.x - side * (1.61 + 0.43 * Math.cos(z)),
            end.y + 1.88,
            end.z + 1.62 * Math.sin(z * k),
          )
          link(limbs, start, fork, 0.24 - 0.034 * k)
          // Taper the side branches inside a crown, keeping bare ends out of the portrait view.
          const old = rnd
          rnd = randomSequence(561 + Math.round((z + 44) * 738) + k)
          for (let j = 0; j < 4; j++)
            brush(
              0,
              fork.x + 0.81 * Math.cos(j * 2),
              fork.y - 1.74 + rnd(),
              fork.z + rnd() - 0.5,
              2.38,
              side,
            )
          rnd = old
        }
        start = end
      }
    }
    for (let k = 0; k < 3; k++)
      brush(0, x + side * 1.5, 1.68 + k * 1.42, z + rnd(), 2.3 + rnd(), side)
  }
  rnd = randomSequence(2302)
  // Climbing jasmine traces the arch intermittently, leaving limestone exposed.
  for (let i = 0; i < 142; i++) {
    const side = i % 2 ? 1 : -1
    const a = (i % 71) / 70
    const theta = Math.max(0, (a - 0.51) / 0.49) * PI * 0.5
    const lobe = 0.5 + 0.5 * Math.cos(24 * a + side * 2.2)
    const r = 2.021 + 0.179 * Math.cos(a * 26 + side)
    const x = 1.45 + side * r * Math.cos(theta)
    const y = 0.13 + 3.2 * Math.min(1, a / 0.51) + r * Math.sin(theta)
    const z = -23.24 - 0.12 * rnd()
    const s = 0.177 + 0.28 * lobe + 0.21 * rnd()
    bush(x, y, z, s, 9)
    if (rnd() < 0.77) brush(rnd() > 0.31 ? 1 : 0, x, y - 0.12, z, s)
    if (rnd() < 0.82) jasmine(x, y - 0.12, z + 0.21, s * 1.27, 9)
  }
  rnd = randomSequence(863)
  // Each branch supports a fan of shoots. The pendant twigs share wind
  // displacement with their leaves, down to the individual attachment points.
  for (const [side, z, end, tip, count] of [
    [-1, 2.29, -0.77, 1.9, 32],
    [1, 2.46, 0.946, 1.72, 16],
    [-1, -5.1, -2.34, 1.92, 12],
    [1, -6.53, 2.25, 1.28, 19],
    [-1, -10.63, -2.45, 1.2, 14],
    [1, -12.7, 2.48, 1.78, 11],
    [1, -17.4, 2.42, 0.96, 23],
    [-1, -17.87, -1.11, 1.27, 21],
    [1, -24.5, 3.7, 0.91, 21],
    [-1, -27, -0.71, 1.29, 16],
    [1, -33, 3.64, 1.27, 21],
  ]) {
    const endPoint = new V(end, 4.18 + 0.62 * Math.cos(z * 2.65), z)
    const start = new V(end + side * 4.55, 0.33, z - 1.37)
    let branch = new T.CubicBezierCurve3(
      start,
      new V(start.x, 5.92, start.z + 0.36),
      new V(end + side * 1.74, 5.16, z - 0.46),
      endPoint,
    )
    for (let j = 0; j < 14; j++) {
      const tip = branch.getPoint((j + 1) / 14)
      link(limbs, branch.getPoint(j / 14), tip, 0.34 * (1 - j / 14) ** 1.28 + 0.004)
      if (j > 5) {
        const b = new V(
          tip.x + side * 0.44 * Math.sin(j * 8 + z),
          tip.y + 0.44 * Math.cos(1.75 * j),
          tip.z + 0.89 * Math.cos(j * 2 + z),
        )
        link(limbs, tip, b, 0.027)
        brush(0, b.x, b.y - 0.29, b.z, 0.71, side)
        bush(b.x, b.y, b.z, 0.52, 9)
      }
    }
    for (let i = 0; i < count; i++) {
      const origin = branch.getPoint(0.54 + 0.46 * rnd())
      const phase = rnd() * 2 * PI
      let length = Math.max(0.61, origin.y - tip - rnd() ** 1.5 * 1.54)
      const reach = (rnd() - 0.53) * 1.24
      const depth = (rnd() - 0.5) * 1.72
      if (z > 0 && Math.abs(origin.x + reach + 0.2) < 0.826)
        length = Math.min(length, origin.y - 2.54 - 0.12 * Math.sin(i * 8))
      const point = (q) =>
        new V(
          origin.x + reach * Math.sin(q * 1.6) + 0.047 * Math.sin(q * 6 + phase) * q,
          origin.y - length * q,
          origin.z + depth * Math.sin(q * 1.68) + 0.067 * q * Math.cos(4 * q + phase),
        )
      const intervals = Math.ceil(length / 0.24)
      for (let j = 0; j < intervals; j++)
        link(
          twigs,
          point(j / intervals),
          point((j + 1) / intervals),
          0.0022 + 0.0037 * (1 - j / intervals),
        )
      const inc = 0.047 + rnd() * 0.042
      for (let h = 0.028; h < length; h += inc * (0.57 + 0.73 * rnd())) {
        const q = h / length,
          loc = point(q)
        const s = (0.174 + 0.156 * rnd()) * (1.12 - 0.4 * q)
        leaves.push([
          loc.x,
          loc.y,
          loc.z,
          PI - 0.28 - rnd() * 0.68,
          phase + h * 29,
          0.25 * rnd() - 0.125,
          s * (0.72 + 0.52 * rnd()),
          s,
          s,
          tint(0x94ae83, 0xf6edb0),
        ])
      }
    }
  }
  // Low, overhanging sprays frame the first bend. Direct the last few
  // stems into the light, leaving an opening toward the arch.
  rnd = randomSequence(5108)
  for (const [x, z, low, n] of [
    [-1.33, 2.21, 1.55, 6],
    [-0.845, 2.146, 2.03, 5],
    [-0.414, 2.086, 2.394, 3],
    [0.896, 2.086, 1.81, 4],
  ]) {
    for (let i = 0; i < n; i++) {
      const dx = (rnd() - 0.5) * 0.296
      const dz = (rnd() - 0.5) * 0.432
      const y = low + 0.38 * rnd()
      const phase = rnd() * PI * 2
      const stem = (t) =>
        new V(
          x + dx + 0.059 * Math.sin(t * 3.65 + phase) + 0.32 * Math.sign(x) * t * t,
          y + (4.32 - y) * t,
          z + dz + 0.103 * Math.cos(3 * t + phase),
        )
      let prev = stem(0)
      for (let j = 1; j <= 16; j++) {
        const current = stem(j / 16)
        link(twigs, prev, current, 0.0025 + (0.0026 * j) / 16)
        prev = current
      }
      link(
        limbs,
        prev,
        new V(
          x < 0 ? -0.77 : 0.946,
          4.18 + 0.62 * Math.cos((x < 0 ? 2.29 : 2.46) * 2.65),
          x < 0 ? 2.29 : 2.46,
        ),
        0.012,
      )
      let j = 0
      for (let t = 0.008; t < 1; t += (0.052 + rnd() * 0.045) / (4.32 - y)) {
        const p = stem(t)
        const size = 0.122 + rnd() * 0.108
        const a = phase + Math.sin(phase + t * 3.2) * 0.45 + j++ * Math.PI * 0.91
        leaves.push([
          p.x,
          p.y,
          p.z,
          PI - 0.589 - rnd() * 0.35,
          a,
          0.12 * rnd() - 0.06,
          size * (0.93 + 0.38 * rnd()),
          size,
          size,
          tint(0xa0c798, 0xfffacc),
        ])
      }
    }
  }
  const leafMat = (kind) =>
    daylight(
      finish(0xffffff, { map: botany, roughness: 0.68, envMapIntensity: 0.14, side: T.DoubleSide }),
      clock,
      kind,
    )
  const blade = grid(4, 7, (u, v) => [
    (u - 0.5) * 0.176 * (0.024 + Math.sin(v ** 0.82 * PI) ** 0.84),
    v,
    0.385 * v ** 1.69 +
      0.053 * Math.sin(v * PI) +
      (0.052 * Math.abs(u - 0.5) + 0.111 * (u - 0.5) * v) * Math.sin(v * PI),
  ])
  batch(root, quadrant(blade, 0, 0, true), leafMat('willow'), leaves, false)
  batch(
    root,
    new T.CylinderGeometry(0.82, 1, 1, 4),
    daylight(finish(0x625b31), clock, 'cane'),
    twigs,
    false,
  )
  batch(
    root,
    new T.CylinderGeometry(0.82, 1, 1, 11),
    daylight(finish(0xbbc1b0), clock, 'bark', { mineral }),
    limbs,
  )
  const fern = grid(4, 6, (u, v) => [
    (u - 0.5) * 0.39 * (0.02 + Math.sin(PI * v) ** 0.77),
    0.82 * v - 0.53 * v ** 3 + 0.064 * Math.abs(u - 0.5) * Math.sin(v * PI),
    0.76 * v ** 1.75 + 0.07 * v,
  ])
  batch(root, quadrant(fern, 0, 0, true), leafMat('leaf'), ferns, false)
  const flower = grid(25, 4, (u, v) => {
    const a = 2 * PI * u
    const w = v * (0.18 + 0.81 * Math.pow(0.5 + 0.5 * Math.cos(5 * a), 0.37))
    const c = new T.Color(0xfffef4).lerp(new T.Color(0xffbf32), (1 - v) ** 5)
    return [Math.cos(a) * w, 0.38 * w * w + 0.098 * Math.sin(a * 5) * v, w * Math.sin(a), c]
  })
  batch(
    root,
    flower,
    finish(0xffffff, { vertexColors: true, emissive: 0x323029, side: T.DoubleSide }),
    blooms,
    false,
  )
  batch(root, new T.CylinderGeometry(0.65, 1, 1, 3), finish(0x51682e), stems, false)
  clusters.forEach((list, i) => {
    if (!list.length) return
    const branch = quadrant(
      grid(4, 5, (u, v) => [u - 0.5, v, 0.2 * Math.sin(u * PI) + 0.28 * v * v]),
      i % 2,
      i < 2 ? 1 : 0,
      true,
    )
    const mat = daylight(
      new T.MeshBasicMaterial({
        map: atlas,
        side: T.DoubleSide,
        alphaTest: 0.54,
        color: i === 1 ? 0xffffff : 0xb7d4be,
      }),
      clock,
      'grove',
    )
    batch(root, branch, mat, list, false)
  })
}
