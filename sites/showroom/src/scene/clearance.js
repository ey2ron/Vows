import * as T from 'three'
import { stations } from './displays.js'

// The export splits vertices at hard normals. Weld by quantized position
// just for classification, leaving all actual positions and UVs untouched.
export function islands(g) {
  const p = g.attributes.position
  const parent = Int32Array.from({ length: p.count }, (_, i) => i),
    same = new Map()
  function find(i) {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]]
      i = parent[i]
    }
    return i
  }
  for (let i = 0; i < p.count; i++) {
    const key = p.getX(i) + ',' + p.getY(i) + ',' + p.getZ(i)
    if (same.has(key)) parent[i] = same.get(key)
    else same.set(key, i)
  }
  const ids = g.index.array
  for (let j = 0; j < ids.length; j += 3) {
    const k = find(ids[j])
    parent[find(ids[j + 1])] = k
    parent[find(ids[j + 2])] = k
  }
  const bounds = new Map(),
    point = new T.Vector3()
  const parts = Array.from(parent, (_, i) => {
    const k = find(i)
    if (!bounds.has(k)) bounds.set(k, new T.Box3())
    return bounds.get(k).expandByPoint(point.fromBufferAttribute(p, i))
  })
  return parts
}

// Work in world space after the Z-up conversion. The floor, risers and
// supports follow the actual exported meshes, including any future edits.
export function clearance(archive) {
  const solids = [],
    footprints = []
  const extent = (x, y, z, w, h, d) =>
    new T.Box3(new T.Vector3(x - w, y - h, z - d), new T.Vector3(x + w, y + h, z + d))
  for (const item of archive.items) {
    if (!['pillar', 'stone', 'arch'].includes(item.kind)) continue
    const { g } = archive.geom[item.mesh]
    if (!g.boundingBox) g.computeBoundingBox()
    const a = item.base
    const pose = new T.Matrix4().compose(
      new T.Vector3().fromArray(a),
      new T.Quaternion().fromArray(a, 3),
      new T.Vector3().fromArray(a, 7),
    )
    const box = g.boundingBox
      .clone()
      .applyMatrix4(pose)
      .applyMatrix4(new T.Matrix4().makeRotationX(-Math.PI / 2))
    solids.push(box)
    if (item.kind === 'pillar' || item.name.includes('abacus') || item.name.includes('mensa'))
      footprints.push(box)
  }
  for (const [x, y, z] of stations) {
    // Entire swept volume of the tilting paper, from horizontal to upright.
    solids.push(extent(x, y + 1.14, z - 0.67, 1.05, 1.17, 1.1))
    footprints.push(extent(x, y + 0.39, z, 0.376, 0.39, 0.376))
  }
  // Both panels billow forward into the aisle. Leave room for their hems.
  for (const sign of [-1, 1]) solids.push(extent(sign * 3.56, 2.56, -5.61, 2.78, 2.78, 2.59))
  return {
    clear: (x, y, z, w, h, d) => {
      const sweep = extent(x, y, z, w, h, d)
      return sweep.min.y > 0.025 && !solids.some((b) => b.intersectsBox(sweep))
    },
    // Omit a whole fallen petal if it was laid underneath a column or stand.
    keepGround(g) {
      const parts = islands(g),
        keep = new Map()
      for (const b of new Set(parts)) {
        const surface = new T.Box3(
          new T.Vector3(b.min.x, b.min.z, -b.max.y),
          new T.Vector3(b.max.x, b.max.z, -b.min.y),
        )
        keep.set(b, !footprints.some((s) => s.intersectsBox(surface)))
      }
      const index = [],
        old = g.index.array
      for (const group of g.groups) {
        const start = index.length
        for (let i = group.start; i < group.start + group.count; i += 3) {
          if (keep.get(parts[old[i]])) index.push(old[i], old[i + 1], old[i + 2])
        }
        group.start = start
        group.count = index.length - start
      }
      g.setIndex(index)
    },
  }
}
