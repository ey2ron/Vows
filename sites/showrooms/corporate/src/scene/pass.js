import * as T from 'three'
import { group, mesh, box, drum, surface, basic, pipe, ctx, texture, V, PI, smooth } from './kit.js'

export function acrylic(parent, k, w) {
  const d = w * 0.62
  box(parent, k.glass, 0, 0.018, 0, w, 0.036, d, 0.004)
  box(parent, k.glass, 0, 0.109, -0.014, w * 0.81, 0.15, 0.012, 0.004).rotation.x = -0.073
  for (const y of [0.003, 0.034]) {
    for (const s of [-1, 1]) {
      box(parent, k.edge, 0, y, s * d * 0.5, w, 0.0019, 0.0016)
      box(parent, k.edge, s * w * 0.5, y, 0, 0.0019, 0.0016, d)
    }
  }
  box(parent, k.edge, 0, 0.037, 0.014, w * 0.84, 0.005, 0.011, 0.0016)
  k.shade(parent, 0, 0, 0, w * 1.65, d * 1.5)
  k.shade(parent, 0, 0.035, 0, w * 0.95, 0.045)
}

// Two edges of one continuous, bias-woven strap. The top fold moves with
// the buckle. The long return stays on the counter as the short end lifts.
function strap(parent, k) {
  const weave = ctx(256)
  weave.fillStyle = '#035559'
  weave.fillRect(0, 0, 256, 256)
  for (let j = -16; j < 286; j += 4) {
    for (let i = 0; i < 256; i += 4) {
      weave.fillStyle = (i + j) % 8 === 0 ? '#137077' : '#073d44'
      weave.fillRect(i, j, 3, 2)
    }
  }
  for (const x of [5, 249]) {
    weave.fillStyle = '#50a49e'
    weave.fillRect(x, 0, 2, 256)
  }
  const map = texture(weave)
  map.repeat.set(1, 27)
  const mat = surface(0xe8ffff, 0.54, 0.06, {
    map,
    bumpMap: k.woven,
    bumpScale: 0.00083,
    side: T.DoubleSide,
  })
  const geo = new T.BufferGeometry(),
    n = 132,
    positions = new T.BufferAttribute(new Float32Array(6 * (n + 1)), 3),
    uv = [],
    indices = []
  for (let i = 0; i <= n; i++) {
    uv.push(0, i / n, 1, i / n)
    const j = i * 2
    if (i < n) indices.push(j, j + 2, j + 1, j + 1, j + 2, j + 3)
  }
  geo.setAttribute('position', positions)
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  const ribbon = mesh(parent, geo, mat)
  ribbon.frustumCulled = false
  const along = new V(),
    side = new V(),
    up = new V(0, 1, 0)
  return (pin, lift, breath) => {
    const points = [
      pin,
      pin.clone().add(new V(0.002, 0.017, -0.012)),
      pin.clone().add(new V(0.021, 0.024 + breath, -0.047)),
      new V(0.22 - 0.137 * lift, 0.052 + 0.255 * lift, -0.109),
      new V(0.206 - 0.034 * lift, 0.029 + 0.105 * lift, -0.064),
      new V(0.241, 0.022, 0.022),
      new V(0.272, 0.019, 0.084),
      new V(0.321, 0.018, 0.071),
      new V(0.322, 0.017, -0.014),
      new V(0.261, 0.018, -0.123),
      new V(0.115, 0.019, -0.16),
      new V(-0.071, 0.018, -0.147),
      new V(-0.147, 0.018, -0.125),
      new V(-0.095, 0.018, -0.108),
      new V(0.068, 0.019, -0.117),
      new V(0.185, 0.019, -0.068),
    ]
    const curve = new T.CatmullRomCurve3(points)
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        p = curve.getPoint(u)
      curve.getTangent(u, along)
      side
        .set(1, 0, 0)
        .lerp(up, smooth(0.02, 0.285, u))
        .normalize()
      side
        .addScaledVector(along, -along.dot(side))
        .normalize()
        .applyAxisAngle(along, 0.16 * Math.sin(u * 19))
      side.multiplyScalar(0.0155)
      positions.setXYZ(i * 2, ...p.clone().sub(side).toArray())
      positions.setXYZ(i * 2 + 1, ...p.add(side).toArray())
    }
    positions.needsUpdate = true
    geo.computeVertexNormals()
  }
}

