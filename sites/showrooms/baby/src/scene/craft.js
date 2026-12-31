import * as T from 'three'
import { randomSequence } from './studio'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
const V = T.Vector3
export const tau = Math.PI * 2
export function put(parent, obj, x = 0, y = 0, z = 0) {
  parent.add(obj)
  obj.position.set(x, y, z)
  return obj
}
export const group = (p, ...pos) => put(p, new T.Group(), ...pos)
export function mesh(p, g, m, ...pos) {
  const o = put(p, new T.Mesh(g, m), ...pos)
  o.castShadow = !m.transparent
  o.receiveShadow = true
  return o
}
export const std = (color, roughness = 0.77, metalness = 0, params = {}) =>
  new T.MeshStandardMaterial({ color, metalness, roughness, ...params })
export const ball = (p, m, r, ...pos) => mesh(p, new T.SphereGeometry(r, 24, 16), m, ...pos)
export const rod = (p, m, r, h, ...pos) => mesh(p, new T.CylinderGeometry(r, r, h, 24), m, ...pos)
export const ring = (p, m, r, w, ...pos) => mesh(p, new T.TorusGeometry(r, w, 10, 72), m, ...pos)
export function wire(p, m, r, coords) {
  const curve = new T.CatmullRomCurve3(coords.map((pt) => new V(...pt)))
  return mesh(p, new T.TubeGeometry(curve, Math.min(100, coords.length * 5), r, 6), m)
}
// Collapse repeated details in each rigid assembly before animation.
export function batch(g) {
  const sets = new Map()
  for (const child of g.children)
    if (child.isMesh && !child.material.transparent) {
      const arr = sets.get(child.material) ?? []
      sets.set(child.material, arr)
      arr.push(child)
    }
  for (const [m, arr] of sets) {
    if (arr.length < 2) continue
    const parts = arr.map((o) => {
      o.updateMatrix()
      const part = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(
        o.matrix,
      )
      o.removeFromParent()
      o.geometry.dispose()
      return part
    })
    mesh(g, mergeGeometries(parts), m)
    parts.forEach((q) => q.dispose())
  }
}
function cloth(knit = false) {
  const g = document.createElement('canvas')
  g.width = g.height = 512
  const c = g.getContext('2d'),
    random = randomSequence(63)
  c.fillStyle = knit ? '#766148' : '#eeeeee'
  c.fillRect(0, 0, 512, 512)
  if (knit) {
    c.lineCap = 'round'
    for (let j = -1; j < 17; j++)
      for (let i = 0; i <= 16; i++)
        for (let d of [-1, 1]) {
          for (let k = 0; k < 9; k++) {
            c.strokeStyle = 'hsl(34 18% ' + (49 + k * 6) + '%)'
            c.lineWidth = 16 - k * 1.72
            const x = i * 32,
              y = j * 32
            c.beginPath()
            c.moveTo(x + d * 3, y + 32 - k * 0.4)
            c.quadraticCurveTo(x + d * 10, y + 19 - k * 0.4, x + d * 12, y + 4 - k * 0.4)
            c.stroke()
          }
        }
  }
  const data = c.getImageData(0, 0, 512, 512)
  for (let i = 0; i < 512 * 512; i++) {
    const bias = (random() - 0.5) * 70 + 9 * Math.sin(Math.floor(i / 512) * 2)
    for (let k = 0; k < 3; k++) data.data[i * 4 + k] += bias
  }
  c.putImageData(data, 0, 0)
  const map = new T.CanvasTexture(g)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 4
  return map
}
export function materials(model) {
  const grain = cloth(),
    knit = cloth(true)
  const gold = std(0xf4c070, 0.285, 0.92, {
    bumpMap: grain,
    bumpScale: 0.0014,
    roughnessMap: grain,
  })
  const antique = std(0xb5722f, 0.36, 0.85, { bumpMap: grain, bumpScale: 0.001 })
  const green = std(0x243825, 0.44, 0.26, { bumpMap: grain, bumpScale: 0.0089 })
  const yarn = (color) => std(color, 0.92, 0, { map: knit, bumpMap: knit, bumpScale: 0.003 })
  const slots = {
    Honey: yarn(0xbf936b),
    Oat: yarn(0xffdb9e),
    Espresso: std(0x392017),
    Blush: yarn(0xd99675),
    Button: std(0x20100a, 0.23),
    Silk: yarn(0xffe6bc),
    Moon: std(0xecb05a, 0.32, 0.86, {
      map: grain,
      bumpMap: grain,
      bumpScale: 0.017,
      roughnessMap: grain,
    }),
    Catchlight: new T.MeshBasicMaterial({ color: 0xfff8ea }),
  }
  model.traverse((o) => {
    if (o.material) {
      const old = o.material
      o.material = slots[old.name]
      old.dispose()
      o.castShadow = o.receiveShadow = true
    }
  })
  return {
    gold,
    antique,
    green,
    grain,
    knit,
    rope: std(0xe3be7c, 0.51, 0.26),
    moon: model.getObjectByName('Crescent'),
    bear: model.getObjectByName('Teddy'),
  }
}
export function star(p, m, r, x, y, z) {
  const pts = [],
    uv = []
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5,
      b = ((i + 1) * Math.PI) / 5
    const point = (a, s) => [Math.sin(a) * s, Math.cos(a) * s, 0]
    for (let d of [-1, 1]) {
      const pair = [point(a, i % 2 ? 0.46 : 1), point(b, i % 2 ? 1 : 0.46)]
      if (d > 0) pair.reverse()
      for (const [u, v, w] of [[0, 0, 0.285 * d], ...pair]) {
        pts.push(u * r, v * r, w * r)
        uv.push(u * 0.5 + 0.5, v * 0.5 + 0.5)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.computeVertexNormals()
  return mesh(p, geo, m, x, y, z)
}
export function mobile(scene, { gold, antique, green, rope, moon, bear }) {
  const hub = group(scene, -1.35, 6.6, 0)
  rod(hub, rope, 0.024, 3, 0, 2, 0)
  const disc = (r, h, z, m, parent = hub) => {
    const o = mesh(parent, new T.CylinderGeometry(r, r, h, 96), m, 0, 0, z)
    o.rotation.x = Math.PI / 2
  }
  disc(0.757, 0.355, 0, green)
  for (const [r, w, z, m] of [
    [0.74, 0.035, 0.171, gold],
    [0.74, 0.033, -0.17, antique],
    [0.685, 0.009, 0.18, gold],
    [0.562, 0.007, 0.18, gold],
    [0.27, 0.012, 0.18, antique],
    [0.205, 0.019, 0.208, gold],
  ])
    ring(hub, m, r, w, 0, 0, z)
  for (let i = 0; i < 60; i++) {
    let a = (tau * i) / 60,
      x = Math.sin(a) * 0.62,
      y = Math.cos(a) * 0.62
    if (i % 5 === 0) star(hub, gold, 0.046, x, y, 0.181).rotation.z = -a
    else ball(hub, gold, 0.009, x, y, 0.182)
  }
  disc(0.204, 0.058, 0.205, antique)
  disc(0.167, 0.032, 0.244, gold)
  disc(0.111, 0.035, 0.274, green)
  disc(0.074, 0.362, 0.43, antique)
  for (const z of [0.317, 0.365, 0.531, 0.576]) ring(hub, gold, 0.083, 0.014, 0, 0, z)
  const key = group(hub, 0, 0, 0.64)
  // The key is pierced all the way through, with a rolled bevel and a fine chased rim.
  const outline = new T.Shape()
  outline.moveTo(0, 0.077)
  outline.bezierCurveTo(0.107, 0.077, 0.143, 0.228, 0.295, 0.228)
  outline.bezierCurveTo(0.599, 0.228, 0.599, -0.228, 0.295, -0.228)
  outline.bezierCurveTo(0.143, -0.228, 0.107, -0.077, 0, -0.077)
  outline.bezierCurveTo(-0.107, -0.077, -0.143, -0.228, -0.295, -0.228)
  outline.bezierCurveTo(-0.599, -0.228, -0.599, 0.228, -0.295, 0.228)
  outline.bezierCurveTo(-0.143, 0.228, -0.107, 0.077, 0, 0.077)
  for (const d of [-1, 1]) {
    const hole = new T.Path()
    hole.absellipse(d * 0.32, 0, 0.123, 0.136, 0, tau, false)
    outline.holes.push(hole)
    const inset = ring(key, antique, 0.16, 0.004, d * 0.32, 0, 0.056)
    inset.scale.y = 1.08
  }
  mesh(
    key,
    new T.ExtrudeGeometry(outline, {
      depth: 0.071,
      bevelSize: 0.021,
      bevelThickness: 0.021,
      bevelSegments: 5,
      curveSegments: 36,
    }),
    gold,
    0,
    0,
    -0.036,
  )
  disc(0.112, 0.045, 0.052, antique, key)
  disc(0.09, 0.02, 0.078, green, key)
  ring(key, gold, 0.091, 0.008, 0, 0, 0.089)
  star(key, gold, 0.073, 0, 0, 0.091)
  batch(key)
  const cradle = group(hub, 0, -0.58, 0)
  put(cradle, moon, 0, -2.37, 0)
  put(cradle, bear, 0.069, -3.765, 0.117)
  bear.rotation.y = 0.39
  bear.scale.setScalar(1.187)
  // Two tied cords swing in the same local frame as their load.
  for (const x of [-0.41, 0.104]) {
    const len = 2.37 - Math.sqrt(1.55 ** 2 - x * x) + 0.026
    rod(cradle, rope, 0.014, len, x, -len * 0.5, 0)
    ring(cradle, gold, 0.038, 0.01, x, -len + 0.025, 0)
    ball(cradle, gold, 0.033, x, -0.037, 0)
  }
  batch(hub)
  return (p, t) => {
    const turn = T.MathUtils.smoothstep(p, 0, 0.385)
    key.rotation.z =
      0.205 -
      tau * (turn - 0.023 * Math.sin(turn * tau * 4)) +
      0.14 * Math.sin(Math.max(0, p - 0.385) * 36) * Math.exp(-Math.max(0, p - 0.385) * 14)
    const start = T.MathUtils.smoothstep(p, 0.18, 0.55)
    cradle.rotation.z =
      start *
      (0.068 * Math.sin((p - 0.32) * 10) * (1 - T.MathUtils.smoothstep(p, 0.58, 1)) +
        0.026 * Math.sin(1.1 * t))
    cradle.rotation.y = start * 0.07 * Math.sin(t * 0.87)
  }
}
