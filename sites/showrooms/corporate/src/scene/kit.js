import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { randomSequence, softShadow } from './studio.js'

export const { sin, cos, PI } = Math
export const V = T.Vector3,
  smooth = (a, b, p) => T.MathUtils.smoothstep(p, a, b)
export function ctx(w, h = w) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c.getContext('2d')
}
export function texture(g, color = true, repeat = 1) {
  const m = new T.CanvasTexture(g.canvas ?? g)
  if (color) m.colorSpace = T.SRGBColorSpace
  m.anisotropy = 4
  m.wrapS = m.wrapT = T.RepeatWrapping
  m.repeat.setScalar(repeat)
  return m
}
export const surface = (color, roughness = 0.62, metalness = 0, extra = {}) =>
  new T.MeshStandardMaterial({ color, roughness, metalness, ...extra })
export const basic = (color) => new T.MeshBasicMaterial({ color })
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  parent.add(g)
  g.position.set(x, y, z)
  return g
}
export function mesh(parent, geo, material, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geo, material)
  parent.add(m)
  m.position.set(x, y, z)
  m.castShadow = !material.transparent && !material.isMeshBasicMaterial
  m.receiveShadow = true
  return m
}
export function box(parent, m, x, y, z, w, h, d, r = 0) {
  return mesh(
    parent,
    r ? new RoundedBoxGeometry(w, h, d, 3, r) : new T.BoxGeometry(w, h, d),
    m,
    x,
    y,
    z,
  )
}
export function drum(parent, m, x, y, z, r, h, b = r, n = 56) {
  return mesh(parent, new T.CylinderGeometry(r, b, h, n), m, x, y, z)
}
export function pipe(parent, m, points, r) {
  const path = new T.CatmullRomCurve3(points.map((p) => new V(...p)))
  return mesh(parent, new T.TubeGeometry(path, points.length * 4, r, 8), m)
}
export function kit(scene) {
  const rng = randomSequence(426)
  const g = ctx(512),
    image = g.createImageData(512, 512)
  const noise = Float32Array.from({ length: 65536 }, () => rng() - 0.5)
  function value(x, y) {
    const i = Math.floor(x),
      j = Math.floor(y),
      a = x - i,
      b = y - j
    const at = (k, l) => noise[(k & 255) + 256 * (l & 255)]
    return (
      (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) +
      (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b
    )
  }
  function field(fn, color = true, repeat = 1) {
    for (let j = 0; j < 512 * 512; j++) {
      const f = fn(j % 512, Math.floor(j / 512))
      image.data.set([f, f, f, 255], j * 4)
    }
    g.putImageData(image, 0, 0)
    const target = ctx(512)
    target.drawImage(g.canvas, 0, 0)
    return texture(target, color, repeat)
  }
  const fibres = field((x, y) => 125 + 104 * rng() + 60 * value(x * 0.5, y * 0.5), false)
  const brush = field((x, y) => 132 + 135 * value(x / 18, y) + 20 * rng(), false, 3)
  const wood = field((x, y) => {
    const lane = y + 12 * value(x / 155, y / 150) + 2 * value(x / 40, y / 30)
    return (
      225 +
      17 * value(x / 88, lane / 18) +
      32 * value(x / 110, lane / 3.4) +
      18 * value(x / 44, lane) +
      14 * rng() -
      12 * Math.pow(sin(lane * 0.48), 8)
    )
  })
  const marble = field((x, y) => {
    let f = 0
    for (let size = 128; size > 1; size /= 2) f += value(x / size, y / size) * size
    return (
      231 +
      f * 0.17 -
      33 * Math.exp(-Math.abs(f) * 0.67) -
      10 * Math.exp(-Math.abs(f + 12) * 0.5) +
      17 * rng()
    )
  })
  const woven = field(
    (x, y) => 133 + 40 * sin(x * PI * 0.5) * sin((y + x * 0.3) * PI * 0.5) + 30 * rng(),
    false,
    3,
  )
  const a = {
    oak: surface(0xc8884e, 0.5, 0, { map: wood }),
    walnut: surface(0x865032, 0.5, 0, { map: wood }),
    cloth: surface(0xd8c0a4, 0.93, 0, { bumpMap: woven, bumpScale: 0.001 }),
    brass: surface(0xe5ad5b, 0.29, 0.86, { bumpMap: brush, bumpScale: 0.00024 }),
    silver: surface(0xb8c1c3, 0.28, 0.84, { bumpMap: brush, bumpScale: 0.00027 }),
    stone: surface(0xd6c8bb, 0.38, 0.06, { map: marble }),
    iron: surface(0x383536, 0.37, 0.42),
    teal: surface(0x10575b, 0.46, 0.17),
    glass: surface(0xd2faff, 0.115, 0.09, {
      transparent: true,
      opacity: 0.088,
      depthWrite: false,
      side: T.DoubleSide,
    }),
    edge: surface(0xe4ffff, 0.17, 0.5, { transparent: true, opacity: 0.69, depthWrite: false }),
    frost: surface(0xccfff5, 0.48, 0.14, { transparent: true, opacity: 0.48, depthWrite: false }),
    lamp: basic(new T.Color(4, 2.35, 1)),
    blue: basic(new T.Color(0.4, 1.8, 2.2)),
    fibres,
    woven,
    rng,
  }
  const quad = new T.PlaneGeometry(1, 1)
  const pad = new T.MeshBasicMaterial({
    map: softShadow(),
    color: 0x240d04,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  })
  function shade(parent, x, y, z, w, d) {
    const m = mesh(parent, quad, pad, x, y + 0.001, z)
    m.rotation.x = -PI / 2
    m.scale.set(w, d, 1)
    return m
  }
  // Fixed components share geometry, materials and shadow draws.
  const unit = new T.BoxGeometry(),
    batches = new Map(),
    scratch = new T.Object3D()
  function instance(geo, m, x, y, z, w = 1, h = 1, d = 1, rx = 0, ry = 0, rz = 0, tint = 0xffffff) {
    const key = geo.uuid + m.uuid
    if (!batches.has(key)) batches.set(key, { geo, m, poses: [] })
    scratch.position.set(x, y, z)
    scratch.scale.set(w, h, d)
    scratch.rotation.set(rx, ry, rz)
    scratch.updateMatrix()
    batches.get(key).poses.push([scratch.matrix.clone(), tint])
  }
  function beam(m, ...args) {
    instance(unit, m, ...args)
  }
  function flush() {
    for (const { geo, m, poses } of batches.values()) {
      const inst = new T.InstancedMesh(geo, m, poses.length)
      inst.castShadow = !m.transparent && !m.isMeshBasicMaterial
      inst.receiveShadow = true
      poses.forEach(([matrix, color], i) => {
        inst.setMatrixAt(i, matrix)
        inst.setColorAt(i, new T.Color(color))
      })
      scene.add(inst)
    }
    batches.clear()
  }
  return { ...a, instance, beam, flush, shade }
}
