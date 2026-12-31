import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
export const V = T.Vector3,
  PI = Math.PI
export const smooth = (a, b, v) => T.MathUtils.smoothstep(v, a, b)
export function place(parent, node, x = 0, y = 0, z = 0) {
  parent.add(node)
  node.position.set(x, y, z)
  return node
}
export const group = (root, ...pos) => place(root, new T.Group(), ...pos)
export function mesh(root, geometry, material, ...pos) {
  const o = place(root, new T.Mesh(geometry, material), ...pos)
  o.receiveShadow = o.castShadow = !material.transparent
  return o
}
export const finish = (color, extra = {}) =>
  new T.MeshStandardMaterial({ color, roughness: 0.66, ...extra })
export function grid(nx, ny, sample) {
  const g = new T.PlaneGeometry(1, 1, nx, ny),
    p = g.attributes.position
  const colors = []
  for (let i = 0; i < p.count; i++) {
    const [x, y, z, c] = sample((i % (nx + 1)) / nx, Math.floor(i / (nx + 1)) / ny)
    p.setXYZ(i, x, y, z)
    if (c) colors.push(c.r, c.g, c.b)
  }
  if (colors.length) g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.computeVertexNormals()
  return g
}
export function fuse(group) {
  group.updateWorldMatrix(true, true)
  const buckets = new Map(),
    inv = group.matrixWorld.clone().invert()
  const originals = new Set()
  group.traverse((o) => {
    if (!o.isMesh) return
    if (!buckets.has(o.material)) buckets.set(o.material, [])
    const g = o.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld))
    if (!g.attributes.uv) {
      const p = g.attributes.position,
        uv = []
      for (let i = 0; i < p.count; i++) uv.push(p.getX(i) + p.getZ(i), p.getY(i))
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    }
    buckets.get(o.material).push(g)
    originals.add(o.geometry)
  })
  group.clear()
  for (const [mat, list] of buckets) mesh(group, mergeGeometries(list), mat)
  for (const g of originals) g.dispose()
}
export function batch(root, geometry, material, list, shadow = true) {
  if (!list.length) return
  const o = new T.InstancedMesh(geometry, material, list.length)
  const temp = new T.Object3D()
  list.forEach(([x, y, z, rx, ry, rz, sx, sy = sx, sz = sx, color], i) => {
    temp.position.set(x, y, z)
    temp.rotation.set(rx, ry, rz, 'YXZ')
    temp.scale.set(sx, sy, sz)
    temp.updateMatrix()
    o.setMatrixAt(i, temp.matrix)
    if (color) o.setColorAt(i, color)
  })
  o.castShadow = shadow
  o.receiveShadow = true
  root.add(o)
  return o
}
export function shadow(root, map, x, y, z, w, h, strength) {
  const o = mesh(
    root,
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({
      map,
      color: 0x191704,
      transparent: true,
      opacity: strength,
      depthWrite: false,
    }),
    x,
    y,
    z,
  )
  o.rotation.x = -PI / 2
  return o
}