export function registration(scene, k) {
  const base = group(scene, 0, 1.04, 12.5)
  drum(base, k.stone, 0, -0.047, 0, 0.65, 0.094)
  drum(base, k.brass, 0, -0.105, 0, 0.633, 0.025)
  drum(base, k.walnut, 0, -0.573, 0, 0.596, 0.915)
  const switchOn = basic(0x594636)
  drum(base, switchOn, 0, -0.131, 0, 0.599, 0.028)
  acrylic(base, k, 0.306)
  const hook = group(base, 0, 0.293, 0),
    badge = group(hook, 0, -0.119, 0)
  const paper = surface(0xffefd8, 0.83, 0, { bumpMap: k.fibres, bumpScale: 0.00037 })
  function outline(w, h, r, cy = 0) {
    const path = new T.Shape(),
      a = w / 2,
      b = h / 2
    path.moveTo(-a + r, cy - b)
    path.lineTo(a - r, cy - b)
    path.quadraticCurveTo(a, cy - b, a, cy - b + r)
    path.lineTo(a, cy + b - r)
    path.quadraticCurveTo(a, cy + b, a - r, cy + b)
    path.lineTo(-a + r, cy + b)
    path.quadraticCurveTo(-a, cy + b, -a, cy + b - r)
    path.lineTo(-a, cy - b + r)
    path.quadraticCurveTo(-a, cy - b, -a + r, cy - b)
    return path
  }
  const stock = outline(0.192, 0.267, 0.009)
  stock.holes.push(outline(0.047, 0.012, 0.006, 0.117))
  mesh(
    badge,
    new T.ExtrudeGeometry(stock, {
      depth: 0.004,
      bevelSize: 0.001,
      bevelThickness: 0.001,
      bevelSegments: 3,
    }),
    paper,
    0,
    0,
    -0.002,
  )
  const grain = ctx(512)
  const pixels = grain.createImageData(512, 512)
  for (let i = 0; i < 512 * 512; i++) {
    const v = 217 + 38 * k.rng()
    pixels.data.set([v, v, v, 255], 4 * i)
  }
  grain.putImageData(pixels, 0, 0)
  paper.map = texture(grain, true, 4)
  paper.bumpScale = 0.00031
  const ink = ctx(970, 1345)
  ink.strokeStyle = '#b39052'
  ink.lineWidth = 3
  for (const pad of [45, 54]) {
    ink.beginPath()
    ink.roundRect(pad, pad, 970 - 2 * pad, 1345 - 2 * pad, 34)
    ink.stroke()
  }
  ink.beginPath()
  ink.roundRect(369, 62, 232, 50, 25)
  ink.stroke()
  ink.textAlign = 'center'
  ink.fillStyle = '#113c3d'
  ink.font = '115px Cormorant'
  ink.fillText('G U E S T', 485, 872)
  ink.font = '30px Manrope'
  ink.fillText('O N   T H E   A G E N D A', 485, 977)
  ink.fillStyle = '#987342'
  ink.font = '26px Manrope'
  ink.fillText('M A N I L A    /    0 0 1', 485, 1180)
  const print = mesh(
    badge,
    new T.PlaneGeometry(0.194, 0.269),
    new T.MeshBasicMaterial({ map: texture(ink), transparent: true, depthWrite: false }),
    0,
    0,
    0.00316,
  )
  print.renderOrder = 4
  const foil = k.brass
  const ridges = []
  for (let i = 0; i < 5; i++) {
    const r = 0.031 + i * 0.0087
    mesh(
      badge,
      new T.TorusGeometry(r, 0.00159, 9, 56, PI / 2),
      foil.clone(),
      0.032,
      0.012,
      0.0048,
    ).rotation.z = PI / 2
    ridges.push(badge.children.at(-1).material)
  }
  const ribbon = strap(base, k)
  const clip = group(base)
  const jaw = group(clip, 0, 0.023, 0.005)
  box(clip, k.brass, 0, 0.016, -0.0057, 0.032, 0.041, 0.003, 0.0015)
  box(jaw, k.brass, 0, -0.007, 0.0008, 0.033, 0.036, 0.004, 0.0018)
  box(jaw, k.brass, 0, -0.023, -0.001, 0.032, 0.005, 0.004, 0.0015)
  drum(clip, k.brass, 0, 0.024, 0, 0.0056, 0.036).rotation.z = PI / 2
  drum(clip, k.iron, 0, 0.024, 0, 0.0023, 0.0367).rotation.z = PI / 2
  pipe(
    clip,
    k.brass,
    [
      [-0.012, 0.027, 0],
      [-0.019, 0.031, 0],
      [-0.019, 0.045, 0],
      [0, 0.046, 0],
      [0.019, 0.045, 0],
      [0.019, 0.031, 0],
      [0.012, 0.027, 0],
    ],
    0.0024,
  )
  const target = new V(),
    start = new T.Quaternion().setFromEuler(new T.Euler(-1.43, -0.18, -0.5))
  k.shade(base, 0.243, 0, 0.033, 0.276, 0.171)
  let last = -1
  return (p) => {
    if (last > 1 && p > 1) return
    last = p
    const raise = smooth(0.024, 0.275, p),
      attach = smooth(0.205, 0.36, p),
      lift = smooth(0.364, 0.484, p)
    const swing = lift * Math.sin((p - 0.367) * 21) * Math.exp(-Math.max(0, p - 0.45) * 6)
    hook.position.set(-0.016 * lift, 0.293 + 0.056 * lift, 0.019 * lift)
    hook.rotation.set(-0.052 + 0.076 * swing, 0.101 * swing, -0.116 * swing)
    const climb = Math.sin(PI * raise)
    target.copy(hook.position)
    target.y += 0.056 * (1 - attach)
    clip.position.set(0.193, 0.014, 0.052).lerp(target, raise)
    clip.position.y += 0.085 * climb
    clip.position.x += 0.043 * climb
    clip.quaternion.copy(start).slerp(hook.quaternion, raise)
    jaw.rotation.x = -0.58 * smooth(0.11, 0.236, p) * (1 - smooth(0.311, 0.373, p))
    ribbon(
      new V(0, 0.046, 0).applyQuaternion(clip.quaternion).add(clip.position),
      raise,
      0.003 * swing,
    )

    ridges.forEach((m, i) => {
      const gleam = Math.exp(-Math.pow((p - 0.404 - i * 0.015) * 58, 2))
      m.emissive.setRGB(1.95 * gleam, 1.28 * gleam, 0.46 * gleam)
    })
    switchOn.color.setRGB(0.21, 0.12, 0.053).lerp(new T.Color(5, 2.5, 0.6), smooth(0.436, 0.507, p))
  }
}
