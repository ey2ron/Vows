import { pin, ribbonMotion, crossing } from './silk'
import * as T from 'three'
import { V, add, mesh, tone, tube, patch, step, pi, tau } from './kit'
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
// Opposing selvages traced in the supplied bow's proportions. The third
// coordinate lifts the fronts over the returns and recessed tails.
const unit = 0.00048
const ribbonHalfWidth = 76 * unit
const bow = {
  leftLoop: [
    [374, 301, 395, 275, 0],
    [292, 280, 358, 186, 42],
    [185, 231, 299, 108, 62],
    [137, 172, 217, 68, 38],
    [160, 159, 246, 57, -22],
    [202, 156, 301, 30, -58],
    [290, 220, 366, 139, -68],
    [379, 299, 401, 275, -24],
    [438, 399, 518, 348, -15],
    [498, 505, 601, 438, 11],
    [572, 617, 681, 537, -14],
  ],
  rightLoop: [
    [388, 273, 407, 309, 0],
    [498, 233, 500, 339, 43],
    [604, 204, 596, 349, 55],
    [675, 202, 665, 352, 28],
    [674, 205, 658, 358, -13],
    [659, 154, 628, 333, -53],
    [553, 186, 510, 321, -69],
    [383, 277, 397, 309, -24],
    [247, 292, 322, 358, -10],
    [130, 331, 183, 430, 19],
    [23, 375, 65, 515, -12],
  ],
}
function bowShape(side, n) {
  const controls = side > 0 ? bow.leftLoop : bow.rightLoop
  const centers = [],
    widths = []
  for (const [x1, y1, x2, y2, z] of controls) {
    centers.push(new V((x1 + x2) / 2 - 392, 291 - (y1 + y2) / 2, z).multiplyScalar(unit))
    widths.push(new V((x2 - x1) / 2, (y1 - y2) / 2, 0).multiplyScalar(unit))
  }
  centers[0].set(0, 0, 0)
  const curve = new T.CatmullRomCurve3(centers)
  const span = new T.CatmullRomCurve3(widths, false, 'catmullrom')
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = curve.getUtoTmapping(i / n)
    return {
      center: curve.getPoint(t),
      width: span.getPoint(t),
      section: t * (controls.length - 1),
    }
  })
}

