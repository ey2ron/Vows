import * as T from 'three'
import { attachSeal } from './seal.js'
import { flexibleFold } from './fold.js'
import { clearance } from './clearance.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
const q1 = new T.Quaternion(),
  q2 = new T.Quaternion()

function applyPose(o, a, offset = 0, b = offset, t = 0) {
  const lerp = (i) => a[offset + i] * (1 - t) + a[b + i] * t
  o.position.set(lerp(0), lerp(1), lerp(2))
  o.quaternion.slerpQuaternions(q1.fromArray(a, offset + 3), q2.fromArray(a, b + 3), t)
  o.scale.set(lerp(7), lerp(8), lerp(9))
}
export async function unpack() {
  // Keep the exported data reusable across React remounts. The animation
  // tracks and mutable pose objects belong to this scene instance.
  const archive = {
    ...window.chapelAsset,
    items: window.chapelAsset.items.map((item) => ({ ...item })),
  }
  const bytes = Uint8Array.from(atob(archive.data), (c) => c.charCodeAt(0))
  const data = await new Response(
    new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')),
  ).arrayBuffer()
  const read = (Type, [offset, len]) => new Type(data, offset, len)
  // The original opaque drapes are superseded by the live voile surfaces.
  const fabric = new Set(
    archive.items.filter((item) => item.kind === 'veil').map((item) => item.mesh),
  )
  const geom = archive.meshes.map((spec, index) => {
    if (fabric.has(index)) return null
    const pos = Float32Array.from(
      read(Uint16Array, spec.p),
      (v, i) => spec.min[i % 3] + (v * spec.size[i % 3]) / 65535,
    )
    const norm = Float32Array.from(read(Int8Array, spec.n), (n) => n / 127)
    const uv = new Float32Array((pos.length * 2) / 3)
    for (let i = 0, j = 0; i < pos.length; i += 3, j += 2) {
      uv[j] = pos[i] + 0.35 * pos[i + 1]
      uv[j + 1] = pos[i + 1] + pos[i + 2] * 0.84
    }
    const isWax = spec.sets.some((s) => s[0] === 7)
    const isPetal = spec.size[0] < 0.48 && spec.sets.some((s) => s[0] === 8 || s[0] === 9)
    if (isWax || isPetal)
      for (let i = 0, j = 0; i < pos.length; i += 3, j += 2) {
        uv[j] = isWax ? 0.5 + pos[i] * 2 : (pos[i] - spec.min[0]) / spec.size[0]
        uv[j + 1] = isWax ? 0.5 + pos[i + 1] * 2 : (pos[i + 1] - spec.min[1]) / spec.size[1]
      }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.BufferAttribute(pos, 3))
    g.setAttribute('normal', new T.BufferAttribute(norm, 3))
    g.setAttribute('uv', new T.BufferAttribute(uv, 2))
    const mats = [],
      ids = []
    for (const [mat, block] of spec.sets) {
      const set = read(Uint16Array, block)
      g.addGroup(ids.length, set.length, mats.length)
      for (let v of set) ids.push(v)
      mats.push(mat)
    }
    g.setIndex(ids)
    return { g, mats }
  })
  for (const item of archive.items) if (item.anim) item.keys = read(Float32Array, item.anim)
  delete archive.data
  return { ...archive, geom }
}
export function buildChapel(scene, archive, palette) {
  const stage = new T.Group()
  stage.rotation.x = -Math.PI / 2
  scene.add(stage)
  const animated = [],
    stone = new Map(),
    posts = [],
    petalMeshes = []
  const stationary = ['arch', 'ground', 'stone']
  const sway = new T.Group()
  const sealGroup = new T.Group()
  stage.add(sway)
  sway.add(sealGroup)
  const bounds = clearance(archive),
    wax = []
  // Keep the paper, its gold lines and attached wax on one crease.
  const hinge = new T.Group()
  hinge.name = 'Envelope · upper crease'
  hinge.position.set(0, 0.94, 0.026)
  let pocket, flap
  const release = new T.Object3D()
  sway.add(release)
  const releaseMatrix = new T.Matrix4()
  for (const item of archive.items) {
    let { kind, name, mesh, base, keys } = item
    if (kind === 'veil') continue
    const { g, mats } = archive.geom[mesh],
      materials = mats.map((i) => palette[i])
    const m = new T.Mesh(g, materials.length > 1 ? materials : materials[0])
    m.name = name
    applyPose(m, base)
    m.castShadow = true
    m.receiveShadow = true
    if (kind === 'seal') {
      wax.push(m)
      continue
    }
    if (kind === 'ground') bounds.keepGround(g)
    if (kind === 'letter' && (name.includes('top fold') || name.includes('burnished edge'))) {
      if (name.includes('top fold')) flap = m
      m.position.set(0, 0, 0)
      m.quaternion.identity()
      hinge.add(m)
      continue
    }
    if (stationary.includes(kind)) {
      m.updateMatrix()
      for (let j = 0; j < mats.length; j++) {
        let copy = g.clone().applyMatrix4(m.matrix)
        const group = g.groups[j]
        copy.setIndex(
          new T.BufferAttribute(g.index.array.slice(group.start, group.start + group.count), 1),
        )
        copy.clearGroups()
        const mat = materials[j]
        if (!stone.has(mat)) stone.set(mat, [])
        stone.get(mat).push(copy)
      }
      continue
    }
    if (kind === 'letter' && m.material === palette[6]) {
      if (name.includes('insert')) m.material = palette[6].lining
      else if (name.includes('return')) {
        // Thin the hidden back of the side folds to leave a real slot for petals.
        // The outer paper surface remains exactly at z=.013.
        m.geometry = g.clone().scale(1, 1, 0.5).translate(0, 0, 0.0065)
        m.material = palette[6].clone()
        m.material.color.set(name.includes('.001') ? 0xe9e6e2 : 0xedece9)
      } else if (name.includes('lower fold')) {
        m.material = palette[6].clone()
        m.material.color.set(0xf8f4ef)
      }
    }
    if (kind === 'pillar') {
      posts.push(m)
      continue
    }
    if (name.includes('lower fold')) pocket = m
    if (kind === 'burst') {
      petalMeshes.push(g)
      continue
    }
    if (keys) animated.push({ m, keys })
    if (kind === 'letter') sealGroup.add(m)
    else stage.add(m)
  }
  for (const [mat, parts] of stone) {
    const batch = new T.Mesh(mergeGeometries(parts), mat)
    batch.name = mat === palette[1] ? 'Carrara stairs and arch' : 'Architectural inlays'
    batch.castShadow = true
    batch.receiveShadow = true
    stage.add(batch)
    parts.forEach((g) => g.dispose())
  }
  const col = new T.InstancedMesh(posts[0].geometry, posts[0].material, posts.length)
  posts.forEach((p, i) => {
    p.updateMatrix()
    col.setMatrixAt(i, p.matrix)
  })
  col.name = 'Colonnade'
  col.castShadow = col.receiveShadow = true
  stage.add(col)
  pocket.add(hinge)
  const { tip, bend } = flexibleFold(hinge, flap)
  const { stamp, peel } = attachSeal(wax, pocket, tip)
  function update(frame, progress) {
    const phase = (start, end) => T.MathUtils.smootherstep(progress, start, end)
    // Let the envelope fall away while the petals are still spreading.
    const depart = phase(0.448, 0.664)
    // Pass the near end of the aisle before the envelope drops below it.
    const forward = 3.36 * (1 - Math.max(0, 1 - depart / 0.59) ** 2)
    const recoil = phase(0.31, 0.49) - phase(0.49, 0.72)
    sway.position.set(0, 0.16 * recoil, -0.12 * recoil)
    sway.rotation.y = -0.056 * recoil
    sealGroup.position.set(-0.86 * depart, -forward, -4.95 * depart)
    sealGroup.rotation.set(0.11 * depart, 0.23 * depart, -0.19 * depart)
    sealGroup.visible = depart < 0.998
    frame = Math.min(138, frame)
    const q = T.MathUtils.clamp(
      (frame - archive.start) / archive.stride,
      0,
      archive.samples - 1.001,
    )
    const a = Math.floor(q),
      frac = q - a
    for (const { m, keys } of animated) applyPose(m, keys, a * 10, (a + 1) * 10, frac)
    // The tip pulls first. The heavier wax trails the crease through the
    // swing and carries the tip just past its resting angle on release.
    const tension = phase(0.056, 0.207)
    const snap = phase(0.195, 0.303)
    const swing = phase(0.254, 0.492)
    const settle = phase(0.474, 0.602)
    hinge.rotation.x = -(0.048 * tension + 0.256 * snap + 2.052 * swing - 0.145 * settle)
    const flex =
      -0.118 * (tension - snap) +
      0.48 * (phase(0.254, 0.382) - phase(0.382, 0.485)) -
      0.141 * (phase(0.407, 0.498) - phase(0.498, 0.588)) +
      0.039 * (phase(0.523, 0.59) - phase(0.59, 0.674))
    bend(flex)
    peel(progress)
    // The emitter remains registered to the fold while the flap opens.
    release.position.copy(pocket.position)
    release.quaternion.copy(pocket.quaternion)
    release.updateWorldMatrix(true, false)
    releaseMatrix.copy(release.matrixWorld)
    // The shallowest part of the curved flap bounds the space for the burst.
    return -hinge.rotation.x - Math.max(0, flex)
  }
  return { update, petalMeshes, releaseMatrix, bounds, stamp }
}
