import { V, step } from './kit'

// Sample the constraints on a fixed clock once. Every frame, including a
// scrub backwards from the pavilion, replays the same physical solution.
const hz = 120
const shots = Math.ceil(3.6 * hz)
const frequency = 7.2 * hz
// Pulling the right tail draws the left loop through the knot.
function payout(p) {
  return step(0.026, 0.174, p)
}
export function pin(p, out) {
  const tug = step(0.014, 0.145, p)
  const slip = step(0.187, 0.324, p)
  const seconds = Math.max(0, p - 0.237) * 7.2
  return out.set(
    -0.041 + 0.007 * tug + 0.19 * slip,
    -0.267 - 0.008 * tug - 0.032 * slip - Math.min(1.144, 4.905 * seconds ** 2),
    0.078 + 0.012 * tug + 0.066 * slip,
  )
}

export function crossing(p) {
  return step(0.165, 0.248, p)
}
export function ribbonMotion(rest, side, shape, halfWidth) {
  const n = rest.length - 1,
    ribbons = new Float32Array(shots * (n + 1) * 3)
  const spans = new Float32Array(ribbons.length)
  const arc = rest.map((v, i) => (i ? v.distanceTo(rest[i - 1]) : 0))
  // Find the return to the knot between the rounded loop and the tail.
  let neck = Math.floor(n / 3)
  for (let i = neck; i < n * 0.7; i++) if (rest[i].lengthSq() < rest[neck].lengthSq()) neck = i
  const spacing = arc.reduce((sum, v) => sum + v, 0) / n
  // The bow crosses itself at the knot. Track that contact in material
  // coordinates so the crease moves with the returning leg of the loop.
  const tail = new V()
  const gather = new V()
  const span = new V()
  const fold = new Float32Array(shots * (n + 1))
  const sections = new Float32Array(fold.length)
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
    const open = crossing(p)
    const offset = side > 0 ? 0.072 * open : -0.012 * open
    knot.x += offset
    points[0].copy(knot)
    const feed = side > 0 ? payout(p) : 0
    const remaining = neck * (1 - feed)
    const pull = side > 0 ? step(0.002, 0.068, p) : 0
    const grip = 1 - step(0.167, 0.202, p)
    const contact = Math.floor(remaining)
    const fraction = remaining - contact
    // The right fold loses support and falls under gravity, with no second tug.
    const release = side > 0 ? 0.226 : 0.202
    tail.set(0, 0, 0)
    for (let i = 1; i <= n; i++) {
      const v = points[i],
        s = i / n
      temp.subVectors(v, last[i]).multiplyScalar(0.973)
      last[i].copy(v)
      v.add(temp)
      v.y -= 9.81 / (hz * hz)

      // Resample by thread length: every segment lost from the loop
      // emerges on the tail side of the pinch, without stretching the silk.
      if (side < 0) {
        // As support is lost, rotate the hanging fold down in an arc.
        // The return and tip lag behind the section nearest the knot.
        const swing = step(0.172 + 0.018 * s, 0.255 + 0.018 * s, p)
        const angle = 0.32 + 0.24 * s + 0.19 * Math.sin(5 * s)
        // Rotate each link independently to preserve arc length while
        // the loop unfolds. Interpolating endpoints would compress the tail.
        temp.subVectors(rest[i], rest[i - 1])
        const azimuth = Math.atan2(temp.x, -temp.y)
        const elevation = Math.atan2(temp.z, Math.hypot(temp.x, temp.y))
        const a = azimuth * (1 - swing) - angle * swing
        const tilt = elevation * (1 - swing) + 0.17 * Math.cos(5 * s) * swing
        tail.x += arc[i] * Math.sin(a) * Math.cos(tilt)
        tail.y -= arc[i] * Math.cos(a) * Math.cos(tilt)
        tail.z += arc[i] * Math.sin(tilt)
        temp.copy(tail)
      } else if (i < remaining) {
        const u = (i * neck) / remaining
        const j = Math.floor(u)
        temp.lerpVectors(rest[j], rest[j + 1], u - j).multiplyScalar(1 - feed)
      } else {
        // Integrate the suspended tail by arc length. The tip lifts first,
        // while gravity keeps a slight belly in the span under tension.
        const u = (i - remaining) / (n - remaining)
        const angle = 1.12 + 0.24 * feed + (u - 0.5) * (0.56 - 0.36 * feed)
        const ds = spacing * Math.min(1, i - remaining)
        tail.x += ds * Math.sin(angle)
        tail.y -= ds * Math.cos(angle)
        tail.z += ds * (0.078 + 0.095 * Math.sin(4 * u - 3 * feed))
        // Move the held tip first. Never interpolate an exiting segment back
        // into the old loop on the other side of the stem.
        const lift = step(0.002 + 0.025 * (1 - u), 0.066 + 0.025 * (1 - u), p)
        temp.lerpVectors(rest[Math.max(i, neck)], tail, lift + (1 - lift) * step(0, 0.055, feed))
      }
      temp.add(knot)
      // Release the pinch first, then the remaining folds. Keep the tip
      // under tension a little longer so the loose silk trails the pull.
      const delay = (side > 0 ? 0.02 : 0.015) * s
      const hold = 1 - step(release + delay, release + delay + 0.052, p)
      const tip = side > 0 ? step(0.86, 1, s) * pull : 0
      const support =
        side > 0 ? 0.3 * (1 - 0.57 * pull) + 0.4 * tip : 0.3 * (1 - 0.92 * step(0.173, 0.219, p))
      v.lerp(temp, hold * support)
    }
    // Inextensible threads with a softer two-link bending constraint.
    for (let k = 0; k < 14; k++) {
      for (let i = 0; i < n - 1; i++) length(i, i + 2, (arc[i + 1] + arc[i + 2]) * 0.995, 0.086)
      for (let j = 1; j <= n; j++) {
        const i = k % 2 ? j : n + 1 - j
        length(i - 1, i, arc[i], 1)
        if (points[i].y < -1.451) {
          points[i].y = -1.451
          last[i].lerp(points[i], 0.41)
        }
      }
      // A sliding contact, not a fixed particle. Constrain the point
      // between the two adjacent samples at the back of the centre wrap.
      if (grip && contact > 0) {
        gather.lerpVectors(points[contact], points[contact + 1], fraction)
        correction.copy(knot)
        correction.z -= 0.006 * (1 - feed)
        correction.sub(gather).multiplyScalar(grip)
        points[contact].addScaledVector(correction, 1 - fraction)
        points[contact + 1].addScaledVector(correction, fraction)
      }
    }
    for (let i = 0; i <= n; i++) {
      temp.subVectors(points[i], knot)
      temp.x += offset
      const index = (tick * (n + 1) + i) * 3
      temp.toArray(ribbons, index)
      // Re-sample both selvages and the centreline at the same moving
      // coordinate. Keep the narrow section directly under the wrap.
      const s = i / n
      const inLoop = i < remaining
      const u = inLoop
        ? (i * neck) / remaining
        : neck + ((i - remaining) * (n - neck)) / (n - remaining)
      const j = Math.min(n - 1, Math.floor(u))
      const section = shape[j].section + (shape[j + 1].section - shape[j].section) * (u - j)
      // Ease both the fold and the width over the contact patch as
      // each section of silk passes under the centre wrap.
      const emerge = step(remaining - 6, remaining + 6, i)
      const release =
        side < 0
          ? step(0.177 + 0.021 * s, 0.248 + 0.021 * s, p)
          : step(0.76, 1, feed) * (1 - emerge) + step(0.002 + 0.025 * (1 - s), 0.088, p) * emerge
      sections[index / 3] = section
      fold[index / 3] = release
      span.lerpVectors(shape[j].width, shape[j + 1].width, u - j)
      if (side > 0 && !inLoop) span.negate()
      if (inLoop) span.multiplyScalar(Math.pow(1 - feed, 0.63))
      const chord = temp.subVectors(points[Math.min(n, i + 7)], points[Math.max(0, i - 7)])
      const angle = Math.atan2(Math.max(0.006, -chord.y), Math.max(0.004, chord.x * side))
      const slope = 0.14 + 0.73 * angle
      const tilt = 0.21 * Math.sin(7 * s - 14 * p) + 0.16 * Math.cos(10 * s + 8 * p)
      const distance = Math.min(i, Math.abs(i - remaining))
      const size = halfWidth * (1 - 0.69 * (1 - open) * Math.exp(-((distance / 14) ** 2)))
      if (side < 0) {
        // The free bight rolls about its outer bend. Transport the two
        // edges around that bend before opening into the hanging strip.
        const roll = step(2.9, 5.2, section) * (1 - step(0.172, 0.234, p))
        const swing = step(0.172 + 0.009 * s, 0.239 + 0.009 * s, p)
        const rotation = Math.atan2(-chord.x, Math.max(0.018, -chord.y))
        const facing = -Math.PI - rotation
        const initial = Math.atan2(span.y, span.x)
        const finish = facing + (initial > 0 ? Math.PI * 2 : 0)
        const a = initial + (finish - initial) * swing
        const bank = tilt * swing + 0.62 * Math.sin(roll * Math.PI)
        temp.set(Math.cos(a) * Math.cos(bank), Math.sin(a) * Math.cos(bank), Math.sin(bank))
        temp.multiplyScalar(span.length() * (1 - swing) + size * swing)
      } else {
        temp.set(Math.sin(slope) * Math.cos(tilt), Math.cos(slope) * Math.cos(tilt), Math.sin(tilt))
        temp.multiplyScalar(size).lerp(span, 1 - release)
      }
      // Let the two sides turn inside the knot while keeping their
      // projected width small enough to fit through it.
      const pinch = (1 - open) * (1 - step(0, 7, distance))
      temp.lerp(gather.set(side * 0.004, side * 0.008, 0.002), pinch)
      temp.toArray(spans, index)
    }
  }
  // Filter the baked positions symmetrically to remove constraint jitter
  // without adding lag or changing the motion on reverse playback.
  const stride = 3 * (n + 1)
  function filter(samples, radius) {
    const out = new Float32Array(samples.length)
    // Symmetric triangular window with clamped endpoints.
    for (let tick = 0; tick < shots; tick++) {
      for (let k = 1 - radius; k < radius; k++) {
        const src = Math.min(shots - 1, Math.max(0, tick + k)) * stride
        const weight = (radius - Math.abs(k)) / (radius * radius)
        for (let j = 0; j < stride; j++) out[tick * stride + j] += samples[src + j] * weight
      }
    }
    return out
  }
  const smooth = filter(ribbons, 6)
  const widthSamples = filter(spans, 9)
  return (p, path, widths, material) => {
    const f = Math.min(shots - 1, p * frequency)
    const tick = Math.min(shots - 2, Math.floor(f))
    for (let i = 0; i <= n; i++) {
      const j = tick * stride + 3 * i
      const k = j / 3
      material[i].section = sections[k] + (sections[k + n + 1] - sections[k]) * (f - tick)
      material[i].release = fold[k] + (fold[k + n + 1] - fold[k]) * (f - tick)
      widths[i].fromArray(widthSamples, j).lerp(temp.fromArray(widthSamples, j + stride), f - tick)
      path[i].fromArray(smooth, j).lerp(temp.fromArray(smooth, j + stride), f - tick)
    }
  }
}