// Two bights. The centreline pays out into a loose end. Width, twist and
// camber travel with it so the selvage stays attached when the loops collapse.
function bight(root, side, silk, edge) {
  const n = 120,
    w = 24
  const cloth = mesh(
    root,
    patch(w, n, (u, v) => [u, v, 0]),
    silk,
  )
  const trims = [-1, 1].map(() =>
    mesh(
      root,
      patch(1, n, (u, v) => [u, v, 0]),
      edge,
    ),
  )
  const shape = bowShape(side, n)
  const rest = shape.map((k) => k.center)
  // Model the broad satin reflection from the raised faces and the
  // shadow between the two layers of each loop in fabric coordinates.
  const luster = new T.BufferAttribute(new Float32Array((n + 1) * (w + 1)), 1)
  cloth.geometry.setAttribute('luster', luster)
  const sample = ribbonMotion(rest, side, shape, ribbonHalfWidth)
  const path = rest.map((p) => p.clone())
  const v = new V(),
    cross = new V()
  const xyz = new V()
  const material = rest.map(() => ({ section: 0, release: 0 }))
  const widths = rest.map(() => new V())
  let last = -1
  function update(p) {
    const tick = Math.min(p, 0.47)
    if (last === tick) return
    last = tick
    sample(p, path, widths, material)
    for (let k = 0; k < 3; k++)
      for (let i = 1; i < n; i++) path[i].lerp(xyz.lerpVectors(path[i - 1], path[i + 1], 0.5), 0.53)
    for (let i = 0; i <= n; i++) {
      const s = i / n,
        center = path[i]
      v.subVectors(path[Math.min(n, i + 1)], path[Math.max(i - 1, 0)]).normalize()
      cross.copy(widths[i])
      const { section, release } = material[i]
      function point(geom, k, b) {
        const pinch = Math.exp(-((section - 7) ** 2) * 2.5) + Math.exp(-section * section)
        const ridge = Math.sin(4.4 * b + section * 0.83) * pinch * 8
        const drape = (1 - b * b) * Math.sin(section * 1.36 + 0.63 * b) * 10
        const fold = unit * (ridge + drape + 4 * Math.sin(5 * b + section)) * (1 - release)
        xyz.copy(center).addScaledVector(cross, b)
        xyz.z += fold
        xyz.z += release * cross.length() * 0.095 * Math.sin(4 * b + 7 * s - 16 * p)
        const notch = step(0.86, 1, s) * (1 - Math.abs(b))
        xyz.addScaledVector(v, -unit * 59 * notch)
        const floor = -1.465 - root.position.y
        xyz.y = Math.max(xyz.y, floor + 0.003 * Math.cos(8 * s + 3 * b))
        geom.attributes.position.setXYZ(k, xyz.x, xyz.y, xyz.z)
      }
      for (let j = 0; j <= w; j++) {
        const k = i * (w + 1) + j
        const b = (j * 2) / w - 1
        const band = (d, width) => Math.exp(-((d / width) ** 2))
        const front = band(section - (side > 0 ? 2.12 : 1.92) + 0.28 * b, 0.5) * (1 - 0.63 * b * b)
        const tailLight =
          side > 0
            ? band(b + 0.12 - 0.28 * Math.sin(section * 3), 0.45) * band(section - 8.03, 0.92)
            : band(section - 8.25 - 0.26 * b, 0.34) * (1 - 0.75 * b * b)
        const shade = band(section - 4.3, 1.12) + 0.58 * band(section - 0.57, 0.39)
        luster.setX(k, (front + tailLight - shade) * (1 - release))
        point(cloth.geometry, k, b)
      }
      trims.forEach((o, k) => {
        point(o.geometry, 2 * i, k ? 1 : -1)
        point(o.geometry, 2 * i + 1, k ? 1.004 : -1.004)
      })
    }
    luster.needsUpdate = true
    for (const o of [cloth, ...trims]) {
      o.geometry.attributes.position.needsUpdate = true
      o.geometry.computeVertexNormals()
      o.frustumCulled = false
    }
  }
  return { update, seam: cloth.geometry.attributes.position }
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
  const silk = new T.MeshPhysicalMaterial({
    color: red.color,
    roughness: 0.27,
    side: T.DoubleSide,
    anisotropy: 0.81,
    sheen: 0.42,
    sheenColor: red.sheenColor,
    sheenRoughness: 0.31,
    specularColor: '#f58997',
    envMapIntensity: 0.82,
  })
  // The UVs travel with the cloth. A broad reflection runs across the
  // warp as each fold turns, with fine threads visible only up close.
  silk.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute float luster; varying float foldLight;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n foldLight=luster;',
      )
    shader.fragmentShader =
      'varying float foldLight;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec3 eyeDir = normalize(vViewPosition);
      vec3 halfDir = normalize(eyeDir + normalize(vec3(-.52,.72,.63)));
      vec3 weft = normalize(material.anisotropyT);
      float across = dot(halfDir,weft);
      float along = dot(halfDir,cross(normal,weft));
      float silkBand = exp(-6.*across*across - 36.*along*along);
      float thread = vUv.x * 70.;
      float weave = 1.+.048*cos(6.283185*thread)*(1.-smoothstep(.15,.52,fwidth(thread)));
      float shine = .29*silkBand+.4*pow(silkBand,6.)+.49*pow(max(0.,foldLight),1.65);
      outgoingLight = (outgoingLight*.72 + diffuseColor.rgb*(.03+shine))*weave;
      outgoingLight *= 1.+.69*min(foldLight,0.);
      outgoingLight += vec3(.047,.014,.016)*shine*shine;
      #include <opaque_fragment>`,
      )
  }
  const edge = tone(red.color, 0.36, 0, { side: T.DoubleSide })
  // Fold a strip over the two returns. Unroll that same fabric into
  // the bridge between the released ends, keeping both edges connected.
  const knot = mesh(
    tie,
    patch(24, 36, (u, v) => [u, v, 0]),
    silk,
  )
  knot.geometry.setAttribute('luster', new T.BufferAttribute(new Float32Array(25 * 37), 1))
  knot.frustumCulled = false
  const left = new V(),
    right = new V()
  function unwrap(p) {
    const open = crossing(p)
    const pos = knot.geometry.attributes.position
    for (let i = 0; i <= 36; i++) {
      const t = i / 36
      const a = tau * (t - 0.5)
      for (let j = 0; j <= 24; j++) {
        // Match each selvage to its moving end, including the twist.
        left.fromBufferAttribute(loops[0].seam, 24 - j)
        right.fromBufferAttribute(loops[1].seam, j)
        const b = j / 12 - 1
        const r =
          (0.014 + 0.0012 * Math.cos(7 * b + a)) * (1 - 0.12 * step(0.04, 0.145, p) + 0.22 * open)
        const x = b * 0.013 + 0.003 * Math.sin(a)
        const y = r * Math.sin(a) - b * 0.003
        const bend = 4 * t * (1 - t)
        // Keep the seams sewn together throughout the unroll.
        const blend = open + (1 - open) * (1 - step(0, 0.38, bend))
        pos.setXYZ(
          i * 25 + j,
          x * (1 - blend) + (left.x * (1 - t) + right.x * t - (0.013 + b * 0.008) * bend) * blend,
          y * (1 - blend) + (left.y * (1 - t) + right.y * t + (0.014 - b * 0.005) * bend) * blend,
          (r * Math.cos(a) + 0.008) * (1 - blend) +
            (left.z * (1 - t) + right.z * t + 0.009 * bend) * blend,
        )
      }
    }
    pos.needsUpdate = true
    knot.geometry.computeVertexNormals()
  }
  const loops = [-1, 1].map((s) => bight(tie, s, silk, edge))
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
    key.intensity = (0.23 + 0.013 * Math.sin(t * 5)) * (1 - step(0.4, 0.81, p))
    // A breeze passes through the stem. The tied silk follows until its
    // last fold slips free.
    const sway =
      (1 - step(0.12, 0.24, p)) * (0.0037 * Math.sin(1.57 * t) + 0.0015 * Math.sin(0.68 * t))
    rose.position.x = origin.x + sway
    rose.rotation.z = -1.84 * sway
    pin(p, tie.position)
    loops.forEach((loop) => loop.update(p))
    unwrap(p)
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
