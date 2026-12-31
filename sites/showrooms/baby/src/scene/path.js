import { designs } from '../invitations/designs'
// Position, eye, target, FOV, roll, focus, minimum visible width.
const keyframes = [
  [0, -0.68, 6.93, 2.78, -1.35, 6.51, 0.67, 34, 0.045, 2.22, 1.89],
  [0.16, -0.91, 6.65, 2.73, -1.35, 6.6, 0.59, 32, 0, 2.15, 1.71],
  [0.32, -1.68, 6.27, 3.22, -1.35, 6.54, 0.38, 33, -0.047, 2.94, 2.05],
  [0.5, -2, 5.56, 4.59, -1.39, 5.71, 0, 37, -0.035, 4.73, 3.09],
  [0.71, -0.87, 3.8, 6.94, -0.95, 3.68, 0, 40, 0.023, 7, 4.68],
  [0.9, -0.08, 2.89, 8.4, -0.39, 2.73, 0, 39, 0.007, 8.44, 5.55],
  [1, 0.08, 2.71, 8.43, -0.32, 2.63, 0, 39, 0, 8.49, 5.56],
  [1.33, 0.26, 2.04, 6.93, -0.49, 2, 0, 39, -0.018, 6.73, 4.24],
  [1.67, -0.59, 1.41, 4.92, -1.14, 1.22, 0.4, 37, 0.012, 4.56, 2.36],
  [1.86, -0.99, 1.19, 3.79, -1.34, 1.08, 0.42, 37, 0, 3.4, 1.55],
]
for (const [i, { x, y, z }] of designs.entries()) {
  const n = i + 2,
    sign = Math.sign(x),
    next = designs[i + 1]
  const eye = x - sign * 0.29
  keyframes.push(
    [n, eye, y + 0.065, z + 3, x, y, z, 37, 0, 3.01, 1.385],
    [
      n + 0.135,
      eye - sign * 0.22,
      y + 0.143,
      z + 2.8,
      x - sign * 0.16,
      y + 0.079,
      z - 0.23,
      39,
      sign * 0.008,
      3.06,
      1.56,
    ],
    [
      n + 0.34,
      -sign * 0.23,
      1.53,
      z + 1.19,
      -sign * 0.53,
      1.57,
      z - 4.2,
      49,
      sign * 0.027,
      5.19,
      2.97,
    ],
    [
      n + 0.55,
      -sign * 0.5,
      1.65,
      z - 0.96,
      next?.x ?? 0,
      1.55,
      z - 6.2,
      47,
      -sign * 0.024,
      5.2,
      3.46,
    ],
  )
  if (next)
    keyframes.push(
      [
        n + 0.747,
        -sign * 0.65,
        1.55,
        next.z + 4.56,
        next.x + sign * 0.134,
        next.y + 0.125,
        next.z,
        43,
        -sign * 0.009,
        4.61,
        2.62,
      ],
      [
        n + 0.868,
        next.x + sign * 0.421,
        next.y + 0.144,
        next.z + 3.45,
        next.x,
        next.y,
        next.z,
        38,
        0,
        3.49,
        1.61,
      ],
    )
}
const end = designs.length + 2
keyframes.push(
  [end - 0.23, 0.196, 1.56, -29.8, 0, 1.68, -34, 44, 0, 4.3, 3],
  [end, 0, 1.24, -31.12, 0, 1.51, -34, 51, 0, 2.96, 2.4],
)
// Interpolate the viewing angles directly. Blending look-at points at very different
// depths would accelerate the pan every time the focus moves to the next card.
const keys = keyframes.map(([p, x, y, z, u, v, w, fov, roll, focus, width]) => [
  p,
  x,
  y,
  z,
  Math.atan2(u - x, z - w),
  Math.atan2(v - y, Math.hypot(u - x, w - z)),
  fov,
  roll,
  focus,
  width,
])

// Solve one natural cubic spline per camera channel. The shared knots give matching
// velocity and acceleration on both sides of every framing guide.
function coefficients(knots) {
  const n = knots.length
  const curvature = knots.map((k) => k.map(() => 0))
  const upper = new Float64Array(n)
  for (let i = 1; i < n - 1; i++) {
    const a = knots[i - 1],
      b = knots[i],
      c = knots[i + 1]
    const h0 = b[0] - a[0],
      h1 = c[0] - b[0]
    const pivot = 2 * (h0 + h1) - h0 * upper[i - 1]
    upper[i] = h1 / pivot
    for (let j = 1; j < b.length; j++) {
      const change = (c[j] - b[j]) / h1 - (b[j] - a[j]) / h0
      curvature[i][j] = (6 * change - h0 * curvature[i - 1][j]) / pivot
    }
  }
  for (let i = n - 2; i > 0; i--)
    for (let j = 1; j < knots[i].length; j++) curvature[i][j] -= upper[i] * curvature[i + 1][j]
  return curvature
}
const curvature = coefficients(keys)
export function sample(p) {
  let i = 0
  while (i < keys.length - 2 && keys[i + 1][0] < p) i++
  const a = keys[i],
    b = keys[i + 1],
    h = b[0] - a[0],
    u = (p - a[0]) / h,
    v = 1 - u
  const ca = ((v * v * v - v) * h * h) / 6,
    cb = ((u * u * u - u) * h * h) / 6
  return a.map((x, j) => v * x + u * b[j] + ca * curvature[i][j] + cb * curvature[i + 1][j])
}
