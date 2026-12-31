import * as T from 'three'

export function randomSequence(n) {
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0
    return n / 4294967296
  }
}
function surface(w, h = w) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas.getContext('2d')
}
function colorMap(g) {
  const tex = new T.CanvasTexture(g.canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}
export function softShadow() {
  const g = surface(128)
  const c = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  c.addColorStop(0, '#fff')
  c.addColorStop(0.49, 'rgba(255,255,255,.40)')
  c.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = c
  g.fillRect(0, 0, 128, 128)
  return colorMap(g)
}
export function studio() {
  // An HDR studio environment for the paper and metal. Reflections move with the camera.
  const w = 512,
    h = 256,
    pix = new Uint16Array(w * h * 4)
  for (let i = 0; i < w * h; i++) {
    let x = (i % w) / w,
      y = Math.floor(i / w) / h
    const strip = (a, b, c, d) => x > a && x < b && y > c && y < d
    const sky = 0.17 + 0.62 * y,
      panel =
        strip(0.04, 0.15, 0.24, 0.79) ||
        strip(0.54, 0.59, 0.34, 0.84) ||
        strip(0.75, 0.84, 0.54, 0.72)
    let v = panel ? 5.6 : sky
    if (
      strip(0.17, 0.29, 0.2, 0.72) ||
      strip(0.45, 0.535, 0.2, 0.72) ||
      strip(0.64, 0.72, 0.15, 0.67) ||
      strip(0.9, 0.99, 0.21, 0.69)
    )
      v = 0.052
    if (strip(0.658, 0.789, 0.564, 0.617)) v = 11.6
    if (strip(0.61, 0.708, 0.29, 0.456)) v = 0.024
    if (y < 0.25) v = 0.42
    if (y > 0.83) v = 1.6
    if (strip(0.299, 0.344, 0.59, 0.69) || strip(0.582, 0.81, 0.74, 0.752)) v = 16
    for (let j = 0; j < 4; j++)
      pix[i * 4 + j] = T.DataUtils.toHalfFloat(j === 3 ? 1 : v * [1, 0.975, 0.945][j])
  }
  let env = new T.DataTexture(pix, w, h, T.RGBAFormat, T.HalfFloatType)
  env.mapping = T.EquirectangularReflectionMapping
  env.needsUpdate = true
  return env
}
