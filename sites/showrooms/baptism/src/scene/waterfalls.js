// World coordinates of the lip, its height and width, and horizontal
// velocity at the brink. All waterfalls and spray share the same gravity.
export const gravity = 9.81
export const waterfalls = [
  [-2.67, -4.42, 1.08, 1.43, 1.39],
  [-2.85, -13.33, 1.23, 1.22, 1.27],
  [-4.28, -14.54, 1.86, 0.95, 1.09],
  [4.09, -19, 1.09, 0.92, 1.55],
].map(([x, z, height, width, speed], index) => {
  const duration = Math.sqrt((2 * height) / gravity)
  return {
    x,
    z,
    height,
    width,
    speed,
    duration,
    landing: z + speed * duration,
    phase: index * 17.41,
  }
})

export function inPlungePool(x, z, r) {
  return waterfalls.some(
    ({ x: cx, landing, width }) =>
      Math.hypot(Math.max(0, Math.abs(x - cx) - width * 0.46), z - landing) < r + 0.235,
  )
}

// Shared by the rock bed and every ribbon that flows over it.
export const brink = (a, phase) =>
  0.058 * Math.sin(12 * a + phase) + 0.023 * Math.sin(41 * a - phase)
