import * as T from 'three'
import { randomSequence } from './materials.js'
const TAU = 2 * Math.PI
export function atmosphere(scene, flower, soft, palette, releaseMatrix, bounds) {
  const rng = randomSequence(257)
  const vertex = new T.Vector3()
  function reach(g) {
    // A radius about the actual spin axis also bounds an off-center mesh.
    const pos = g.attributes.position
    let r = 0
    for (let i = 0; i < pos.count; i++)
      r = Math.max(r, vertex.fromBufferAttribute(pos, i).lengthSq())
    return Math.sqrt(r)
  }
  // Petals rise through the opening between the insert and the front fold.
  // Their positions depend on the camera timeline, so a reverse scroll retraces the motion.
  const spill = new T.Group()
  scene.add(spill)
  spill.matrixAutoUpdate = false
  const ease = (x, a, b) => T.MathUtils.smootherstep(x, a, b)
  const stream = randomSequence(1209)
  const origins = [
    -0.13, 0.26, -0.42, 0.09, -0.24, 0.41, -0.078, 0.165, -0.31, 0.055, -0.49, 0.34, -0.16, 0.27,
    -0.34,
  ]
  // A short impulse followed by air resistance, shared by petals and foil.
  // Start inside the pocket as the flap lifts. The petals clear the lip
  // during the swing, while the seal is still moving up.
  const burst = 0.354
  const glowStart = burst - 0.04
  const impulse = (s) => 1 - (1 - s) ** 5
  const release = Array.from({ length: 42 }, (_, i) => {
    const g = flower[(i * 7) % flower.length]
    g.computeBoundingBox()
    const m = new T.Mesh(g, palette[i % 3 ? 8 : 9])
    spill.add(m)
    m.receiveShadow = true
    m.castShadow = true
    const near = i % 6 === 2
    const dir = (near ? Math.floor(i / 6) : i) % 2 ? 1 : -1
    const high = i % 5 === 1 && !near
    return {
      m,
      dir,
      near,
      radius: reach(g),
      when: burst + stream() * 0.028,
      a: stream() * 6,
      span: 0.39 + stream() * 0.15,
      depth: near ? 5.55 : 1.55 + stream() * 3.05,
      width: (near ? 0.273 : 0.12 + 0.124 * stream()) / (g.boundingBox.max.x - g.boundingBox.min.x),
      lift: near ? 0.94 + stream() * 0.68 : high ? 2.4 + stream() : 0.67 + 2.24 * stream(),
      x: origins[i % origins.length] + (stream() - 0.5) * 0.024,
      swing: high ? 0.28 * stream() : 0.94 + stream() * 2.11,
    }
  })
  // Lay the light directly on the lining, behind the folds and rising petals.
  const glow = new T.Mesh(
    new T.PlaneGeometry(2.96, 1.27),
    new T.MeshBasicMaterial({
      color: 0xffb451,
      map: soft,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  glow.position.set(0, 0.273, 0.0055)
  spill.add(glow)

  // Foil catches the light at different angles in the wake of the petals.
  const flecks = new T.InstancedMesh(new T.OctahedronGeometry(1), palette[4], 132)
  flecks.frustumCulled = false
  spill.add(flecks)
  const fleck = new T.Object3D()
  const dustPaths = Array.from({ length: flecks.count }, (_, i) => ({
    offset: burst + stream() * 0.048,
    angle: stream() * TAU,
    spread: (i % 2 ? 1 : -1) * (1.4 + stream() * 3.6),
    height: 0.78 + stream() * 2.09,
    depth: 1.2 + stream() * 3.55,
    size: 0.007 + stream() * 0.018,
  }))
  function scatter(p, slope) {
    let count = 0
    for (const { offset, angle, spread, height, depth, size } of dustPaths) {
      const s = (p - offset) / 0.405
      if (s <= 0 || s >= 1) continue
      const radius = size * ease(s, 0, 0.055) * (1 - ease(s, 0.64, 1))
      const wave = angle + 8 * s
      const travel = 0.68 * impulse(s) + 0.32 * s
      const z = 0.064 + depth * travel
      fleck.position.set(
        spread * travel + (0.28 + 0.52 * s) * Math.cos(wave),
        Math.min(
          0.83 + slope * Math.min(z, 1.2),
          0.3 + height * impulse(s) - 3 * s * s + 0.39 * s * Math.sin(wave),
        ),
        z,
      )
      fleck.rotation.set(wave, angle + 13 * s, angle - 6 * s)
      fleck.scale.set(radius, radius * 1.45, radius * 0.16)
      fleck.updateMatrix()
      flecks.setMatrixAt(count++, fleck.matrix)
    }
    flecks.count = count
    flecks.instanceMatrix.needsUpdate = true
  }
  const worldPoint = new T.Vector3()
  function flow(progress, openingAngle) {
    spill.visible = progress > glowStart && progress < burst + 0.57
    if (!spill.visible) return
    spill.matrix.copy(releaseMatrix)
    spill.matrixWorldNeedsUpdate = true
    glow.material.opacity =
      1.12 * (ease(progress, glowStart, burst) - ease(progress, burst, burst + 0.094))
    const slope = -1 / Math.tan(Math.max(0.5, openingAngle))
    scatter(progress, slope)
    for (const { m, dir, near, radius, when, a, span, depth, width, lift, x, swing } of release) {
      const s = (progress - when) / span
      m.visible = s > 0 && s < 1
      if (!m.visible) continue
      // Slide out flat between the lining and front fold. Give the entire
      // silhouette room to clear the lip before turning or moving forward.
      const R = radius * width
      const open = ease(s, 0.042, 0.11),
        float = ease(s, 0.09, 0.55),
        launch = impulse(s)
      const edge = (u) => Math.max(0.155 - 0.7 * Math.abs(u), 0.615 * Math.abs(u))
      const drift =
        dir * open * ((near ? 0.62 : swing) * launch + (near ? 0.78 : 1.6) * s) +
        (0.28 + swing * 0.12) * Math.sin(8 * s + a) * float
      const u = x + drift
      const rise =
        0.24 * ease(s, 0, 0.067) +
        lift * launch +
        0.24 * float * Math.sin(9 * s + a) -
        (near ? 1.62 : 3.25) * s * s
      const z =
        0.0078 + open * (0.16 + depth * (0.58 * launch + 0.42 * s)) + 0.46 * ease(s, 0.06, 0.19)
      const raw = edge(x) - R * 1.26 + rise
      // The raised flap overhangs the opening. Guide each petal below
      // its slope until the petal has passed the outer edge.
      const limit = 0.918 + slope * (z - 0.026) - 1.28 * R
      const h =
        raw - 0.5 * (raw - limit + Math.hypot(raw - limit, 0.036)) * (1 - ease(z, 1.16, 1.48))
      m.position.set(u, h, z)
      const turn = ease(z, 0.045, 0.27)
      m.rotation.set(
        (0.89 * Math.sin(9 * s + a) + s * 2.3) * turn,
        dir * (launch * (1.3 + 0.42 * a) + s * 5.52 + 0.3 * Math.sin(a + 6 * s)) * turn,
        a * 0.84 + dir * (launch * 1.8 + s * 2.23),
      )
      const k = width * (1 - ease(s, 0.92, 1))
      m.scale.set(k, k, k * (0.001 + 0.999 * turn))
      // Released petals fly only over the front, flat part of the aisle.
      // Ease into a skim over the marble instead of clipping at its surface.
      worldPoint.copy(m.position).applyMatrix4(releaseMatrix)
      const gap = worldPoint.y - (R + 0.024)
      m.position.y += (0.5 * (Math.hypot(gap, 0.09) - gap)) / releaseMatrix.elements[5]
    }
  }
  const drifting = new T.Group()
  scene.add(drifting)
  const dummy = new T.Object3D()
  const n = 28,
    petals = new T.InstancedMesh(flower[2], palette[8], n)
  petals.frustumCulled = false
  petals.name = 'Drifting garden rose'
  drifting.add(petals)
  const spots = []
  const maxRadius = reach(flower[2])
  const reroute = randomSequence(649)
  const dx = 0.21,
    dy = 0.34 + 0.17,
    dz = 0.27
  const anchor = [
    [-2.15, 2.92, 5.46],
    [2.13, 1.63, 5.66],
    [-1.6, 1.32, 4.62],
    [1.7, 3.69, 4.22],
    [-0.83, 4.07, 4.4],
    [2.52, 3.26, 3.8],
    [-2.54, 2.08, 4.2],
    [0.99, 1, 3.97],
  ]
  for (let i = 0; i < n; i++) {
    let xyz = anchor[i] || [
      (rng() > 0.5 ? 1 : -1) * (1.33 + 2.42 * rng()),
      0.44 + rng() * 4.46,
      3.63 - rng() * 17.4,
    ]
    const size = (0.52 + rng() * 0.66) * (i < 8 ? 0.93 : 0.76),
      r = maxRadius * size + 0.012
    // Reserve the entire wind orbit, including the tip of a spinning petal.
    // Relocate obstructed paths once, avoiding jumps when scroll reverses.
    const homeZ = xyz[2]
    for (let tries = 0; tries < 48 && !bounds.clear(...xyz, dx + r, dy + r, dz + r); tries++) {
      const sign = i % 2 ? 1 : -1
      xyz =
        tries < 8
          ? [
              sign * (1.28 + 2.21 * reroute()),
              0.82 + 3.6 * reroute(),
              homeZ + (reroute() - 0.5) * 2.1,
            ]
          : [sign * (1.51 + 2.09 * reroute()), 1.45 + 2.86 * reroute(), 3.45 - 17.4 * reroute()]
    }
    if (!bounds.clear(...xyz, dx + r, dy + r, dz + r)) continue
    petals.setColorAt(spots.length, new T.Color([0xfff7f0, 0xe0b8b1, 0xbd8492][i % 3]))
    spots.push([...xyz, size, rng() * TAU])
  }
  petals.count = spots.length
  // Warm lights at the nocturne end of the walkway
  const stars = new T.BufferGeometry()
  let dust = []
  for (let i = 0; i < 430; i++) dust.push((rng() - 0.5) * 31, rng() * 14 + 1.22, -17.4 - rng() * 19)
  stars.setAttribute('position', new T.Float32BufferAttribute(dust, 3))
  const lights = new T.Points(
    stars,
    new T.PointsMaterial({
      color: 0xffefbd,
      map: soft,
      size: 0.292,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    }),
  )
  scene.add(lights)
  const floorClouds = []
  for (let j = 0; j < 22; j++) {
    let side = j % 2 === 0 ? -1 : 1
    const mist = new T.Sprite(
      new T.SpriteMaterial({
        map: soft,
        color: 0xfffdf8,
        opacity: 0.66,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        fog: false,
      }),
    )
    mist.position.set(side * (3.3 + 1.34 * rng()), -0.11 + rng() * 0.21, 5.1 - j * 1.04)
    mist.scale.set(7 + 2 * rng(), 1.8 + rng() * 1.32, 1)
    scene.add(mist)
    floorClouds.push(mist)
  }
  function update(t, progress, night, openingAngle) {
    flow(progress, openingAngle)
    // Wait for the envelope to clear the aisle before introducing the drift.
    drifting.visible = progress > 0.88
    const day = new T.Color(0xfffdf8).lerp(new T.Color(0x53617e), night)
    for (let i = 0; i < spots.length; i++) {
      const [x, y, z, size, r] = spots[i]
      dummy.position.set(
        x + dx * Math.sin(r + t * 0.58),
        y + 0.34 * Math.sin(t * 0.68 + r) + 0.17 * Math.sin(t * 0.36 + r),
        z + dz * Math.sin(r + 0.54 * t),
      )
      dummy.rotation.set(t * 0.51 + r, r + Math.sin(t * 0.71 + r), r + t * 0.62)
      dummy.scale.setScalar(size * ease(progress, 0.88, 1.085))
      dummy.updateMatrix()
      petals.setMatrixAt(i, dummy.matrix)
    }
    petals.instanceMatrix.needsUpdate = true
    lights.rotation.y = 0.052 * Math.sin(0.195 * t)
    lights.material.opacity = night * 1.2
    floorClouds.forEach((o, i) => {
      o.material.color.copy(day)
      o.position.y = 0.037 + 0.18 * Math.sin(0.41 * t + i * 0.65)
    })
  }
  return update
}
