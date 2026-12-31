import { V, step } from './kit'

// Sample the constraints on a fixed clock once. Every frame, including a
// scrub backwards from the pavilion, replays the same physical solution.
const hz = 72
const shots = 258
const frequency = 7.2 * hz
export function pin(p, out) {
  const draw = step(0.055, 0.214, p)
  const slip = step(0.19, 0.294, p)
  const seconds = Math.max(0, p - 0.229) * 7.2
  const fall = Math.min(1.215, 4.905 * seconds ** 2)
  return out.set(
    -0.02 + 0.015 * Math.sin(draw * 5) - 0.141 * slip - 0.09 * Math.min(0.6, seconds),
    -0.193 - 0.024 * draw - 0.01 * slip - fall,
    0.045 + 0.027 * draw + 0.05 * slip,
  )
}
export function ribbonMotion(rest, side) {
  const n = rest.length - 1,
    ribbons = new Float32Array(shots * (n + 1) * 3)
  const arc = rest.map((v, i) => (i ? v.distanceTo(rest[i - 1]) : 0))
  const knot = new V(),
    temp = new V(),
    correction = new V()
  pin(0, knot)
  const points = rest.map((v) => v.clone().add(knot)),
    last = points.map((v) => v.clone())
  function length(i, j, target, amount) {
    const a = points[i],
      b = points[j]
    correction.subVectors(b, a)
    const len = correction.length()
    if (len < 1e-6) return
    correction.multiplyScalar(amount * (1 - target / len) * (i === 0 ? 1 : 0.5))
    if (i) a.add(correction)
    b.sub(correction)
  }
  for (let tick = 0; tick < shots; tick++) {
    const p = tick / frequency
    pin(p, knot)
    points[0].copy(knot)
    const pull = step(side > 0 ? 0.021 : 0.056, side > 0 ? 0.184 : 0.216, p)
    const free = step(0.183, 0.236, p)
    for (let i = 1; i <= n; i++) {
      const v = points[i],
        s = i / n
      temp.subVectors(v, last[i]).multiplyScalar(0.951)
      last[i].copy(v)
      v.add(temp)
      v.y -= 9.81 / (hz * hz)
      v.z += 0.00015 * Math.sin(11 * s - 19 * p) * pull
      // Drawing the two ends out at different speeds feeds the slack out of
      // each loop. The free ends keep their own momentum after the tug.
      const slide = step(0.09, 0.68, s) * pull
      temp.copy(rest[i])
      temp.x += side * (slide * 0.267 + 0.037 * pull * Math.sin(5.7 * s))
      temp.y += slide * (0.01 - 0.17 * s) - pull * 0.035 * s
      temp.z += 0.063 * slide * Math.cos(7 * s + p * 8)
      // The right loop slips clear first. As it opens, a wave travels
      // down its unconstrained edge and the free end curls toward us.
      const feed = step(side > 0 ? 0.074 : 0.116, side > 0 ? 0.193 : 0.224, p)
      const wave = (side > 0 ? 0.79 : -0.47) + s * 7.3 - p * 21
      const length = s * (side > 0 ? 0.78 : 0.86)
      temp.x += feed * (side * length * (0.71 + 0.108 * Math.sin(wave)) - temp.x)
      temp.y += feed * (length * (0.24 * side - 0.89 * s + 0.14 * Math.cos(wave)) - temp.y)
      temp.z += feed * (length * 0.201 * Math.sin(wave * 0.83) - temp.z)
      temp.add(knot)
      v.lerp(temp, (1 - free) * (0.58 - 0.44 * pull) * (0.62 + 0.38 * s))
    }
    // Inextensible threads with a softer two-link bending constraint.
    for (let k = 0; k < 12; k++) {
      for (let i = 0; i < n - 1; i++) length(i, i + 2, (arc[i + 1] + arc[i + 2]) * 0.995, 0.086)
      for (let j = 1; j <= n; j++) {
        const i = k % 2 ? j : n + 1 - j
        length(i - 1, i, arc[i], 1)
        if (points[i].y < -1.451) {
          points[i].y = -1.451
          last[i].lerp(points[i], 0.41)
        }
      }
    }
    for (let i = 0; i <= n; i++) {
      temp.subVectors(points[i], knot)
      temp.toArray(ribbons, (tick * (n + 1) + i) * 3)
    }
  }
  return (p, path) => {
    const f = Math.min(shots - 1, p * frequency)
    const tick = Math.min(shots - 2, Math.floor(f))
    for (let i = 0; i <= n; i++) {
      const j = 3 * (tick * (n + 1) + i)
      path[i].fromArray(ribbons, j).lerp(temp.fromArray(ribbons, j + 3 * (n + 1)), f - tick)
    }
  }
}

// Driven pendulum with a short radius to the medallion's centre of mass.
const angles = new Float32Array(shots)
let velocity = 0
const center = new V()
for (let i = 1; i < shots; i++) {
  const p = i / frequency
  const dx =
    pin(p + 1 / frequency, center).x - 2 * pin(p, center).x + pin(p - 1 / frequency, center).x
  const a = angles[i - 1]
  const gravity = 9.81 * (1 - step(0.22, 0.235, p))
  velocity += (-gravity * Math.sin(a) - dx * hz * hz * Math.cos(a)) / (0.065 * hz)
  velocity *= 0.968
  angles[i] = a + velocity / hz
}
export function pendulum(p) {
  const f = Math.min(shots - 1, p * frequency)
  const i = Math.min(shots - 2, Math.floor(f))
  return (angles[i] + (angles[i + 1] - angles[i]) * (f - i)) * (1 - step(0.267, 0.305, p))
}
