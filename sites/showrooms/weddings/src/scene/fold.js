import * as T from 'three'
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js'

// Bend the paper and the four foil lines along the same circular arc.
// The last part stays flat so the wax always sits flush on the tip.
export function flexibleFold(hinge, flap) {
  const tip = new T.Group()
  flap.add(tip)
  const length = 0.76
  const subdivide = new TessellateModifier(0.15, 14)
  const sheets = hinge.children.map((mesh) => {
    mesh.geometry = subdivide.modify(mesh.geometry)
    const { position, normal } = mesh.geometry.attributes
    position.setUsage(T.DynamicDrawUsage)
    normal.setUsage(T.DynamicDrawUsage)
    return { position, normal, rest: position.array.slice(), normals: normal.array.slice() }
  })
  let last = 0
  function bend(angle) {
    if (angle === last) return
    last = angle
    const curvature = angle / length
    const endY = angle ? -Math.sin(angle) / curvature : -length
    const endZ = angle ? (Math.cos(angle) - 1) / curvature : 0
    tip.rotation.x = angle
    tip.position.set(0, endY + length * Math.cos(angle), endZ + length * Math.sin(angle))
    for (const { position, normal, rest, normals } of sheets) {
      for (let i = 0; i < rest.length; i += 3) {
        const y = rest[i + 1],
          z = rest[i + 2]
        const arc = Math.min(-y, length)
        const c = Math.cos(arc * curvature),
          s = Math.sin(arc * curvature)
        const tail = y + arc
        position.array[i + 1] = (angle ? -s / curvature : -arc) + tail * c - z * s
        position.array[i + 2] = (angle ? (c - 1) / curvature : 0) + tail * s + z * c
        normal.array[i + 1] = normals[i + 1] * c - normals[i + 2] * s
        normal.array[i + 2] = normals[i + 1] * s + normals[i + 2] * c
      }
      position.needsUpdate = normal.needsUpdate = true
    }
  }
  return { tip, bend }
}
