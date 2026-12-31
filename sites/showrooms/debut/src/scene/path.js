import { V, step, mix, pi } from './kit'
import { designs } from '../invitations/designs'
import { centerY } from './displays'
import { looseAt } from './opening'

// Eye, subject, horizontal safety, field and roll. The extra samples next to
// the stops keep paper nearly square for several frames on either side.
const knots = []
function frame(p, x, y, z, u, v, w, fov, width, roll = 0) {
  const distance = Math.hypot(x - u, y - v, z - w)
  let yaw = Math.atan2(u - x, z - w)
  if (p > 6.55 && yaw < 0) yaw += 2 * pi
  knots.push([
    p,
    x,
    y,
    z,
    yaw,
    Math.asin((v - y) / distance),
    fov,
    width / distance,
    roll,
    distance,
  ])
}
frame(0, -1.423, 1.392, 3.62, -1.534, 1.372, 2.73, 40, 0.489, 0.049)
frame(0.13, -1.475, 1.335, 3.55, -1.538, 1.33, 2.73, 41, 0.498, 0.012)
frame(0.245, -1.54, 1.346, 3.57, -1.537, 1.316, 2.74, 42, 0.52, -0.016)
frame(0.31, -1.53, 1.448, 3.56, -1.436, 1.415, 2.76, 38, 0.48, -0.03)
for (const p of [0.37, 0.45, 0.51, 0.57, 0.623]) {
  const v = looseAt(p),
    f = step(0.31, 0.623, p)
  frame(
    p,
    -1.53 + 0.67 * f,
    v.y + 0.13 + f * 0.28,
    v.z + 0.8 + f * 0.27,
    v.x,
    v.y,
    v.z,
    38 + f * 3,
    0.54 + f * 0.19,
    -0.042 + 0.083 * f,
  )
}
frame(0.684, -0.78, 0.44, 4.41, -0.94, 0.055, 3.1, 43, 0.92, 0.021)
frame(0.752, -0.85, 1.09, 5.25, -1.49, 1.947, 2.48, 44, 1.93, 0.014)
frame(0.878, -0.17, 1.33, 6.52, -0.32, 2.04, -3.55, 47, 4.83, -0.004)
frame(1, 0, 1.55, 7.7, 0, 2.06, -4.3, 42, 5.41, 0)
frame(1.34, 0.16, 1.78, 5.77, -0.17, 1.87, -2.7, 45, 4.13, 0.006)
frame(1.62, 0.11, 1.76, 2.72, -0.87, 1.54, -2.79, 38, 1.79, 0.009)
designs.forEach(({ x, z, angle }, i) => {
  const p = i + 2,
    y = centerY(i)
  for (const offset of [-0.135, 0, 0.12]) {
    const d = 2.36 - offset * 1.42 + Math.abs(offset) * 1.22
    frame(
      p + offset,
      x + d * Math.sin(angle),
      y + 0.184,
      z + d * Math.cos(angle),
      x,
      y - 0.026,
      z,
      31.9 + Math.abs(offset) * 22,
      0.877 + Math.abs(offset) * 0.74,
    )
  }
  if (i === 4) return
  if (i === 2) {
    frame(4.36, 0.02, 1.83, -16.06, 0.07, 1.89, -22.9, 44, 3.6, -0.019)
    frame(4.59, 0.45, 1.98, -18.62, -0.19, 1.28, -23.84, 43, 3.9, -0.01)
    frame(4.74, 1.02, 1.86, -20.15, 0.99, 1.45, -23.6, 38, 1.7)
  } else if (i === 3) {
    // Pass between the upper basin and the display, then follow the curve
    // of the marble rim. Keep the paper out of the lens's near field.
    frame(5.267, 0.61, 1.94, -21.69, -0.19, 1.35, -23.89, 43, 2.36, -0.017)
    frame(5.362, 0.38, 2.19, -22.79, -0.57, 1.68, -24.86, 49, 2.06, -0.026)
    frame(5.45, 0.52, 2.28, -23.86, 0.14, 1.41, -29.3, 51, 3.18, -0.015)
    frame(5.55, 0.46, 1.97, -25.72, 0.08, 1.91, -33.41, 49, 3.4, 0.011)
    frame(5.73, 0.18, 1.83, -30.77, 0.04, 2.34, -38, 43, 3.74)
  } else {
    const side = x < 0 ? 1 : -1
    frame(p + 0.36, 0.07 * side, 1.79, z + 1.23, 0.32 * side, 1.83, z - 4.7, 45, 3.18, 0.017 * side)
    frame(p + 0.56, 0.33 * side, 1.86, z - 1.31, 0.95 * side, 1.69, z - 7, 44, 3.44, 0.02 * side)
    frame(
      p + 0.736,
      0.37 * side,
      1.76,
      z - 3.57,
      1.01 * side,
      1.53,
      z - 7.24,
      38,
      1.66,
      0.008 * side,
    )
  }
})
frame(6.27, 0.14, 2.51, -36.51, 0, 2.1, -38, 46, 1.5)
frame(6.42, 0.13, 4.16, -37.85, 0.034, 2, -38.48, 62, 1.84)
frame(6.52, 0, 6.74, -38, -0.02, 1.73, -38.48, 62, 3.62)
frame(6.64, -1.26, 10.11, -39.11, 0.71, 2, -37.6, 56, 6.65)
frame(6.77, -2.4, 16.2, -42, 0.6, 2, -33, 54, 9.4)
frame(6.89, -1.04, 24, -46, 0, 1, -26.8, 52, 13.3)
frame(7, 0, 31, -48, 0, 1, -24.12, 54, 14.9)

