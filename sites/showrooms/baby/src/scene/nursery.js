import * as T from 'three'
import { ball, batch, group, mesh, put, ring, rod, star, std, tau, wire } from './craft'
import { randomSequence, softShadow } from './studio'
const { sin, cos } = Math
const wave = (z) => 0.72 * cos(((z + 1) * Math.PI) / 6.5)
const step = (a, b, p) => T.MathUtils.smoothstep(p, a, b)
export function nursery(scene, m, wool, designs) {
  const random = randomSequence(596),
    { gold, antique, grain, rope } = m
  const soft = softShadow()
  function shade(p, x, y, z, w, h, o) {
    const q = mesh(
      p,
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({
        color: 0x471e0a,
        map: soft,
        transparent: true,
        opacity: o,
        depthWrite: false,
      }),
      x,
      y,
      z,
    )
    q.rotation.x = -Math.PI / 2
  }
  // Deeply pleated velvet. Side panels turn around the distant wall.
  const velvet = std(0x34412b, 0.98, 0, {
    map: grain,
    bumpMap: grain,
    bumpScale: 0.005,
    vertexColors: true,
    side: T.DoubleSide,
  })
  function curtain(x, z, width, yaw, opening) {
    const geo = new T.PlaneGeometry(width, 14, Math.ceil(width * 24), 28),
      pos = geo.attributes.position,
      colors = []
    for (let i = 0; i < pos.count; i++) {
      const a = pos.getX(i),
        h = pos.getY(i),
        u = a * 5.1 + 0.4 * sin(a * 2) + 0.26 * sin(h * 0.69 + a * 0.82)
      const v = 0.4 * cos(u) + 0.095 * cos(2 * u - 0.7) + 0.16 * sin(u * 0.39)
      const k = 0.63 + 0.47 * Math.cos(u) + 0.045 * sin(35 * a) + 0.068 * cos(7 * h + 17 * a)
      if (opening !== undefined)
        pos.setY(
          i,
          h +
            ((7 - h) / 14) * (1.9 + 3.45 * Math.sqrt(Math.max(0, 1 - ((a - opening) / 2.21) ** 2))),
        )
      pos.setZ(i, v)
      colors.push(k, k, k)
      geo.attributes.uv.setXY(i, a * 0.44, h * 0.34)
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geo.computeVertexNormals()
    const panel = mesh(scene, geo, velvet, x, 5, z)
    panel.rotation.y = yaw
    panel.castShadow = false
  }
  curtain(-5.6, -15, 56, Math.PI / 2)
  curtain(5.6, -15, 56, -Math.PI / 2)
  curtain(0, -38, 13, 0)
  // Swags leave an archway open at the back of the first tableau.
  for (const [x, z] of [
    [1.24, -4.62],
    [-0.72, -10.39],
    [0.35, -17.6],
    [-0.25, -23.9],
    [0, -30.08],
  ])
    curtain(0, z, 12, 0, x)
  const pathMat = std(0xe9d2b4, 0.93, 0, {
    map: grain,
    bumpMap: grain,
    bumpScale: 0.009,
    vertexColors: true,
  })
  const floor = new T.PlaneGeometry(12, 50, 80, 260),
    pos = floor.attributes.position,
    colors = []
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = -pos.getY(i) - 15,
      off = x - wave(z)
    const a =
      0.92 -
      0.39 * step(0.48, 1.6, Math.abs(off)) -
      0.14 * step(0.7, 1.6, Math.abs(x)) +
      0.102 * cos(z * 4 + 0.6 * x) +
      0.045 * sin(x * 11 + z * 0.4)
    colors.push(a, a, a)
    floor.attributes.uv.setXY(i, x, z)
    // The carpet is level beneath the rigid props. Only the outer edge
    // rolls away under the batting. Leave the woven path shading intact.
    pos.setZ(i, -0.06 * step(3.8, 4.8, Math.abs(x)))
  }
  floor.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  floor.computeVertexNormals()
  const ground = mesh(scene, floor, pathMat, 0, 0, -15)
  ground.rotation.x = -Math.PI / 2
  ground.castShadow = false
  for (let d of [-1, 1]) {
    const pts = Array.from({ length: 96 }, (_, i) => {
      const z = 8 - i * 0.46
      return [wave(z) + d * 1.01, 0.003, z]
    })
    const trim = wire(scene, rope, 0.006, pts)
    trim.castShadow = false
  }
  // Wool is projected onto a curved shell with a soft alpha fringe. A denser
  // inner volume keeps occlusion as the camera passes through the arches.
  const fiber = new T.MeshBasicMaterial({
    map: wool,
    transparent: true,
    alphaTest: 0.025,
    side: T.FrontSide,
    vertexColors: true,
  })
  const puff = new T.PlaneGeometry(2, 2, 14, 14),
    pv = puff.attributes.position,
    shadeValues = []
  for (let i = 0; i < pv.count; i++) {
    const x = pv.getX(i),
      y = pv.getY(i),
      v = Math.max(0, 1 - x * x - y * y)
    pv.setZ(i, 0.76 * Math.sqrt(v) + 0.046 * sin(7 * x) * cos(9 * y))
    const c = 0.79 + 0.25 * y + 0.069 * v
    // Fade the corners before the curved shell meets its flat rim.
    shadeValues.push(c, c * 0.94, c * 0.89, 1 - step(0.88, 1.03, Math.hypot(x, y)))
  }
  puff.setAttribute('color', new T.Float32BufferAttribute(shadeValues, 4))
  puff.computeVertexNormals()
  const core = new T.IcosahedronGeometry(1, 2)
  const woolCore = std(0xd1b697, 0.96, 0, { map: grain })
  const banks = []
  function cloud(parent, x, y, z, r, h = 1) {
    banks.push({ parent, x, y, z, r, h, spin: (random() - 0.5) * 1.5 })
  }
  for (let d of [-1, 1]) {
    for (let i = 0; i < 80; i++) {
      const z = 7 - i * 0.56
      cloud(scene, d * (3.77 + random() * 1.35), random() * 1.18 - 0.31, z, 0.79 + random() * 1.05)
      const x = wave(z) + d * (1.69 + random() * 0.55)
      if (designs.every((card) => Math.abs(card.z - z) > 2.9 || Math.abs(card.x - x) > 1.7))
        cloud(scene, x, random() * 0.29 - 0.1, z, 0.33 + random() * 0.58)
    }
  }
  // The arches carry fixed strings of lights. Only the loose banks can
  // be packed farther out to make room for the displays.
  const loose = banks.slice()
  function arch(x, z, r, h, count) {
    for (let j = 0; j <= count; j++) {
      const a = (Math.PI * j) / count
      cloud(scene, x + cos(a) * r, 0.07 + sin(a) * h, z + random() * 0.16, 0.36 + random() * 0.18)
      cloud(
        scene,
        x + cos(a + 0.051) * (r + 0.145),
        0.07 + sin(a + 0.051) * h,
        z + 0.27 + random() * 0.18,
        0.21 + random() * 0.18,
      )
    }
  }
  arch(1.24, -3.78, 2.14, 3.36, 24)
  arch(-0.72, -9.55, 2.13, 3.2, 18)
  arch(-1.38, -13.99, 1.38, 2.79, 21)
  arch(0.35, -16.95, 2.18, 3.41, 19)
  arch(-0.25, -23.15, 2.24, 3.62, 19)
  arch(0, -29.25, 2.2, 3.12, 22)
  const curtains = [-1, 1].map((d) => {
    const g = group(scene)
    for (let j = 0; j < 14; j++) {
      const x = d * random() * 2.3,
        y = random() * 1.7,
        z = 2.47 + random() * 0.85,
        r = 0.84 + random() * 0.82
      // Keep the moving foreground in front of the first pair of lamps
      // throughout its sweep, including the closed position.
      cloud(g, x, y, Math.max(z, 2.2 + 1.2 * r), r)
    }
    return { g, d }
  })
  // One draw for the solid cores, one for the back-to-front fiber shells.
  const shells = put(scene, new T.InstancedMesh(puff, fiber, banks.length))
  const bodies = put(scene, new T.InstancedMesh(core, woolCore, banks.length))
  const transform = new T.Object3D()
  for (const cloud of [shells, bodies]) {
    cloud.frustumCulled = false
    cloud.instanceMatrix.setUsage(T.DynamicDrawUsage)
  }
  banks.sort((a, b) => a.z - b.z)
  const stars = []
  function suspend(x, y, z, r, top = 8.3) {
    const root = group(scene, x, top, z),
      length = top - y
    const string = rod(
      root,
      rope,
      Math.max(0.004, r * 0.024),
      length - r * 0.94,
      0,
      -(length - r * 0.94) / 2,
      0,
    )
    string.castShadow = false
    const pendant = star(root, gold, r, 0, -length, 0)
    ball(root, gold, r * 0.073, 0, -length + r * 0.98, 0)
    stars.push({ root, pendant, x, length, phase: random() * tau })
  }
  for (const args of [
    [-2.44, 6.48, 0.25, 0.178],
    [-0.29, 6.91, 0.26, 0.142],
    [0.18, 5.86, 0.52, 0.12],
    [-2.13, 7.2, 0.33, 0.074],
    [-3.7, 3.82, 0.4, 0.26],
    [-3.24, 4.84, 0.1, 0.19],
    [-0.01, 5.1, 0.05, 0.22],
    [0.93, 4.4, 0.2, 0.255],
    [1.87, 3.78, 0.14, 0.177],
    [3.38, 4.68, -1, 0.373],
    [2.48, 5.21, -1.22, 0.25],
    [-0.05, 2.65, -2.57, 0.15],
    [2.4, 2.31, -3.73, 0.145],
  ])
    suspend(...args)
  for (let j = 0; j < 36; j++) {
    const z = -5 - random() * 23
    suspend(
      (random() > 0.5 ? 1 : -1) * (1.1 + random() * 2.5),
      2.56 + random() * 2.41,
      z,
      0.07 + random() * 0.22,
    )
  }
  for (let i = 0; i < 9; i++)
    suspend(
      -1.32 + (i - 4) * 0.385,
      (i < 3 || i > 5 ? 1.62 : 2.15) + 0.23 * Math.abs(Math.sin(i * 1.2)),
      -26.2 + random() * 0.18,
      0.066 + random() * 0.104,
    )
  // Small warm pin lights nestle against the wool on the inner arch.
  const pinlights = group(scene)
  const bead = new T.MeshBasicMaterial({ color: 0xffecb2 })
  const halo = new T.SpriteMaterial({
    map: soft,
    color: 0xffb146,
    opacity: 0.6,
    blending: T.AdditiveBlending,
    depthWrite: false,
  })
  for (const [x, z, r, h] of [
    [1.24, -3.78, 2.14, 3.36],
    [-0.72, -9.55, 2.13, 3.2],
    [-1.38, -13.99, 1.38, 2.79],
    [0.35, -16.95, 2.18, 3.41],
    [-0.25, -23.15, 2.24, 3.62],
    [0, -29.25, 2.2, 3.12],
  ]) {
    const points = []
    for (let j = 0; j <= 20; j++) {
      const a = (j * Math.PI) / 20,
        pt = [x + cos(a) * (r - 0.33), 0.09 + sin(a) * (h - 0.3), z + 0.45]
      points.push(pt)
      mesh(pinlights, new T.SphereGeometry(0.025, 8, 6), bead, ...pt)
      put(scene, new T.Sprite(halo), ...pt).scale.setScalar(0.32)
    }
    wire(scene, antique, 0.006, points).castShadow = false
  }
  batch(pinlights)
  pinlights.children[0].castShadow = false
  // Reserve the full turning radius of each tuft. A camera-facing shell
  // can reach beyond its solid core, so a centre-only check is insufficient.
  // Also keep the short approach to each object clear of foreground wool.
  function reserve(x, z, r) {
    for (const bank of loose) {
      const side = Math.sign(bank.x)
      const dz = Math.max(0, z - bank.z, bank.z - z - 1.25)
      const clearance = 1.2 * bank.r + r + 0.08
      if (dz >= clearance) continue
      const edge = x * side + Math.sqrt(clearance * clearance - dz * dz)
      if (Math.abs(bank.x) < edge) bank.x = side * edge
    }
  }
  const lamps = []
  function lantern(x, z, s, final = false) {
    reserve(x, z, 0.22 * s)
    const rimHeight = 0.045
    const bottom = 0.043 - rimHeight / 2
    const base = group(scene, x, -bottom * s, z)
    base.scale.setScalar(s)
    for (let y of [0.043, 0.123, 0.604, 0.646]) {
      rod(base, antique, 0.207, rimHeight, 0, y, 0)
      ring(base, gold, 0.209, 0.01, 0, y + 0.018, 0).rotation.x = Math.PI / 2
    }
    // The two brass lips sit on the same drum.
    rod(base, antique, 0.187, 0.055, 0, 0.083, 0)
    rod(base, gold, 0.065, 0.074, 0, 0.18, 0)
    for (let j = 0; j < 6; j++)
      rod(base, antique, 0.015, 0.51, 0.18 * sin((j * tau) / 6), 0.37, 0.18 * cos((j * tau) / 6))
    const cap = mesh(
      base,
      new T.SphereGeometry(0.197, 20, 12, 0, tau, 0, 1.571),
      antique,
      0,
      0.65,
      0,
    )
    cap.scale.y = 0.83
    ball(base, gold, 0.042, 0, 0.829, 0)
    ring(base, antique, 0.065, 0.012, 0, 0.905, 0)
    batch(base)
    const lamp = mesh(
      base,
      new T.CylinderGeometry(0.151, 0.151, 0.471, 16),
      new T.MeshBasicMaterial({
        color: 0xffbf50,
        transparent: true,
        opacity: 0.12,
        depthWrite: false,
      }),
      0,
      0.37,
      0,
    )
    const wick = ball(base, new T.MeshBasicMaterial({ color: 0xffefad }), 0.083, 0, 0.35, 0)
    wick.scale.y = 1.76
    const glow = put(
      base,
      new T.Sprite(
        new T.SpriteMaterial({
          map: soft,
          color: 0xffac56,
          blending: T.AdditiveBlending,
          depthWrite: false,
        }),
      ),
      0,
      0.41,
      0.21,
    )
    // The halo turns towards the viewer. Keep its lower edge above the
    // brass foot so the floor never cuts a straight line through the glow.
    glow.scale.set(1.02, 0.75, 1)
    const pool = mesh(
      base,
      new T.PlaneGeometry(3, 3),
      new T.MeshBasicMaterial({
        map: soft,
        color: 0xffb142,
        blending: T.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
      0,
      bottom + 0.001,
      0,
    )
    pool.rotation.x = -Math.PI / 2
    shade(base, 0, bottom + 0.002, 0, 0.77, 0.67, 0.9)
    lamps.push({ base, lamp, wick, glow, pool, final, z, x, s })
  }
  for (const args of [
    [-2.39, 1.54, 0.94],
    [-0.44, 0.33, 0.62],
    [2.04, 1.87, 1.15],
    [1.72, -1.48, 0.68],
    [-0.47, -2.32, 0.82],
    [2.38, -4.41, 0.92],
  ])
    lantern(...args)
  // Positions relative to the last four stands. Leave the lit arch
  // feet free and set the picnic lamps behind the seated bears.
  const arrangements = [
    [
      [1.17, 0.33, 1.07],
      [-1, -0.04, 0.64],
      [-2.73, -2.58, 0.78],
      [-0.83, -3.86, 0.62],
    ],
    [
      [-1.17, 0.38, 1.07],
      [1, 0.25, 0.64],
      [2.75, -2.58, 0.78],
      [0.6, -3.12, 0.62],
    ],
    [
      [1.98, -0.19, 0.87],
      [-1.94, -0.22, 0.64],
      [-2.77, -2.58, 0.78],
      [-0.34, -3.23, 0.62],
    ],
    [
      [-1.17, 0.33, 1.07],
      [1, -0.04, 0.64],
      [2.59, -2.58, 0.78],
      [0.16, -3.4, 0.62],
    ],
  ]
  arrangements.forEach((row, i) => {
    const { x, z } = designs[i + 1]
    for (const [dx, dz, s] of row) lantern(x + dx, z + dz, s)
  })
  lantern(0, -34, 1.38, true)
  const lights = [0, 1, 2].map(() => put(scene, new T.PointLight(0xffb052, 0, 3, 2)))
  const dust = new T.BufferGeometry()
  dust.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      Array.from({ length: 1450 }, () => [
        (random() - 0.5) * 10,
        random() * 8,
        random() * 42 - 36,
      ]).flat(),
      3,
    ),
  )
  const motes = put(
    scene,
    new T.Points(
      dust,
      new T.PointsMaterial({
        size: 0.033,
        color: 0xffdf9c,
        map: soft,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    ),
  )
  return {
    shade,
    reserve,
    update(p, t, cam) {
      const wind = step(0.2, 0.6, p)
      for (const { g, d } of curtains) g.position.x = d * step(0.43, 0.92, p) * 4.3
      let count = 0
      for (const { parent, x, y, z, r, h, spin } of banks) {
        const dz = cam.position.z - z
        if (dz >= 23 || dz < -2) continue
        const worldX = x + parent.position.x
        const angle = Math.atan2(cam.position.x - worldX, Math.max(0.04, dz)) * 0.96
        transform.rotation.set(0, angle, spin)
        transform.position.set(worldX, y, z)
        transform.scale.set(r * 1.15, r * h, r)
        transform.updateMatrix()
        shells.setMatrixAt(count, transform.matrix)
        transform.rotation.z = 0
        transform.translateZ(-r * 0.025)
        transform.scale.set(0.68 * r, 0.65 * r * h, 0.6 * r)
        transform.updateMatrix()
        bodies.setMatrixAt(count++, transform.matrix)
      }
      bodies.count = shells.count = count
      bodies.instanceMatrix.needsUpdate = shells.instanceMatrix.needsUpdate = true
      for (const { root, pendant, length, phase } of stars) {
        root.visible = Math.abs(cam.position.z - root.position.z) < 20
        root.rotation.z =
          wind * 0.054 * Math.sin((t + 3 * Math.min(p, 1)) * Math.sqrt(5 / length) + phase)
        pendant.rotation.y =
          0.38 * sin(phase) + wind * (t * (0.19 + 0.08 * cos(phase)) + Math.min(p, 1) * phase)
      }
      motes.position.y = 0.084 * sin(t * 0.42)
      motes.position.x = 0.1 * cos(t * 0.37)
      const visible = []
      for (const [i, l] of lamps.entries()) {
        const { z, base, lamp, wick, glow, pool, final } = l
        const dz = cam.position.z - z
        base.visible = dz > -0.65 && dz < 18
        if (!base.visible) continue
        const u =
          step(0.435 + 0.065 * Math.min(i, 6), 0.565 + 0.065 * Math.min(i, 6), p) *
          (final ? 1 - 0.32 * step(6.8, 7, p) : 1)
        l.strength = u * (1 + 0.044 * sin(i * 3 + t * 5.12) + 0.037 * sin(i + t * 3.3))
        lamp.material.opacity = 0.09 + 0.28 * u
        wick.visible = u > 0.05
        glow.material.opacity = l.strength * 0.73
        pool.material.opacity = l.strength * 0.23
        l.distance = cam.position.distanceToSquared(base.position)
        visible.push(l)
      }
      visible.sort((a, b) => a.distance - b.distance)
      lights.forEach((o, i) => {
        const l = visible[i]
        o.intensity = l ? l.strength * l.s * 0.32 : 0
        if (l) o.position.set(l.x, l.base.position.y + 0.43 * l.s, l.z)
      })
    },
  }
}
