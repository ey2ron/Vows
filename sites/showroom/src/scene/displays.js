import * as T from 'three'
import { designs } from '../invitations/designs'
import { imprint } from './imprint.js'
import { dressPedestal } from './garden.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// x, finished floor, z and the fixed bearing of each lectern.
export const stations = [
  [-1.06, 0, -0.65, 0.32],
  [0.905, 0.56, -7.53, -0.29],
  [-1.0, 0.85, -11.99, 0.32],
]
export function displays(scene, palette, artwork, shade, wind) {
  const marble = palette[1],
    trim = palette[3]
  const profile = [
    [0.364, 0],
    [0.368, 0.024],
    [0.359, 0.046],
    [0.33, 0.054],
    [0.32, 0.084],
    [0.306, 0.092],
    [0.293, 0.13],
    [0.285, 0.15],
    [0.28, 0.622],
    [0.294, 0.64],
    [0.304, 0.653],
    [0.32, 0.678],
    [0.359, 0.697],
    [0.369, 0.707],
    [0.369, 0.759],
    [0.364, 0.764],
    [0.001, 0.764],
  ]
  const pedestal = new T.LatheGeometry(
    profile.map((v) => new T.Vector2(...v)),
    192,
  )
  const a = pedestal.attributes.position
  for (let i = 0; i < a.count; i++) {
    const z = a.getY(i),
      x = a.getX(i),
      y = a.getZ(i)
    if (z > 0.14 && z < 0.63) {
      const k = 1 - 0.064 * Math.pow(0.5 + 0.5 * Math.cos(24 * Math.atan2(x, y)), 0.65)
      a.setXYZ(i, x * k, z, y * k)
    }
  }
  pedestal.computeVertexNormals()
  function add(parent, geometry, mat, x, y, z) {
    const o = new T.Mesh(geometry, mat)
    parent.add(o)
    o.position.set(x, y, z)
    o.castShadow = o.receiveShadow = true
    return o
  }
  const skirting = new T.TorusGeometry(0.361, 0.006, 8, 108)
  const clamp = new RoundedBoxGeometry(0.538, 0.059, 0.118, 3, 0.012)
  const base = new RoundedBoxGeometry(0.618, 0.014, 0.185, 3, 0.007)
  const body = new RoundedBoxGeometry(1.034, 1.48, 0.018, 3, 0.006)
  const face = new T.PlaneGeometry(1.026, 1.47, 20, 28)
  const pos = face.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i)
    pos.setZ(i, 0.0015 * Math.cos(y * 4.21) * Math.cos(4.2 * x))
  }
  face.computeVertexNormals()
  return artwork.map(({ texture, edge, back, print }, i) => {
    const [x, y, z, angle] = stations[i]
    const station = new T.Group()
    scene.add(station)
    station.name = designs[i].title
    station.position.set(x, y, z)
    station.rotation.y = angle
    add(station, pedestal, marble, 0, 0, 0)
    if (i === 1) dressPedestal(station, palette, wind)
    for (let h of [0.036, 0.71]) add(station, skirting, trim, 0, h, 0).rotation.x = Math.PI / 2
    add(station, base, trim, 0, 0.771, 0)
    add(station, clamp, trim, 0, 0.802, 0)
    shade(x, y + 0.003, z, 1.36, 0.92, 0.49)
    shade(x, y + 0.765, z, 0.68, 0.31, 0.61)
    const pivot = new T.Group()
    pivot.position.set(0, 0.808, 0)
    station.add(pivot)
    const edgeMat = new T.MeshStandardMaterial({
      color: edge,
      metalness: 0.75,
      roughness: 0.29,
      roughnessMap: palette.brushed,
    })
    const mount = add(pivot, body, edgeMat, 0, 0.74, 0)
    const mat = new T.MeshStandardMaterial({
      map: texture,
      roughness: 0.86,
      color: 0xa29b95,
      emissiveMap: texture,
      emissive: 0xfffcf6,
      emissiveIntensity: 0.645,
      bumpMap: palette.paper,
      bumpScale: 0.00036,
    })
    const panel = add(pivot, face, mat, 0, 0.74, 0.011)
    panel.castShadow = false
    const placeInk = imprint(mat, print)
    placeInk(null)
    const reverse = add(
      pivot,
      face,
      new T.MeshStandardMaterial({ color: back, bumpMap: palette.paper, bumpScale: 0.00051 }),
      0,
      0.74,
      -0.011,
    )
    reverse.rotation.y = Math.PI
    mount.userData.index = panel.userData.index = i
    let lift = 0
    return {
      mount,
      panel,
      placeInk,
      update(p, hover, night) {
        // Hinge up from the brass lip as the visitor approaches. The feet never slide.
        const rise = T.MathUtils.smootherstep(p, i + 1.035, i + 1.86)
        if (hover !== null) lift += ((hover === i ? 1 : 0) - lift) * 0.099
        pivot.rotation.x = -1.5 + 1.413 * rise + 0.041 * lift
        mat.emissiveIntensity = 0.575 + 0.63 * night + 0.046 * lift
      },
    }
  })
}
