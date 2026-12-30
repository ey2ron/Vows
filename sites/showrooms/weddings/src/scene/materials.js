import * as T from 'three'
import { art } from '../invitations/designs'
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
  // An HDR studio environment for the wax and metal. Reflections move with the camera.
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
function surfaces() {
  const g = surface(512),
    grain = g.createImageData(512, 512),
    clouds = g.createImageData(512, 512),
    rng = randomSequence(240)
  const lattice = Float32Array.from({ length: 256 * 256 }, () => rng())
  const noise = (x, y, n) => {
    let X = Math.floor(x),
      Y = Math.floor(y),
      fx = x - X,
      fy = y - Y
    fx *= fx * (3 - 2 * fx)
    fy *= fy * (3 - 2 * fy)
    let at = (a, b) => lattice[((X + a) & (n - 1)) + 256 * ((Y + b) & (n - 1))]
    return (
      (at(0, 0) * (1 - fx) + at(1, 0) * fx) * (1 - fy) + (at(0, 1) * (1 - fx) + at(1, 1) * fx) * fy
    )
  }
  for (let i = 0; i < 512 * 512; i++) {
    let a = (i % 512) / 512,
      b = Math.floor(i / 512) / 512,
      m = 0
    for (let j = 4; j <= 256; j *= 2) m += ((noise(a * j, b * j, j) - 0.5) * 4) / j
    const vein = Math.exp(-Math.abs(m - 0.065) * 56),
      v =
        241 +
        11 * m -
        (17 + 29 * noise(a * 8, b * 8, 8)) * vein -
        8 * Math.exp(-Math.abs(m + 0.035) * 28) +
        6 * rng(),
      grainVal = 75 + 110 * rng()
    clouds.data.set([v, v - 0.55, v - 1, 255], i * 4)
    grain.data.set([grainVal, grainVal, grainVal, 255], i * 4)
  }
  g.putImageData(grain, 0, 0)
  const paper = new T.CanvasTexture(g.canvas)
  paper.wrapS = paper.wrapT = T.RepeatWrapping
  paper.repeat.set(0.84, 0.84)
  // Faint fibres and subtle mottling in the cotton stock.
  for (let j = 0; j < grain.data.length; j += 4) {
    let tone =
      245 +
      (grain.data[j] - 130) * 0.134 +
      4 * (noise((j % 2048) / 32, Math.floor(j / 2048) / 8, 64) - 0.5)
    grain.data.set([tone, tone, tone, 255], j)
  }
  const cotton = surface(512)
  cotton.putImageData(grain, 0, 0)
  const stock = colorMap(cotton)
  stock.wrapS = stock.wrapT = T.RepeatWrapping
  stock.repeat.set(0.84, 0.84)
  let p = surface(512)
  p.putImageData(clouds, 0, 0)
  const stone = colorMap(p)
  stone.wrapS = stone.wrapT = T.RepeatWrapping
  stone.repeat.set(0.37, 0.37)
  // Separate height and gloss maps for impressed wax, silk, gold and organic surfaces.
  function field(fn, n = 1, col = false) {
    let c = surface(512),
      pixels = c.createImageData(512, 512)
    for (let j = 0; j < 512 * 512; j++) {
      const x = (j % 512) / 512,
        y = Math.floor(j / 512) / 512
      const value = fn(x, y)
      if (col) pixels.data.set(value, j * 4)
      else pixels.data.set([value, value, value, 255], j * 4)
    }
    c.putImageData(pixels, 0, 0)
    const map = col ? colorMap(c) : new T.CanvasTexture(c.canvas)
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.repeat.set(n, n)
    return map
  }
  const wax = field((x, y) => {
    const mottled =
      0.49 * noise(x * 128, y * 128, 128) + 0.34 * noise(x * 256, y * 256, 256) + 0.17 * rng()
    const pressed = T.MathUtils.smoothstep(0.31 - Math.hypot(x - 0.5, y - 0.5), 0, 0.043)
    return 128 + (mottled - 0.5) * (36 + 218 * pressed)
  })
  const stain = field(
    (x, y) => {
      const dx = (x - 0.5) * 0.5,
        dy = (0.5 - y) * 0.5,
        r = Math.hypot(dx, dy)
      const shadow = (d) =>
        Math.exp(
          -Math.pow(
            (Math.hypot(dx - d * 0.031 - 0.001, dy - d * 0.009 + 0.001) - 0.057) / 0.0058,
            2,
          ),
        )
      const ring = shadow(-1) + shadow(1)
      const wall = Math.exp(-Math.pow((r - 0.154) / 0.012, 2))
      const pressed = T.MathUtils.smoothstep(0.146 - r, 0, 0.016)
      let v =
        243 -
        81 * wall -
        pressed * (20 + 75 * ring + 16 * (noise(x * 128, y * 128, 128) - 0.5) + 14 * rng())
      return [v, v, v, 255]
    },
    1,
    true,
  )
  const relief = surface(512),
    pixels = relief.createImageData(512, 512)
  const h = wax.image.getContext('2d').getImageData(0, 0, 512, 512).data
  for (let k = 0; k < h.length; k += 4) {
    const dx = ((h[k - 4] || 128) - (h[k + 4] || 128)) * 0.42
    const dy = ((h[k + 2048] || 128) - (h[k - 2048] || 128)) * 0.42
    pixels.data.set([128 + dx, 128 + dy, 249, 255], k)
  }
  relief.putImageData(pixels, 0, 0)
  const normal = new T.CanvasTexture(relief.canvas)
  const gloss = field(
    (x, y) =>
      99 +
      80 * T.MathUtils.smoothstep(0.31 - Math.hypot(x - 0.5, y - 0.5), 0, 0.043) +
      25 * noise(x * 128, y * 128, 128),
  )
  const brushed = field((x, y) => 175 + 38 * noise(x * 4, y * 256, 256) + 30 * rng(), 2.45)
  const weave = field(
    (x, y) => 160 + 24 * Math.sin(x * 402.12386) + 19 * Math.sin(y * 804.2477) + 35 * rng(),
    3.25,
  )
  const petals = field(
    (x, y) => {
      let u = x - 0.5,
        v = 1 - y
      const streak = Math.sin(Math.atan2(u, 0.26 + v) * 94 + noise(x * 16, y * 16, 16) * 1.77)
      const shade = 37 * v + 13 * streak + 17 * rng() + 8 * noise(x * 32, y * 32, 32)
      return [195 + shade, 102 + shade, 136 + shade, 255]
    },
    1,
    true,
  )
  const leaf = field(
    (x, y) => {
      const l = Math.abs(x - 0.5),
        rib = 53 * Math.exp(-l * 112)
      const side = y * 63 - l * (8 + 4 * y) + l * l * 3 + noise(x * 8, y * 8, 8) * 0.35
      const vein = 16 * Math.pow(Math.max(0, Math.cos(side)), 24) * (1 - l)
      const a =
        197 +
        rib +
        vein +
        l * 36 +
        15 * rng() +
        16 * noise(32 * x, 32 * y, 32) +
        18 * noise(x * 8, y * 8, 8)
      return [a + 2, a, a - 5, 255]
    },
    1,
    true,
  )
  return { paper, stone, stock, wax, gloss, brushed, weave, petals, leaf, stain, normal }
}
export function materials() {
  const { stone, paper, stock, wax, gloss, brushed, weave, petals, leaf, stain, normal } =
    surfaces()
  const surface = (color, roughness, metalness = 0, extra = {}) =>
    new T.MeshStandardMaterial({ color, roughness, metalness, ...extra })
  const front = surface(0xf9f8f8, 0.8, 0, {
    map: stock,
    bumpMap: paper,
    bumpScale: 0.00037,
    emissive: 0x282931,
  })
  // Feather the shadow into the paper inside the envelope pocket.
  const lining = front.clone()
  lining.color.set(0xf2dab5)
  lining.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec2 pocket;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\npocket=position.xy;',
      )
    s.fragmentShader =
      'varying vec2 pocket;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
    float u=abs(pocket.x);
    float gap=max(.155-.702*u,.615*u-.008);
    float edge=max(.0,pocket.y-gap);
    diffuseColor.rgb*=.85-.25*exp(-edge*8.);
    `,
      )
  }
  front.lining = lining
  const stoneMat = surface(0xfffaf5, 0.41, 0, {
    map: stone,
    bumpMap: stone,
    bumpScale: 0.0016,
    roughnessMap: stock,
  })
  const mats = [
    null,
    stoneMat,
    surface(0xfffbf5, 0.55, 0, { map: stone, bumpMap: stock, bumpScale: 0.0018 }),
    surface(0xf6cd84, 0.27, 0.92, { roughnessMap: brushed, bumpMap: brushed, bumpScale: 0.000032 }),
    surface(0xf6c479, 0.23, 0.92, { roughnessMap: brushed }),
    null,
    front,
    new T.MeshPhysicalMaterial({
      color: 0xb70711,
      roughness: 0.458,
      map: stain,
      roughnessMap: gloss,
      clearcoat: 0.265,
      clearcoatRoughness: 0.16,
      metalness: 0.09,
      normalMap: normal,
      normalScale: new T.Vector2(0.414, 0.414),
    }),
    surface(0xe52345, 0.47, 0, {
      map: petals,
      bumpMap: petals,
      bumpScale: 0.00038,
      side: T.DoubleSide,
    }),
    surface(0xc50c2f, 0.5, 0, {
      map: petals,
      bumpMap: petals,
      bumpScale: 0.00029,
      side: T.DoubleSide,
    }),
    surface(0xf3b84a, 0.25, 0.92, { emissive: 0x5c380e }),
    surface(0xf3c578, 0.168, 1),
  ]
  mats[3].side = T.DoubleSide
  mats[8].emissive.set(0x470012)
  mats[9].emissive.set(0x3e0511)
  for (let i of [4, 11]) mats[i].emissive.set(0x513306)
  mats.leaf = leaf
  mats.brushed = brushed
  mats.silk = weave
  mats.paper = paper
  return mats
}
export async function stationery(theme, i) {
  const inks = ['#671123', '#253f2a', '#f9e8bf'],
    metal = ['#865d2e', '#455631', '#e1bc79'][i],
    ink = inks[i],
    stock = ['#fffbf2', '#e7ebd9', '#12263e'][i],
    w = 1024,
    h = 1466,
    g = surface(w, h)
  const ill = new Image()
  const artwork = art(theme.id)
    .replace('viewBox=', 'width="1440" height="800" viewBox=')
    .replaceAll('currentColor', metal)
  ill.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(artwork)
  await Promise.all([
    ill.decode(),
    ...['100px Display', 'italic 100px Display', '100px Script', '100px Sans'].map((font) =>
      document.fonts.load(font),
    ),
  ])
  g.fillStyle = stock
  g.fillRect(0, 0, w, h)
  g.strokeStyle = metal
  for (let inset of [38, 51]) {
    g.beginPath()
    g.lineWidth = inset === 38 ? 2.9 : 1.45
    if (i === 1) {
      g.roundRect(inset, inset, w - 2 * inset, h - 2 * inset, [480, 480, 0, 0])
    } else g.rect(inset, inset, w - 2 * inset, h - 2 * inset)
    g.stroke()
  }
  // Keep the lettering inside the part of the paper visible at full bleed.
  const lineWidth = Math.min(852, Math.max(510, (h * 0.87 * innerWidth) / innerHeight))
  function text(t, y, font, tracking = 0, color = ink) {
    g.save()
    g.fillStyle = color
    g.font = font
    g.textAlign = 'center'
    g.letterSpacing = tracking + 'px'
    const measure = g.measureText(t)
    const span = Math.max(
      measure.width,
      measure.actualBoundingBoxLeft * 2,
      measure.actualBoundingBoxRight * 2,
    )
    const scale = Math.min(1, lineWidth / span)
    g.translate(w / 2, y)
    g.scale(scale, scale)
    g.fillText(t, 0, 0)
    g.strokeStyle = color
    g.lineWidth = 1.07
    g.strokeText(t, 0, 0)
    g.restore()
  }
  let offset = i === 1 ? 90 : 0
  text('TOGETHER WITH THEIR FAMILIES', 188 + offset, '27px Sans', 3.6)
  // Rasterize the shared artwork and names once. Each half of the mask has
  // its own transparent margin so moving one cannot sample the other.
  const sheet = surface(1536),
    half = sheet.canvas.width / 2,
    artWidth = 830
  const height = (half * 2 * 393) / artWidth,
    drawWidth = (half * 2 * 708) / artWidth
  sheet.drawImage(ill, half - drawWidth / 2, (half - height) / 2, drawWidth, height)
  let couple = theme.a + ' & ' + theme.b
  if (i === 2) couple = couple.toUpperCase()
  sheet.font = ['147px Script', 'italic 130px Display', '108px Display'][i]
  sheet.textAlign = 'center'
  const metrics = sheet.measureText(couple)
  const span = Math.max(
    metrics.width,
    2 * metrics.actualBoundingBoxLeft,
    2 * metrics.actualBoundingBoxRight,
  )
  const inkHeight = metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent
  const scale = Math.min(1, lineWidth / span)
  const boxWidth = Math.max(span * 1.12, inkHeight * 2.28)
  const baseline = (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2
  sheet.translate(half, half * 1.5)
  sheet.scale((2 * half) / boxWidth, (2 * half) / boxWidth)
  sheet.fillText(couple, 0, baseline)
  sheet.lineWidth = 1.07
  sheet.strokeText(couple, 0, baseline)
  const mask = new T.CanvasTexture(sheet.canvas)
  mask.flipY = false
  mask.anisotropy = 4
  const print = {
    mask,
    ink,
    metal,
    stock,
    art: {
      y: (249 + offset * 0.62 + 196.5) / h,
      width: artWidth / w,
      padding: artWidth / 708,
      limit: 0.74,
      size: [0.403, 0.46, 0.465][i],
    },
    names: {
      y: (835 + offset * 0.29 - baseline * scale) / h,
      width: (boxWidth * scale) / w,
      padding: boxWidth / span,
      limit: 0.84,
      size: Math.min([0.72, 0.74, 0.78][i], (0.152 * span) / inkHeight),
    },
  }
  text('invite you to celebrate their wedding', 944, 'italic 50px Display')
  g.strokeStyle = metal
  g.lineWidth = 2
  g.beginPath()
  g.moveTo(373, 1064)
  g.lineTo(651, 1064)
  g.stroke()
  text(theme.date, 1175, '62px Display')
  text(theme.place.toUpperCase(), 1286, '28px Sans', 5)
  const inked = g.getImageData(0, 0, w, h)
  const fiber = randomSequence(113 + i)
  for (let j = 0; j < inked.data.length; j += 4) {
    const offset = fiber() * 18 - 10
    for (let k = 0; k < 3; k++) inked.data[j + k] += offset
  }
  g.putImageData(inked, 0, 0)
  const texture = colorMap(g)
  return { texture, edge: metal, back: stock, print }
}