function sample(p) {
  const i = Math.max(
    0,
    knots.findLastIndex((a) => a[0] < p),
  )
  const a = knots[i],
    b = knots[i + 1],
    c = knots[i - 1] || a,
    d = knots[i + 2] || b
  const h = b[0] - a[0],
    s = (p - a[0]) / h
  return a.map((v, j) => {
    const left = ((b[j] - c[j]) * h) / (b[0] - c[0])
    const right = ((d[j] - a[j]) * h) / (d[0] - a[0])
    return mix(v, b[j], s * s * (3 - 2 * s)) + s * (1 - s) * ((1 - s) * left - s * right)
  })
}
export function pose(camera, p, px, py) {
  const [, x, y, z, yaw, pitch, fov, minRatio, roll, distance] = sample(p)
  const aspect = camera.aspect
  const hold = 1 - step(0.02, 0.37, Math.abs(Math.round(p) - p))
  const last = step(6.72, 7, p)
  const sway = (0.065 - 0.054 * hold) * (p < 1 ? 0.2 : 1) * (1 - last)
  camera.position.set(x + px * sway, y - py * sway, z)
  const target = new V(
    x + Math.sin(yaw) * Math.cos(pitch) * distance,
    y + Math.sin(pitch) * distance,
    z - Math.cos(yaw) * Math.cos(pitch) * distance,
  )
  if (p > 0.285 && p < 0.67)
    target.lerp(looseAt(p), step(0.285, 0.38, p) * (1 - step(0.605, 0.67, p)))
  camera.lookAt(target)
  camera.rotateZ(roll)
  const minFov = (360 / pi) * Math.atan((0.5 * minRatio) / aspect)
  camera.fov = Math.min(91, Math.max(fov, minFov) + last * (aspect < 1 ? 16 : 3))
  camera.clearViewOffset()
  if (last > 0) {
    const portrait = aspect < 1
    camera.setViewOffset(
      innerWidth,
      innerHeight,
      portrait ? 0 : -innerWidth * 0.18 * last,
      portrait ? -innerHeight * 0.095 * last : 0,
      innerWidth,
      innerHeight,
    )
  }
  return camera.position.distanceTo(target)
}
