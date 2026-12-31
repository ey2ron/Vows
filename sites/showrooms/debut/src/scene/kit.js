import * as T from 'three'
export const V = T.Vector3,
  pi = Math.PI,
  tau = 2 * pi
export const step = (a, b, x) => T.MathUtils.smoothstep(x, a, b)
export const mix = T.MathUtils.lerp
export const tone = (color, roughness = 0.63, metalness = 0, more = {}) =>
  new T.MeshStandardMaterial({ color, roughness, metalness, ...more })
export const basic = (color, more = {}) => new T.MeshBasicMaterial({ color, ...more })
export function add(parent, object, x = 0, y = 0, z = 0) {
  parent.add(object)
  object.position.set(x, y, z)
  return object
}
export function mesh(parent, g, m, ...xyz) {
  const o = add(parent, new T.Mesh(g, m), ...xyz)
  o.receiveShadow = true
  return o
}
export function turn(profile, n = 36) {
  return new T.LatheGeometry(
    profile.map(([x, y]) => new T.Vector2(x, y)),
    n,
  )
}
export function tube(points, r = 0.01, sides = 6, segments = points.length * 2) {
  return new T.TubeGeometry(
    new T.CatmullRomCurve3(points.map((v) => new V(...v))),
    segments,
    r,
    sides,
  )
}
export function patch(cols, rows, sample) {
  const geom = new T.BufferGeometry(),
    pos = [],
    uv = [],
    colors = [],
    indices = []
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const u = i / cols,
        v = j / rows,
        k = j * (cols + 1) + i
      const [x, y, z, color] = sample(u, v)
      pos.push(x, y, z)
      uv.push(u, v)
      if (color) colors.push(...color)
      if (i * j) indices.push(k - cols - 2, k - cols - 1, k, k, k - 1, k - cols - 2)
    }
  const attr = (values) => new T.Float32BufferAttribute(values, 3)
  geom.setAttribute('position', attr(pos))
  geom.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  if (colors.length) geom.setAttribute('color', attr(colors))
  geom.setIndex(indices)
  geom.computeVertexNormals()
  return geom
}
// Group repeated models by geometry, finish and garden bay for frustum culling.
export function batches(parent) {
  const groups = new Map()
  const levels = new Map(),
    clusters = []
  // Instance groups stay together for culling. Keep near geometry across
  // the full depth of a clump, and a small overlap when changing direction.
  function simplify(g, distant, range) {
    levels.set(g, { distant, range })
  }
  function focus(eye) {
    for (const { item, near, distant, range } of clusters) {
      const center = item.boundingSphere.center
      const threshold = range + (item.geometry === near ? 0.7 : 0)
      item.geometry = Math.hypot(eye.z - center.z, eye.y - center.y) > threshold ? distant : near
    }
  }
  const o = new T.Object3D()
  function place(
    g,
    m,
    x,
    y,
    z,
    sx = 1,
    sy = sx,
    sz = sx,
    rx = 0,
    ry = 0,
    rz = 0,
    color = 0xffffff,
  ) {
    const key = g.id + '/' + m.id + '/' + Math.floor(z / (levels.has(g) ? 5 : 9))
    if (!groups.has(key)) groups.set(key, { g, m, entries: [] })
    o.position.set(x, y, z)
    o.rotation.set(rx, ry, rz, 'YXZ')
    o.scale.set(sx, sy, sz)
    o.updateMatrix()
    groups.get(key).entries.push([o.matrix.clone(), new T.Color(color)])
  }
  function flush() {
    for (const { g, m, entries } of groups.values()) {
      const item = new T.InstancedMesh(g, m, entries.length)
      entries.forEach(([mat, col], i) => {
        item.setMatrixAt(i, mat)
        item.setColorAt(i, col)
      })
      item.receiveShadow = true
      if (m.userData.cast) item.castShadow = true
      if (m.userData.depth) item.customDepthMaterial = m.userData.depth
      if (levels.has(g)) {
        item.computeBoundingSphere()
        clusters.push({ item, near: g, ...levels.get(g) })
      }
      parent.add(item)
    }
    groups.clear()
  }
  return { place, flush, simplify, focus, levels }
}
export function randomSequence(n) {
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0
    return n / 4294967296
  }
}
export function surface(w, h = w) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas.getContext('2d')
}
export function colorMap(g) {
  const tex = new T.CanvasTexture(g.canvas || g)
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

export function materials(atlas, details) {
  function swatch(x, y, repeat = 1, source = atlas) {
    const size = source.width / 2
    const ctx = surface(512)
    ctx.drawImage(source, x * size + 3, y * size + 3, size - 6, size - 6, 0, 0, 512, 512)
    const tex = new T.CanvasTexture(ctx.canvas)
    tex.wrapS = tex.wrapT = T.MirroredRepeatWrapping
    tex.repeat.set(repeat, repeat)
    tex.anisotropy = 4
    return tex
  }
  const limestone = swatch(0, 0),
    hedge = swatch(1, 0, 3),
    onyx = swatch(0, 1),
    pile = swatch(1, 1, 2),
    petalSkin = swatch(0, 0, 1, details),
    leafSkin = swatch(1, 0, 1, details),
    patina = swatch(0, 1, 2, details),
    paper = swatch(1, 1, 1, details)
  for (const tex of [limestone, onyx, hedge, leafSkin]) tex.colorSpace = T.SRGBColorSpace
  pile.repeat.set(0.88, 10)
  // Microrelief and oxidation modulate the reflected environment, never the ink.
  const rubbed = { roughnessMap: patina, bumpMap: patina, bumpScale: 0.00021 }

  const rng = randomSequence(453),
    ctx = surface(512)
  function data(size, fn) {
    const c = surface(size),
      p = c.createImageData(size, size)
    for (let i = 0; i < size * size; i++) {
      const a = fn(i % size, Math.floor(i / size))
      p.data.set([a, a, a, 255], i * 4)
    }
    c.putImageData(p, 0, 0)
    const tex = new T.CanvasTexture(c.canvas)
    tex.wrapS = tex.wrapT = T.RepeatWrapping
    return tex
  }
  const weave = data(
    256,
    (x, y) =>
      90 + 50 * rng() + 20 * Math.sin((x * pi) / 2) + 18 * Math.sin((y * pi) / 2 + x * 0.22),
  )
  weave.repeat.set(4, 6)
  ctx.fillStyle = '#777'
  ctx.fillRect(0, 0, 512, 512)
  for (let n = 4; n <= 512; n *= 2) {
    const t = data(n, () => 255 * rng())
    ctx.globalAlpha = n === 512 ? 0.18 : 0.36
    ctx.drawImage(t.image, 0, 0, 512, 512)
    t.dispose()
  }
  const noise = ctx.getImageData(0, 0, 512, 512).data
  const mineral = data(512, (x, y) => {
    const a = noise[4 * (x + y * 512)] - 127
    return 203 + 0.7 * a - 37 * Math.exp(-Math.abs(a + 24) * 0.23) - 23 * rng()
  })
  mineral.anisotropy = 4
  const stone = tone('#ffe6d4', 0.7, 0, {
    map: limestone,
    bumpMap: limestone,
    bumpScale: 0.014,
    side: T.DoubleSide,
  })
  const marble = tone('#fcf5ed', 0.26, 0.09, {
    map: onyx,
    roughnessMap: onyx,
    bumpMap: onyx,
    bumpScale: 0.0012,
  })
  const brass = tone('#e7b468', 0.39, 0.91, { ...rubbed, envMapIntensity: 1.4 })
  const bronze = tone('#785034', 0.6, 0.83, rubbed)
  const limb = tone('#453524', 0.88, 0, { map: mineral })
  const shade = basic(0x120711, {
    map: softShadow(),
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
  })
  const g = surface(128),
    fade = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  ;[
    [0, 1],
    [0.065, 0.69],
    [0.18, 0.28],
    [0.42, 0.088],
    [0.78, 0.019],
    [1, 0],
  ].forEach(([s, v]) => fade.addColorStop(s, 'rgba(255,255,255,' + v + ')'))
  g.fillStyle = fade
  g.fillRect(0, 0, 128, 128)
  const glow = colorMap(g)
  const shadow = (parent, x, y, z, w, h = w) => {
    const o = mesh(parent, new T.PlaneGeometry(w, h), shade, x, y, z)
    o.rotation.x = -pi / 2
    return o
  }
  return {
    limestone,
    petalSkin,
    leafSkin,
    patina,
    paper,
    hedge,
    pile,
    stone,
    marble,
    brass,
    bronze,
    limb,
    glow,
    shadow,
    weave,
    mineral,
  }
}
