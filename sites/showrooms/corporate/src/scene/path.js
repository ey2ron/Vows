import { designs } from '../invitations/designs'
import { PI, cos, sin } from './kit.js'

// Eye, aim, nominal vertical field, minimum portrait width and bank.
// Interpolate angles instead of mixing aim points across changes in scale.
function shot(p, x, y, z, u, v, w, fov, width, bank = 0) {
  const d = Math.hypot(u - x, w - z)
  return [
    p,
    x,
    y,
    z,
    Math.atan2(u - x, z - w),
    Math.atan2(v - y, d),
    fov,
    Math.hypot(d, v - y),
    width,
    bank,
  ]
}
function reading(i) {
  const [x, y, z, angle] = designs[i].mount
  const close = (p, d, offset, up, fov, w) =>
    shot(
      i + 2 + p,
      x + sin(angle + offset) * d,
      y + up,
      z + cos(angle + offset) * d,
      x,
      y + (i === 2 ? 0.018 : 0),
      z,
      fov,
      w,
    )
  return [
    close(-0.145, 1.34, -0.095, 0.187, 39, 0.54),
    close(0, 0.837, 0, 0.061, i === 2 ? 39 : 35, i === 2 ? 0.548 : 0.376),
    close(0.14, 1.21, 0.126, 0.148, 39, 0.49),
  ]
}
const keys = [
  shot(0, -0.069, 1.302, 13.107, 0.033, 1.213, 12.5, 38, 0.407, 0.027),
  shot(0.14, -0.056, 1.306, 13.105, 0.03, 1.267, 12.5, 37, 0.339, 0.014),
  shot(0.294, 0.023, 1.328, 13.09, 0.003, 1.27, 12.5, 37, 0.312),
  shot(0.441, 0.089, 1.365, 13.247, 0, 1.277, 12.5, 37, 0.38, -0.025),
  shot(0.565, 0.1, 1.52, 13.74, 0, 1.285, 12.5, 42, 0.694, -0.013),
  shot(0.69, 0.045, 1.858, 14.025, 0, 1.637, 12.5, 49, 1.36),
  shot(0.81, 0, 2.095, 13.06, 0, 2.55, -7, 51, 13),
  shot(1, 0, 1.69, 11.23, 0, 3.5, -10.85, 51, 14.36),
  shot(1.36, -0.35, 1.83, 10.78, -1, 2.35, -0.7, 49, 6.1),
  shot(1.63, -1.21, 1.68, 10.33, -2.3, 1.43, 8.34, 46, 1.51, -0.022),
  ...reading(0),
  shot(2.33, -0.53, 1.72, 7.91, 0.37, 1.92, -2.6, 53, 6.19),
  shot(2.57, 0.24, 1.68, 6.67, 1.62, 1.97, 1.12, 48, 3.65, 0.012),
  shot(2.71, 0.64, 1.59, 5.5, 1.6, 1.41, 3.48, 43, 1.27),
  ...reading(1),
  shot(3.32, 0.22, 1.81, 2.03, -0.41, 2.53, -8.1, 53, 5.86),
  shot(3.51, -0.45, 1.86, -1.51, -2.64, 1.94, -6.74, 54, 3.19),
  shot(3.688, -1.715, 1.638, -3.829, -4.21, 1.21, -4.66, 49, 1.58),
  ...reading(2),
  shot(4.31, -2.1, 1.49, -3.73, -2.18, 1.49, -6.53, 53, 2.12),
  shot(4.5, 0.057, 1.783, -3.725, 2.39, 1.94, -7.4, 54, 3.51),
  shot(4.694, 2.112, 1.66, -3.897, 4.92, 1.485, -5.36, 48, 1.884),
  ...reading(3),
  shot(5.31, 2.16, 1.637, -4.57, 2.38, 1.83, -8.4, 55, 2.72),
  shot(5.46, 0.76, 2.16, -4.03, 0.086, 4.26, -10.95, 65, 8.85),
  shot(5.58, 0.083, 2.32, -4.07, 0, 4.44, -11, 65, 8.89),
  shot(5.735, 0.025, 2.263, -6.22, 0, 2.064, -8.15, 48, 1.38),
  ...reading(4),
  shot(6.31, -0.754, 2.35, -7.147, 0.093, 2.85, -9.32, 54, 1.94),
  shot(6.52, -1.09, 2.55, -7.8, 2.49, 2.3, -7.64, 61, 3.7),
  shot(6.77, -0.742, 2.71, -7.681, 0.99, 2.63, -2.97, 58, 4.9),
  shot(7, 0, 2.64, -7.316, 0, 2.47, 8.28, 62, 12.3),
]
// Shape-preserving tangents prevent focus distance undershoot at each stop.
function slope(i, j) {
  if (i === 0 || i === keys.length - 1) return 0
  const a = keys[i - 1],
    b = keys[i],
    c = keys[i + 1]
  const left = (b[j] - a[j]) / (b[0] - a[0]),
    right = (c[j] - b[j]) / (c[0] - b[0])
  return left * right <= 0 ? 0 : (2 * left * right) / (left + right)
}
export function sample(p) {
  let i = 0
  while (i < keys.length - 2 && keys[i + 1][0] < p) i++
  const a = keys[i],
    b = keys[i + 1],
    len = b[0] - a[0],
    t = (p - a[0]) / len,
    r = 1 - t
  return a.map(
    (x, j) =>
      x * r * r * (1 + 2 * t) +
      b[j] * t * t * (1 + 2 * r) +
      len * r * t * (r * slope(i, j) - t * slope(i + 1, j)),
  )
}
