import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { designs } from '../invitations/designs'
import { group, mesh, finish, shadow, smooth, fuse, grid } from './forms'
import { print, vellum } from './print'
export function stands(root, photo, shade, dove) {
  const brass = finish(0xe7b963, { metalness: 0.91, roughness: 0.2 })
  const white = finish(0xfff7e4, { roughness: 0.32 })
  const black = finish(0x412c14)
  dove.traverse((o) => {
    if (o.isMesh) {
      o.material = o.name.startsWith('Eye') ? black : o.name.startsWith('Beak') ? brass : white
      o.castShadow = true
    }
  })
  const wings = ['Left', 'Right'].map((s) => dove.getObjectByName('Wing' + s))
  for (const wing of wings) fuse(wing)
  // Merge only the fixed portions of the porcelain bird.
  wings.forEach((w) => dove.remove(w))
  fuse(dove)
  dove.add(...wings)
  return designs.map((d, index) => {
    const base = group(root, d.x, 0.156, d.z)
    base.rotation.y = d.yaw
    const foot = group(base)
    const box = (x, y, z, w, h, l) =>
      mesh(foot, new RoundedBoxGeometry(w, h, l, 2, 0.008), brass, x, y, z)
    for (const sign of [-1, 1]) {
      box(sign * 0.26, 0.014, 0, 0.031, 0.028, 0.272)
      box(sign * 0.26, 0.045, 0.072, 0.024, 0.083, 0.026)
    }
    box(0, 0.041, 0.048, 0.64, 0.032, 0.059)
    fuse(foot)
    shadow(base, shade, 0, 0.002, 0.024, 1.16, 0.51, 0.85)
    const mount = group(base, 0, 0.061, 0.029)
    for (const sign of [-1, 1])
      mesh(
        mount,
        new RoundedBoxGeometry(0.02, 0.31, 0.02, 2, 0.007),
        brass,
        sign * 0.26,
        0.14,
        -0.022,
      )
    const page = print(d, photo)
    const panel = mesh(mount, new T.PlaneGeometry(0.7, 1.015), page.mat, 0, 0.5075, 0.012)
    panel.castShadow = false
    panel.userData.index = index
    const stock = finish(
      d.paper,
      index === 2 ? { transparent: true, opacity: 0.38, roughness: 0.21, depthWrite: false } : {},
    )
    const body = mesh(
      mount,
      new RoundedBoxGeometry(0.702, 1.016, 0.022, 2, 0.004),
      stock,
      0,
      0.5075,
      0,
    )
    body.userData.index = index
    if (index === 2) {
      panel.renderOrder = 3
      body.renderOrder = 2
    }
    let hinge
    if (index === 1) {
      hinge = group(mount, -0.351, 0.5075, 0.018)
      const veil = mesh(
        hinge,
        grid(30, 5, (u, v) => [
          (u - 0.5) * 0.699,
          (0.5 - v) * 1.012,
          0.041 * Math.sin(u * Math.PI) * (0.64 + 0.36 * v),
        ]),
        finish(0xffffff, {
          map: vellum(photo),
          side: T.DoubleSide,
          transparent: true,
          opacity: 0.51,
          depthWrite: false,
        }),
        0.35,
      )
      veil.userData.index = index
      mesh(hinge, new T.BoxGeometry(0.003, 1.012, 0.003), brass, 0.69)
    }
    if (index === 3) {
      base.add(dove)
      dove.position.set(0.591, 0.001, 0.112)
      dove.rotation.y = 0.48
      dove.scale.setScalar(0.94)
      shadow(base, shade, 0.6, 0.001, 0.09, 0.54, 0.32, 0.85)
    }
    return {
      mount,
      panel,
      page,
      update(p, t, zoom, hover) {
        const a = p - index - 2
        const rest = smooth(-0.96, -0.23, a) * (1 - smooth(0.36, 0.92, a))
        mount.rotation.x =
          -0.117 -
          1.449 *
            (1 -
              Math.max(
                rest,
                index === 0 ? smooth(0.621, 0.922, p) * (1 - smooth(0.36, 0.92, a)) : 0,
              ))
        if (hinge) {
          hinge.rotation.y = -smooth(-0.62, -0.072, a) * 2.808
          hinge.visible = zoom < 0.72
        }
        if (index === 3)
          wings.forEach((o, i) => {
            const spread = smooth(-0.69, -0.055, a)
            o.rotation.set(
              (i ? 1 : -1) * (0.04 - 0.33 * spread),
              (i ? -1 : 1) * (0.23 * spread),
              -0.58 + spread * 0.82,
              'YXZ',
            )
          })
        const beam =
          index === 0 ? 2.6 * (1 - smooth(0.76, 0.91, p)) - 2.6 * a * (1 - smooth(1.01, 1.5, p)) : 0
        page.light.value =
          2.6 * a + zoom * 3 + hover + beam + (index === 2 ? t * 0.93 : 0.26 * Math.sin(t))
        page.zoom.value = zoom
        page.fit.value = 1
      },
    }
  })
}
