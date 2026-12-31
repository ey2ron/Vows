import * as T from 'three'
import { designs } from '../invitations/designs'
import { mesh, put, group, batch, star, rod, ring, ball, std } from './craft'
import { print } from './print'
export function displays(scene, m, photo, { shade, reserve }) {
  const { gold, antique, bear, knit } = m
  return designs.map((d, index) => {
    const { x, y, z, paper } = d
    const parent = group(scene, x, y, z)
    parent.rotation.y = -Math.sign(x) * 0.096
    const mount = group(parent)
    const leaves = []
    const stock = std(paper, 0.9, 0, { bumpMap: m.grain, bumpScale: 0.002 })
    const page = print(d, photo)
    const panel = mesh(mount, new T.PlaneGeometry(1, 1.45), page.mat, 0, 0, 0.021)
    panel.userData.index = index
    const backing = mesh(mount, new T.BoxGeometry(1, 1.45, 0.038), stock)
    const rest = y - 0.725
    reserve(x, z, index === 1 ? 0.99 : 0.71)
    shade(parent, 0, 0.002 - y, 0, 2.23, 1.7, 0.72)
    if (index === 1) {
      // The folded paper sits on the back of the star. Rotate about the
      // suspension axis, then open both leaves around the central crease.
      const face = star(mount, gold, 0.98, 0, 0, -0.313)
      face.rotation.y = Math.PI
      face.userData.index = index
      const axis = group(parent, 0, 0, -0.313)
      axis.add(mount)
      mount.position.z = 0.313
      for (const side of [-1, 1]) {
        const pivot = group(mount, 0, 0, 0.021)
        const geo = new T.PlaneGeometry(0.5, 1.45)
        const uv = geo.attributes.uv
        for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 0.5 + (side === 1 ? 0.5 : 0))
        const half = mesh(pivot, geo, page.mat, side * 0.25, 0, 0)
        half.userData.index = index
        mesh(pivot, new T.BoxGeometry(0.498, 1.45, 0.038), stock, side * 0.25, 0, -0.021)
        leaves.push({ side, pivot })
      }
      rod(parent, m.rope, 0.013, 7.12, 0, 4.5, -0.313)
      ring(parent, gold, 0.062, 0.013, 0, 1.014, -0.313)
      // A gilded spine joins the fold to the solid centre of the star.
      rod(mount, gold, 0.027, 1.44, 0, 0, -0.044)
      mesh(mount, new T.CylinderGeometry(0.08, 0.08, 0.05, 12), antique, 0, 0, -0.042).rotation.x =
        Math.PI / 2
      const hinge = mesh(
        mount,
        new T.PlaneGeometry(0.01, 1.44),
        new T.MeshBasicMaterial({ color: 0x101810, transparent: true, opacity: 0.25 }),
        0,
        0,
        0.023,
      )
      hinge.userData.index = index
      mount.userData.crease = hinge
    } else {
      const foot = group(parent, 0, -y, 0)
      const cotton = std(index === 3 ? 0xc07d51 : 0xfce3be, 0.94, 0, {
        map: knit,
        bumpMap: knit,
        bumpScale: 0.002,
      })
      rod(foot, index === 0 ? antique : cotton, 0.684, rest, 0, rest / 2, 0)
      for (const b of [0.056, rest - 0.039])
        ring(foot, gold, 0.683, 0.018, 0, b, 0).rotation.x = Math.PI / 2
      if (index === 0)
        for (let j = 0; j < 44; j++) {
          const a = (j * Math.PI) / 22
          rod(foot, gold, 0.012, rest - 0.12, 0.68 * Math.sin(a), rest * 0.49, 0.68 * Math.cos(a))
        }
      mesh(foot, new T.BoxGeometry(1.052, 0.054, 0.16), gold, 0, rest + 0.007, 0)
      for (let a of [-1, 1]) ball(foot, gold, 0.038, 0.496 * a, rest + 0.023, 0.053)
      batch(foot)
      if (index === 3)
        for (const side of [-1, 1]) {
          // The soles sit 19 mm below the seat in the source mesh.
          // Tilt the toy back until the seat and both paws share the floor.
          const s = side === 1 ? 0.716 : 0.78
          const teddy = bear.clone()
          teddy.position.set(0, 0, 0)
          teddy.rotation.set(-0.05, -side * 0.31, 0, 'YXZ')
          teddy.scale.setScalar(s)
          const bottom = new T.Box3().setFromObject(teddy, true).min.y
          const offset = side * 1.07
          put(parent, teddy, offset, -y - bottom, 0.29)
          const center = parent.localToWorld(teddy.position.clone())
          reserve(center.x, center.z, 0.6 * s)
          shade(parent, offset, 0.003 - y, 0.36, 1.19, 0.94, 0.93)
          for (const paw of [-1, 1]) {
            const point = new T.Vector3(0.269 * paw, 0.158, 0.381)
              .applyQuaternion(teddy.quaternion)
              .multiplyScalar(s)
            shade(parent, offset + point.x, 0.003 - y, 0.29 + point.z, 0.52 * s, 0.42 * s, 0.9)
          }
        }
      if (index === 4)
        for (let j = 0; j < 11; j++) {
          const a = j * 0.38 - 1.9
          star(
            foot,
            gold,
            0.06,
            0.69 * Math.sin(a),
            0.29 + 0.097 * Math.sin(j),
            0.69 * Math.cos(a),
          ).rotation.y = a
        }
    }
    return {
      panel,
      page,
      mount,
      update(p, zoom, hover) {
        if (index === 1) {
          mount.parent.rotation.y = Math.PI * (1 - T.MathUtils.smoothstep(p, 2.38, 2.82))
          const fold = 1 - T.MathUtils.smoothstep(p, 2.59, 2.91)
          panel.visible = backing.visible = mount.userData.crease.visible = fold === 0
          for (const { pivot, side } of leaves) {
            pivot.visible = fold > 0
            pivot.rotation.y = -side * fold * 1.49
          }
          mount.userData.crease.material.opacity = 0.25 * (1 - zoom)
        }
        page.light.value = 2.8 * (p - index - 2) + zoom * 2.6 + hover
        page.fit.value = 1
      },
    }
  })
}
