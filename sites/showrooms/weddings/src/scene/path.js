// Scroll coordinate, camera XYZ, look-at XYZ, vertical FOV, roll, focus distance, portrait framing width.
// The dolly keeps moving forward through the three close-ups. Angle and lens vary continuously.
const keyframes = [
  //      eye                 subject             field  roll   focus distance   minimum width
  [0, -0.385, 2.51, 5.51, 0, 2.411, 4.065, 21.9, 0.086, 1.49, 0.566],
  [0.092, -0.304, 2.56, 5.74, 0, 2.432, 4.06, 22.6, 0.066, 1.71, 0.745],
  [0.193, -0.11, 2.62, 6.53, 0, 2.46, 4.05, 25.8, 0.014, 2.49, 1.36],
  [0.345, 0.34, 2.86, 8.89, -0.02, 2.51, 4, 31.5, -0.027, 4.9, 3.66],
  [0.51, 0.53, 3.01, 10.52, 0, 2.97, 4.05, 33.6, -0.018, 6.48, 3.98],
  [0.656, 0.31, 2.91, 10.91, 0.01, 3.072, 4.11, 34.4, 0.004, 6.78, 4.22],
  [0.813, 0.02, 2.58, 10.22, 0, 3.23, 0.56, 36, 0.012, 10.8, 4.55],
  [1, -0.24, 2.23, 8.45, 0, 3.57, -7, 36.5, 0.004, 15.4, 5.7],
  [1.29, 0.01, 2.04, 6.9, -0.25, 2.44, -3.16, 39, -0.006, 9.42, 3.75],
  [1.55, 0.24, 1.85, 4.94, -0.76, 1.67, -1.21, 40.3, -0.012, 5.89, 2.25],
  [1.79, 0.23, 1.73, 3.36, -1.018, 1.465, -0.82, 36.5, -0.007, 4.28, 1.66],
  [2, 0.11, 1.71, 2.77, -1.076, 1.446, -0.72, 31.9, 0, 3.68, 1.41],
  [2.17, 0.2, 1.73, 2.465, -0.949, 1.47, -0.91, 35.3, 0.006, 3.43, 1.56],
  [2.34, 0.4, 1.81, 1.565, -0.19, 1.916, -2.55, 44.9, 0.013, 4.09, 2.42],
  [2.52, 0.42, 2.01, -0.265, 0.85, 2.51, -7.16, 45.6, 0.012, 7.07, 2.54],
  [2.71, 0.08, 2.165, -2.505, 0.94, 2.105, -7.46, 40.4, 0.007, 5.16, 1.99],
  [2.86, -0.149, 2.238, -3.592, 0.93, 2.029, -7.55, 34.9, 0.004, 4.14, 1.58],
  [3, -0.2, 2.265, -4.09, 0.92, 2.006, -7.59, 32, 0, 3.66, 1.41],
  [3.17, -0.3, 2.3, -4.45, 0.78, 2.03, -7.79, 35.7, -0.007, 3.39, 1.58],
  [3.35, -0.47, 2.4, -5.53, 0.035, 2.32, -9.41, 44.7, -0.012, 3.87, 2.26],
  [3.54, -0.4, 2.49, -6.9, -0.92, 2.51, -11.97, 44.2, -0.012, 5.15, 2.43],
  [3.76, -0.068, 2.55, -7.93, -1.01, 2.318, -12.06, 38.6, -0.007, 4.27, 1.79],
  [4, 0.13, 2.59, -8.57, -1.017, 2.296, -12.06, 32, 0, 3.66, 1.41],
  [4.17, 0.24, 2.61, -8.925, -0.875, 2.32, -12.27, 35.8, 0.007, 3.39, 1.58],
  [4.36, 0.46, 2.655, -9.816, -0.13, 2.54, -14.51, 44.3, 0.012, 4.58, 2.68],
  [4.62, 0.49, 2.64, -11.08, 0.51, 2.883, -18.3, 45, 0.009, 7.36, 3.39],
  [5, 0.21, 2.45, -12.29, 0, 3.66, -23.46, 41, 0, 10.9, 4.6],
]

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
