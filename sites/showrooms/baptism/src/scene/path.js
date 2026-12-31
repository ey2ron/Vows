import * as T from 'three'
import { designs } from '../invitations/designs'
import { smooth, V } from './forms'

// Eye, target, vertical angle, focus and minimum portrait width. The lens
// clears each stand above its shoulder before descending to the next stone.
const keys = [
  [0.51, -0.3, 0.279, 4.01, -0.31, 0.032, 3.25, 31, 0.799, 0.477],
  [0.61, -0.29, 0.395, 4.284, -0.31, 0.046, 3.25, 32, 1.098, 0.64],
  [0.77, -0.4, 1.19, 5.09, -0.21, 0.23, 2.18, 40, 3.06, 1.84],
  [1, 0.09, 1.831, 5.22, -0.768, 1.012, -3.21, 39, 5.3, 2.59],
  [1.42, -0.44, 1.44, 4.06, -0.42, 0.643, -0.33, 39, 4.42, 1.92],
  ...designs.flatMap(({ x, z, yaw }, i) => {
    const next = designs[i + 1],
      s = i + 2,
      side = next ? Math.sign(next.x - x) : 1
    const eye = x + Math.sin(yaw) * 2.26
    return [
      [s - 0.157, eye + 0.04 * side, 1.12, z + 2.77, x, 0.7, z, 35, 2.8, 1.19],
      [
        s,
        eye,
        i === 1 ? 1.144 : 1.025,
        z + (i === 1 ? 2.456 : 2.26),
        x,
        i === 1 ? 0.675 : 0.726,
        z,
        i === 1 ? 36 : 34,
        i === 1 ? 2.52 : 2.29,
        i === 1 ? 1.19 : 0.99,
      ],
      [
        s + 0.15,
        eye + 0.13 * side,
        1.22,
        z + 1.91,
        x + 0.18 * side,
        0.77,
        z - 0.39,
        40,
        2.25,
        1.22,
      ],
      [
        s + 0.398,
        x + 0.59 * side,
        1.64,
        z + 0.565,
        next?.x ?? 1.25,
        i === 3 ? 1.92 : 0.69,
        z - 4.75,
        47,
        5.3,
        2.5,
      ],
      ...(next
        ? [
            [
              s + 0.615,
              next.x - (0.44 + Math.abs(next.x - x) * 0.124) * side,
              1.38,
              z - 1.025,
              next.x,
              i === 3 ? 1.16 : 0.72,
              next.z,
              43,
              4.92,
              1.92,
            ],
          ]
        : []),
    ]
  }),
  [designs.length + 1.67, 1.72, 1.54, -24.94, 0.92, 1, -33, 47, 7, 3.7],
  [designs.length + 2, 1.21, 1.1, -27.3, 0.16, 0.56, -35.3, 44, 8.2, 3.8],
]
const frames = keys.map(([p, x, y, z, a, b, c, f, d, w]) => [
  p,
  x,
  y,
  z,
  Math.atan2(a - x, z - c),
  Math.atan2(b - y, Math.hypot(a - x, z - c)),
  f,
  d,
  w,
])
function sample(p) {
  let i = 0
  while (i < frames.length - 2 && frames[i + 1][0] < p) i++
  const a = frames[i],
    b = frames[i + 1],
    prev = frames[i - 1] ?? a,
    next = frames[i + 2] ?? b
  const dt = b[0] - a[0],
    f = (p - a[0]) / dt
  return a.map((v, k) => {
    const m = ((b[k] - prev[k]) * dt) / (b[0] - prev[0]),
      n = ((next[k] - v) * dt) / (next[0] - a[0])
    return v + (b[k] - v) * (3 - 2 * f) * f * f + f * (1 - f) * (m * (1 - f) - n * f)
  })
}
const focus = new V(),
  eye = new V()
export function frame(camera, p, macroFocus, mx, my) {
  const [, x, y, z, yaw, pitch, angle, distance, w] = sample(Math.max(0.51, p))
  const read = smooth(1.4, 1.88, p) * (1 - smooth(0.04, 0.33, Math.abs(p - Math.round(p))))
  const drift = 0.046 * (1 - 0.94 * read)
  const portrait = 1 - smooth(0.52, 1, camera.aspect)
  const cascade = portrait * (1 - smooth(0.02, 0.37, Math.abs(p - 4)))
  const dove = portrait * (1 - smooth(0.02, 0.37, Math.abs(p - 5)))
  const reveal = portrait * (1 - smooth(0.01, 0.376, Math.abs(p - 1)))
  eye.set(x + mx * drift + 0.024 * reveal, y - my * drift + 0.175 * reveal, z - 0.37 * reveal)
  focus.set(
    x + Math.sin(yaw) * distance,
    y + Math.tan(pitch) * distance,
    z - Math.cos(yaw) * distance,
  )
  focus.x += 0.178 * dove + 0.018 * reveal - 0.092 * cascade
  let fov = angle,
    d = distance,
    width = w + 0.41 * dove + 0.11 * reveal + 0.23 * cascade
  if (p < 0.61) {
    const follow = smooth(0.092, 0.552, p),
      blend = smooth(0.5, 0.585, p)
    const center = macroFocus.clone()
    center.y -= 0.012
    const macro = center
      .clone()
      .add(
        new V(
          0.067 - 0.057 * follow + mx * 0.01,
          0.133 + 0.115 * follow - my * 0.01,
          0.448 + 0.312 * follow,
        ),
      )
    eye.lerp(macro, 1 - blend)
    focus.lerp(center, 1 - blend)
    d = T.MathUtils.lerp(eye.distanceTo(focus), distance, blend)
    fov = T.MathUtils.lerp(22 + follow * 9, angle, blend)
    width = T.MathUtils.lerp(0.18 + 0.3 * follow, width, blend)
  }
  camera.position.copy(eye)
  camera.lookAt(focus)
  camera.rotateZ(0.313 * (1 - smooth(0.163, 0.415, p)))
  camera.fov = Math.min(
    89,
    Math.max(fov, (2 * Math.atan(width / (2 * d * camera.aspect)) * 180) / Math.PI),
  )
  return { d, read }
}
