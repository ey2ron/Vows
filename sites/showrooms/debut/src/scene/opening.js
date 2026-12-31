import { pin, pendulum, ribbonMotion } from './silk'
import * as T from 'three'
import { V, add, mesh, tone, tube, patch, step, pi, tau, surface, colorMap } from './kit'
import { bloom, leaflet, leafFinish, petalColor } from './botany'

export const origin = new V(-1.53, 1.47, 2.69)
export function looseAt(p) {
  const f = step(0.29, 0.622, p)
  // Pull the outer petal forward from the whorl before it starts to drop.
  const held = 1 - step(0.255, 0.317, p)
  return new V(
    -1.43 - 0.036 * held + 0.45 * f + 0.087 * Math.sin(f * 9),
    1.434 +
      0.018 * held -
      1.416 * (f * 0.54 + 0.46 * f * f) +
      0.009 * Math.sin(step(0.603, 0.65, p) * pi),
    2.758 - 0.105 * held + 0.39 * f + 0.056 * Math.sin(10 * f),
  )
}
function medallion(parent, m) {
  const c = surface(512)
  c.fillStyle = '#eee1c0'
  c.fillRect(0, 0, 512, 512)
  c.fillStyle = '#573820'
  c.font = 'italic 294px Display'
  c.textAlign = 'center'
  c.shadowColor = '#fff9cc'
  c.shadowOffsetY = 5
  c.fillText('18', 246, 340)
  c.strokeStyle = '#946234'
  c.lineWidth = 3
  c.beginPath()
  c.arc(256, 256, 223, 0, tau)
  c.stroke()
  for (let i = 0; i < 60; i++) {
    c.beginPath()
    c.arc(256 + 211 * Math.cos((i * pi) / 30), 256 + 211 * Math.sin((i * pi) / 30), 2.1, 0, tau)
    c.fill()
  }
  for (let y of [86, 398]) {
    c.save()
    c.translate(256, y)
    c.rotate(pi / 4)
    c.fillRect(-6, -6, 12, 12)
    c.restore()
  }
  const map = colorMap(c)
  const face = tone('#ffc879', 0.265, 0.73, {
    map,
    bumpMap: map,
    bumpScale: 0.00096,
    roughnessMap: m.patina,
    envMapIntensity: 5.2,
  })
  // Brushed recesses stay dark as a narrow candle reflection moves across the rim.
  const gleam = { value: 0 }
  face.onBeforeCompile = (shader) => {
    shader.uniforms.gleam = gleam
    shader.fragmentShader =
      'uniform float gleam;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
    float wear=texture2D(roughnessMap,vRoughnessMapUv).g;
    float shine=exp(-44.*pow(abs(vMapUv.x+.47*vMapUv.y-.7-gleam),2.));
    outgoingLight+=diffuseColor.rgb*vec3(1.,.85,.49)*(.24+.84*shine+.014*sin(410.*vMapUv.y)+.17*(wear-.53));
    #include <opaque_fragment>`,
      )
  }
  const ring = new T.TorusGeometry(0.0095, 0.00195, 9, 32)
  mesh(parent, ring, m.brass, 0, -0.007, 0)
  const disk = mesh(parent, new T.CylinderGeometry(0.047, 0.047, 0.008, 64), m.brass, 0, -0.061, 0)
  disk.rotation.x = pi / 2
  mesh(parent, new T.CircleGeometry(0.0455, 80), face, 0, -0.061, 0.0045)
  mesh(parent, new T.TorusGeometry(0.046, 0.0025, 10, 80), m.brass, 0, -0.061, 0.004)
  return gleam
}
// Two bights. The centreline pays out into a loose end. Width, twist and
// camber travel with it so the selvage stays attached when the loops collapse.
function bight(root, side, velvet, edge) {
  const n = 54,
    w = 12
  const cloth = mesh(
    root,
    patch(w, n, (u, v) => [u, v, 0]),
    velvet,
  )
  const trims = [-1, 1].map(() =>
    mesh(
      root,
      patch(1, n, (u, v) => [u, v, 0]),
      edge,
    ),
  )
  const vec = (x, y, z) => new V(side * x, y, z)
  const a = side === 1 ? 0.87 : 1.14
  const tied = new T.CatmullRomCurve3([
    vec(0, 0, 0),
    vec(0.083, 0.026 * a, 0.022),
    vec(0.166, 0.044 * a - side * 0.009, 0.003),
    vec(0.189 - side * 0.007, 0.01 * a - side * 0.012, -0.027),
    vec(0.159, -0.029 * a, -0.041),
    vec(0.073, -0.024, -0.036),
    vec(0.006, -0.004, -0.022),
    vec(0.042, -0.063, -0.008),
    vec(0.097, -0.136, 0.018),
    vec(0.102, -0.2, -0.004),
    vec(0.142, -0.295 * a, -0.021),
    vec(0.17, -0.37 * a, 0.022),
  ])
  const rest = tied.getSpacedPoints(n)
  const sample = ribbonMotion(rest, side)
  const path = rest.map((p) => p.clone())
  const v = new V(),
    cross = new V(),
    normal = new V()
  const frame = new V(),
    prev = new V(),
    xyz = new V(),
    plane = new V()
  const turn = new T.Quaternion()
  let last = -1
  return (p) => {
    const tick = Math.min(p, 0.47)
    if (last === tick) return
    last = tick
    const q = step(0.055, 0.214, p)
    sample(p, path)
    for (let k = 0; k < 3; k++)
      for (let i = 1; i < n; i++) path[i].lerp(xyz.lerpVectors(path[i - 1], path[i + 1], 0.5), 0.53)
    for (let i = 0; i <= n; i++) {
      const s = i / n,
        center = path[i]
      v.subVectors(path[Math.min(n, i + 1)], path[Math.max(i - 1, 0)]).normalize()
      // Transport the width around the loop without changing handedness.
      if (i === 0) frame.set(v.y, -v.x, 0).normalize()
      else frame.applyQuaternion(turn.setFromUnitVectors(prev, v))
      prev.copy(v)
      plane.set(v.y, -v.x, 0)
      // The folded loop holds a crease until it slips out of the knot.
      const tension = (1 - step(0.15, 0.24, p)) * step(0.15, 0.52, plane.length())
      cross.copy(frame).lerp(plane.normalize(), tension).normalize()
      const twist =
        side *
        (0.56 * Math.sin(11 * s) + 0.62 * Math.sin(18 * s + 1.2) + q * 1.1 * Math.sin(6 * s - q))
      cross.applyAxisAngle(v, twist)
      normal.crossVectors(v, cross)
      function point(geom, k, b) {
        const width =
          0.03 *
          (1 - 0.55 * Math.exp(-s * 46) - 0.47 * Math.exp(-((s - 0.52) ** 2) * 380) * (1 - q))
        const fold =
          (0.0059 * Math.sin(b * 4.3 + s * 6) + 0.0028 * Math.sin(7 * b - 2 * s)) * (1 - 0.64 * s)
        xyz
          .copy(center)
          .addScaledVector(cross, b * width)
          .addScaledVector(normal, fold)
        if (i === n) xyz.addScaledVector(v, -0.025 * (1 - Math.abs(b)))
        const floor = -1.465 - root.position.y
        xyz.y = Math.max(xyz.y, floor + 0.003 * Math.cos(8 * s + 3 * b))
        geom.attributes.position.setXYZ(k, xyz.x, xyz.y, xyz.z)
      }
      for (let j = 0; j <= w; j++) point(cloth.geometry, i * (w + 1) + j, (j * 2) / w - 1)
      trims.forEach((o, k) => {
        point(o.geometry, 2 * i, k ? 1 : -1)
        point(o.geometry, 2 * i + 1, k ? 1.024 : -1.024)
      })
    }
    for (const o of [cloth, ...trims]) {
      o.geometry.attributes.position.needsUpdate = true
      o.geometry.computeVertexNormals()
      o.frustumCulled = false
    }
  }
}
export function opening(scene, m) {
  const rose = add(scene, new T.Group(), ...origin.toArray())
  const red = new T.MeshPhysicalMaterial({
    color: '#b9001c',
    roughness: 0.89,
    sheen: 0.19,
    sheenColor: '#e23748',
    sheenRoughness: 0.66,
    side: T.DoubleSide,
    vertexColors: true,
    bumpMap: m.petalSkin,
    bumpScale: 0.00059,
  })
  red.onBeforeCompile = (shader) => {
    petalColor(shader)
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      float nap=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
      float veins=texture2D(bumpMap,vBumpMapUv).r;
      float light=clamp(vColor.r,0.,1.);
      float petal=vBumpMapUv.y;
      float lip=smoothstep(.79,1.,petal);
      float fringe=smoothstep(.957,1.,petal);
      float rim=clamp(.5+normal.x*.39+normal.y*.48,.12,1.);
      outgoingLight*=(.17+.48*light+.64*lip)*(.32+veins*1.64);
      outgoingLight+=vec3(1.,.014,.038)*light*(nap*.36+.035*veins+.1*lip+.14*fringe)*(.32+.98*rim);
      outgoingLight+=vec3(.002,.00005,.0007);
      #include <opaque_fragment>`,
    )
  }
  const head = mesh(rose, bloom(728, 2), red)
  head.rotation.set(-0.245, 0.167, 0.98)
  head.scale.setScalar(0.17)
  // The drop bases intersect the actual cupped surface. A front ray selects
  // the exposed whorl, even where two petals overlap in the same direction.
  const dew = new T.MeshPhysicalMaterial({
    color: '#4d0715',
    roughness: 0.105,
    metalness: 0.08,
    clearcoat: 0.96,
    clearcoatRoughness: 0.035,
    envMapIntensity: 0.94,
    transparent: true,
    opacity: 0.81,
  })
  const bead = new T.SphereGeometry(1, 12, 8)
  head.updateWorldMatrix(true, false)
  const probe = new T.Raycaster()
  for (const [x, y, r] of [
    [-0.068, 0.047, 0.00197],
    [-0.064, 0.052, 0.00067],
    [-0.059, 0.051, 0.00049],
    [0.084, 0.012, 0.00143],
    [0.09, 0.008, 0.00064],
    [0.088, 0.018, 0.00038],
    [0.039, -0.093, 0.00118],
    [-0.079, -0.054, 0.00242],
    [-0.084, -0.059, 0.00053],
    [-0.074, -0.064, 0.00072],
    [0.034, 0.093, 0.00061],
  ]) {
    probe.set(origin.clone().add(new V(x, y, 0.3)), new V(0, 0, -1))
    const hit = probe.intersectObject(head, false)[0]
    if (!hit) continue
    const n = hit.face.normal.clone().transformDirection(head.matrixWorld)
    if (n.z < 0) n.negate()
    const anchor = hit.point.sub(origin).addScaledVector(n, r * 0.25)
    const o = mesh(rose, bead, dew, ...anchor.toArray())
    o.quaternion.setFromUnitVectors(new V(0, 0, 1), n)
    o.scale.set(r, r * 0.96, r * 0.72)
  }
  const heart = mesh(rose, new T.SphereGeometry(0.096, 30, 18), tone('#46041a'), 0, 0, -0.013)
  heart.rotation.copy(head.rotation)
  heart.scale.set(1, 1, 0.43)
  const stem = tone('#34471c', 0.67)
  mesh(
    rose,
    tube(
      [
        [0, 0, 0],
        [-0.025, -0.229, -0.007],
        [-0.174, -0.551, -0.072],
        [-0.5, -0.862, -0.42],
        [-0.72, -1.41, -0.56],
      ],
      0.009,
      10,
    ),
    stem,
  )
  const leaf = leaflet(true),
    finish = leafFinish(m)
  for (const [x, y, z, a, b, s] of [
    [-0.021, -0.105, -0.065, -1.22, 0.18, 0.305],
    [-0.02, -0.124, -0.015, 1.39, -0.5, 0.28],
    [-0.026, -0.21, -0.126, -1.86, -0.18, 0.25],
    [-0.066, -0.33, -0.107, 1.82, -0.21, 0.306],
    [-0.01, -0.055, -0.067, 0.79, -0.25, 0.245],
  ]) {
    const l = mesh(rose, leaf, finish, x, y, z)
    l.rotation.set(-0.32, b, a)
    l.scale.setScalar(s)
  }
  const tie = add(rose, new T.Group(), -0.02, -0.174, 0.011)
  const velvet = new T.MeshPhysicalMaterial({
    color: '#710926',
    roughness: 0.84,
    side: T.DoubleSide,
    sheen: 1,
    sheenColor: '#ed6078',
    sheenRoughness: 0.56,
    bumpMap: m.pile,
    bumpScale: 0.00046,
  })
  velvet.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    vec3 pile=texture2D(bumpMap,vBumpMapUv).rgb;
    float fresnel=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
    outgoingLight=outgoingLight*(.33+pile.r*1.57)+pile*vec3(.087,.065,.059)+vec3(.26,.044,.069)*fresnel*(.4+pile.r);
    #include <opaque_fragment>`,
    )
  }
  const edge = tone('#bb5160', 0.52, 0.24, { side: T.DoubleSide })
  const knot = mesh(tie, new T.SphereGeometry(1, 32, 24), velvet)
  knot.rotation.z = 0.26
  const positions = knot.geometry.attributes.position
  for (let i = 0; i < positions.count; i++) {
    const u = positions.getX(i),
      v = positions.getY(i)
    positions.setZ(
      i,
      positions.getZ(i) * (1 + 0.09 * Math.sin(12 * u + v * 2) + 0.055 * Math.cos(13 * v - u * 3)),
    )
  }
  knot.geometry.computeVertexNormals()
  const loops = [-1, 1].map((s) => bight(tie, s, velvet, edge))
  const charm = add(tie, new T.Group(), 0.002, -0.027, 0.039)
  const gleam = medallion(charm, m)
  const bail = mesh(tie, new T.TorusGeometry(0.013, 0.0016, 8, 28), m.brass, 0, -0.013, 0.031)
  bail.rotation.y = 1.08
  // The departing guard petal has the same velvet shader as its neighbours.
  // Its curved outer lip folds back and catches the warm light as it banks.
  const blade = patch(32, 26, (u, v) => {
    const s = 2 * u - 1,
      edge = s * s,
      end = step(0.64, 1, v)
    const w = (0.065 + 0.565 * Math.pow(Math.sin(v * pi), 0.41)) * (0.48 + 0.96 * v)
    const vein = 0.012 * Math.sin(21 * s + v * 2) + 0.024 * Math.cos(s * 7 + v * 1.43)
    const c = (0.097 + 0.98 * Math.pow(v, 0.94)) * (1 - 0.2 * edge)
    return [
      w * s + 0.065 * Math.sin(pi * v),
      0.33 * edge * w -
        0.123 * Math.sin(pi * v) -
        0.097 * end +
        0.047 * Math.sin(s * 4 + v * 3) * v +
        vein * v,
      v - 0.5 - 0.14 * edge * v + 0.065 * v * v * Math.sin(6 * s + 0.8) + vein * end,
      [c, c * (0.74 + 0.53 * end), c * (0.86 + 0.36 * end)],
    ]
  })
  const fall = mesh(scene, blade, red)
  fall.scale.set(0.074, 0.081, 0.088)
  const contact = m.shadow(scene, 0, 0.009, 0, 0.167, 0.122)
  contact.material = contact.material.clone()
  const key = add(scene, new T.PointLight('#ffb26e', 0.32, 0.73, 1.7), -1.71, 1.48, 3.15)
  return (p, t) => {
    rose.visible = p < 2
    if (!rose.visible) {
      key.intensity = 0
      fall.visible = false
      contact.visible = false
      return
    }
    const slide = step(0.16, 0.235, p)
    const flat = step(0.288, 0.306, p)
    key.intensity = (0.23 + 0.013 * Math.sin(t * 5)) * (1 - step(0.4, 0.81, p))
    // A breeze passes through the stem. The tied silk follows until its
    // weight transfers to the falling knot.
    const sway =
      (1 - step(0.12, 0.24, p)) * (0.0037 * Math.sin(1.57 * t) + 0.0015 * Math.sin(0.68 * t))
    rose.position.x = origin.x + sway
    rose.rotation.z = -1.84 * sway
    pin(p, tie.position)
    knot.scale.set(0.032 + 0.011 * slide, 0.034 - 0.023 * slide, 0.027 - 0.015 * slide)
    knot.rotation.z = 0.26 - 0.53 * slide
    loops.forEach((fn) => fn(p))
    charm.position.set(0.002, -0.027 + 0.015 * slide, 0.039 - 0.009 * slide)
    bail.position.set(0.002, charm.position.y + 0.014, charm.position.z - 0.009)
    gleam.value = 0.22 * Math.cos(t * 1.5) + 0.36 * Math.sin(p * 38)
    charm.rotation.set(
      -0.055 * Math.sin(t * 2) * (1 - flat) - (flat * pi) / 2,
      (-0.32 + 0.07 * Math.sin(t * 1.58) + slide * 0.39) * (1 - flat),
      0.042 * Math.sin(t * 2.5) * (1 - flat) + pendulum(p),
    )
    const f = step(0.29, 0.622, p)
    fall.visible = true
    fall.position.copy(looseAt(p))
    const clearance = fall.position.y - 0.018
    contact.visible = clearance < 0.29
    contact.material.opacity = 0.79 * (1 - step(0, 0.29, clearance))
    contact.scale.setScalar(1 + clearance * 6)
    contact.position.set(fall.position.x + clearance * 0.38, 0.009, fall.position.z)
    fall.rotation.set(
      (1 - f) * 1.31 + Math.sin(tau * f) * 1.32,
      f * 6.8 - 0.48 * (1 - f),
      0.32 * (1 - f) + Math.sin(tau * f) * 0.81 + 0.11 * Math.sin(step(0.6, 0.67, p) * tau),
    )
  }
}
