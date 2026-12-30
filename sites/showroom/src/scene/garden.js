import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { randomSequence } from './materials.js'

const V = T.Vector3
const point = (...p) => new V(...p)
const up = point(0, 1, 0),
  front = point(0, 0, 1)
const { sin, cos, PI, pow, abs } = Math
const mix = T.MathUtils.lerp

// A gently rippled petal surface. The fine veins diverge from the heel
// of each petal, so the grain follows the curl all the way to its lip.
function velvet() {
  const rand = randomSequence(447)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const ctx = canvas.getContext('2d'),
    img = ctx.createImageData(256, 256)
  for (let i = 0; i < 65536; i++) {
    const u = (i % 256) / 128 - 1,
      v = 1 - Math.floor(i / 256) / 256
    const a = Math.atan2(u, 0.92 + v * 0.43) + 0.017 * sin(9 * v + u * 5)
    const ribs = sin(119 * a) + 0.58 * sin(247 * a + v * 4) + 0.32 * cos(416 * a)
    const value = 128 + 12 * ribs + 31 * (rand() - 0.5)
    img.data.set([value, value, value, 255], i * 4)
  }
  ctx.putImageData(img, 0, 0)
  return new T.CanvasTexture(canvas)
}

// Every blossom turns at its calyx. Each leaf has its own flexible joint
// at the petiole. Store these before batching so the plant stays three draws.
function hinge(g, root, flex) {
  const a = new Float32Array(g.attributes.position.count * 4)
  if (root)
    for (let i = 0; i < a.length; i += 4) {
      a[i] = root.x
      a[i + 1] = root.y
      a[i + 2] = root.z
      a[i + 3] = flex
    }
  g.setAttribute('joint', new T.BufferAttribute(a, 4))
}

const sway = `
 uniform vec2 wind;
 attribute vec4 joint;
 // The lower cane is rooted and the turn across the marble rim is braced.
 // Thin shoots beyond the ledge react later and travel farther.
 vec3 caneMotion(vec3 p){
   float drop=max(0.,.78-p.y);
   float exposure=smoothstep(.302,.481,length(p.xz));
   float flex=smoothstep(.028,.21,p.y)*(.0018+exposure*(.004+.032*drop));
   float t=wind.x+.76-4.34-3.2*drop+1.33*p.x;
   float push=sin(t)+.29*sin(1.83*t-.92)+.15*cos(2.6*t+.55);
   return vec3(push,.16*sin(t+.59),.41*cos(t*.85+.37))*flex*wind.y;
 }
 mat3 nod(vec3 origin,float type){
   float gust=wind.x+.76-4.34-3.2*(.78-origin.y)+1.33*origin.x;
   float phase=dot(origin,vec3(17.,3.,11.));
   float petal=.046*sin(gust-.36)+.014*sin(1.86*gust+phase);
   float leaf=.089*sin(gust)+.053*sin(2.47*gust+phase)+.021*sin(4.2*gust-phase);
   float f=smoothstep(.02,.18,origin.y)*wind.y;
   float a=-mix(petal,leaf,step(.5,type))*f;
   float b=(type>0. ? .083 : .025)*sin(1.38*gust+phase)*f;
   float sa=sin(a),ca=cos(a),sb=sin(b),cb=cos(b);
   return mat3(ca,sa,0.,-sa*cb,ca*cb,sb,sa*sb,-ca*sb,cb);
 }
`

function inWind(material, wind) {
  const before = material.onBeforeCompile
  material.onBeforeCompile = (s, renderer) => {
    before.call(material, s, renderer)
    s.uniforms.wind = wind
    s.vertexShader =
      sway +
      s.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          `#include <beginnormal_vertex>
       if(joint.w!=0.)objectNormal=nod(joint.xyz,joint.w)*objectNormal;`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
       if(joint.w==0.)transformed+=caneMotion(position);
       else transformed=joint.xyz+caneMotion(joint.xyz)+nod(joint.xyz,joint.w)*(position-joint.xyz);`,
        )
  }
  material.customProgramCacheKey = () => 'climbing-rose-' + material.type
}

export function dressPedestal(stand, palette, wind) {
  const plant = new T.Group()
  plant.name = 'Olive Grove · climbing garden rose'
  stand.add(plant)
  const rng = randomSequence(71577),
    rand = (a, b) => mix(a, b, rng())
  const stems = [],
    leaves = [],
    petals = [],
    flowers = []
  const green = [0x466039, 0x5e764a, 0x788853, 0x526840, 0x6d8054]
  const radial = (p) => point(p.x, 0, p.z).normalize()

  // Keep each blade rooted on its own petiole. The fine, irregular teeth
  // catch light on the outside of a curved leaflet.
  function blade(origin, dir, len, width, normal, shade, sepal = false) {
    const tangent = dir.clone().normalize()
    const across = tangent
      .clone()
      .cross(normal)
      .normalize()
      .applyAxisAngle(tangent, rand(-0.57, 0.57))
    const face = across.clone().cross(tangent)
    const bow = rand(-0.15, 0.14),
      arch = rand(0.08, 0.19),
      twist = rand(-0.43, 0.43)
    const sag = sepal ? 0.04 : rand(0.11, 0.33)
    const onRim = !sepal && origin.y >= 0.769 && Math.hypot(origin.x, origin.z) < 0.389
    const geo = new T.PlaneGeometry(1, 1, 6, sepal ? 10 : 24)
    const { uv, position } = geo.attributes,
      colors = []
    for (let i = 0; i < uv.count; i++) {
      const s = uv.getX(i) * 2 - 1,
        t = uv.getY(i)
      const oval = pow(Math.max(0, sin(PI * t)), sepal ? 0.97 : 0.72) * (1.25 - 0.55 * t)
      const tooth = sepal ? 0 : (((i / 7) | 0) % 2) * 0.048 * abs(s) ** 4
      const p = origin
        .clone()
        .addScaledVector(tangent, len * t)
        .addScaledVector(across, len * (s * width * oval * (1 + tooth) + bow * t * t))
        .addScaledVector(face, len * oval * (arch + 0.065 * abs(s) + twist * s * (t - 0.44)))
        .addScaledVector(up, -len * sag * t * t)
      // Let low leaves rest on the marble, with room for their wind arc.
      if (onRim) p.y = Math.max(p.y, 0.769 + 0.19 * len * t + 0.003 * oval)
      position.setXYZ(i, p.x, p.y, p.z)
      const k = (0.52 + 0.57 * t) * (1 + 0.08 * s - 0.06 * s * s)
      colors.push(shade.r * k, shade.g * k, shade.b * k)
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    hinge(geo, origin, sepal ? -1 : 1)
    geo.computeVertexNormals()
    leaves.push(geo)
  }

  // Taper the cane and the finer, newer shoots towards their tips.
  function stem(points, radius, tip = radius * 0.46) {
    const curve = new T.CatmullRomCurve3(points)
    const segments = Math.max(6, (points.length - 1) * 8)
    const sides = radius > 0.002 ? 8 : 5
    const tube = new T.TubeGeometry(curve, segments, radius, sides, false)
    const pos = tube.attributes.position
    for (let i = 0; i <= segments; i++) {
      const t = i / segments,
        p = curve.getPointAt(t)
      for (let j = 0; j <= sides; j++) {
        const n = i * (sides + 1) + j
        const v = new V().fromBufferAttribute(pos, n).lerp(p, t * (1 - tip / radius))
        pos.setXYZ(n, v.x, v.y, v.z)
      }
    }
    hinge(tube, null, 0)
    stems.push(tube)
    return curve
  }

  // Cross-section of the marble, including the wider foot and projecting lip.
  // Only the rooted cane follows it. The free tips fall under their own weight.
  const profile = [
    [0, 0.369],
    [0.04, 0.37],
    [0.08, 0.327],
    [0.15, 0.286],
    [0.62, 0.284],
    [0.68, 0.329],
    [0.704, 0.371],
    [0.765, 0.37],
  ]
  function support(p) {
    const k = profile.findIndex((stop) => stop[0] >= p.y)
    if (k <= 0) return p
    const [y0, r0] = profile[k - 1],
      [y1, r1] = profile[k]
    const clearance = mix(r0, r1, (p.y - y0) / (y1 - y0)) + 0.007
    const r = Math.hypot(p.x, p.z)
    if (r < clearance) p.addScaledVector(radial(p), clearance - r)
    return p
  }
  const rise = [
    [-0.165, -0.004, 0.348],
    [-0.211, 0.061, 0.301],
    [-0.208, 0.142, 0.225],
    [-0.196, 0.214, 0.219],
    [-0.218, 0.273, 0.2],
    [-0.273, 0.358, 0.136],
    [-0.281, 0.439, 0.106],
    [-0.268, 0.529, 0.158],
    [-0.28, 0.592, 0.203],
    [-0.302, 0.668, 0.197],
    [-0.318, 0.725, 0.222],
    [-0.31, 0.772, 0.205],
    [-0.304, 0.777, 0.116],
    [-0.366, 0.791, 0.144],
    [-0.418, 0.748, 0.172],
    [-0.449, 0.679, 0.161],
    [-0.446, 0.604, 0.195],
    [-0.482, 0.534, 0.23],
    [-0.492, 0.406, 0.203],
    [-0.518, 0.331, 0.173],
  ]
  const cane = stem(
    rise.map((p) => support(point(...p))),
    0.006,
    0.00125,
  )
  // Attach at actual branch junctions, not at arbitrary points in space.
  function fork(parent, knot, points, thickness) {
    return stem(
      [parent.points[knot], ...points.map((p) => support(point(...p)))],
      thickness,
      0.0009,
    )
  }
  const frontSpray = fork(
    cane,
    10,
    [
      [-0.246, 0.736, 0.31],
      [-0.192, 0.701, 0.354],
      [-0.195, 0.606, 0.353],
      [-0.161, 0.537, 0.336],
      [-0.102, 0.51, 0.326],
      [-0.074, 0.444, 0.325],
    ],
    0.0034,
  )
  const outside = fork(
    cane,
    6,
    [
      [-0.341, 0.471, 0.126],
      [-0.392, 0.549, 0.114],
      [-0.409, 0.61, 0.084],
    ],
    0.003,
  )
  const low = fork(
    cane,
    3,
    [
      [-0.216, 0.201, 0.268],
      [-0.142, 0.173, 0.29],
      [-0.119, 0.129, 0.307],
    ],
    0.0028,
  )
  const side = fork(
    cane,
    4,
    [
      [-0.287, 0.277, 0.125],
      [-0.331, 0.332, 0.096],
      [-0.364, 0.354, 0.056],
    ],
    0.0026,
  )
  const rim = fork(
    cane,
    12,
    [
      [-0.316, 0.789, 0.189],
      [-0.236, 0.779, 0.231],
      [-0.158, 0.774, 0.271],
      [-0.094, 0.777, 0.313],
    ],
    0.0026,
  )

  // A blossom grows around a local axis from a joined calyx. The overlapping
  // inner petals form a tight spiral. Outer petals turn back at the rim.
  function rose(branch, knot, xyz, direction, radius, open, base) {
    const center = point(...xyz),
      axis = point(...direction).normalize()
    const spin = new T.Quaternion().setFromUnitVectors(front, axis)
    const neck = center.clone().addScaledVector(axis, -radius * 0.62)
    const anchor = branch.points[knot]
    const elbow = anchor
      .clone()
      .lerp(neck, 0.55)
      .addScaledVector(axis, -radius * 0.19)
      .addScaledVector(up, radius * 0.11)
    stem([anchor, elbow, neck], 0.0029, 0.0039)
    const bud = open < 0.24
    flowers.push({
      p: center.clone().addScaledVector(axis, 0.1 * radius),
      r: radius * (bud ? 0.68 : 1.01),
    })
    for (let j = 0; j < 5; j++) {
      const t = (2 * PI * j) / 5
      const out = point(cos(t), sin(t), 0).applyQuaternion(spin)
      const dir = out.clone().addScaledVector(axis, bud ? 1.53 : 0.43)
      blade(neck, dir, radius * (bud ? 1.24 : 0.77), 0.132, out, new T.Color(0x64753b), true)
    }
    const layers = bud ? [4, 4, 3, 3] : open > 0.7 ? [6, 6, 5, 5, 4, 4, 3, 3] : [5, 5, 4, 4, 3, 3]
    const offset = rand(0, 2 * PI)
    const wine = new T.Color(base)
    const edge = new T.Color(0xe54c66),
      core = new T.Color(0x39041b)
    // Close the throat behind the innermost spiral, even seen end-on.
    const heart = new T.SphereGeometry(radius * 0.102, 12, 10)
    const c = center.clone().addScaledVector(axis, radius * (0.4 + 0.25 * (1 - open)))
    heart.translate(c.x, c.y, c.z)
    const fill = new Float32Array(heart.attributes.position.count * 3)
    for (let i = 0; i < fill.length; i += 3) core.toArray(fill, i)
    heart.setAttribute('color', new T.BufferAttribute(fill, 3))
    hinge(heart, neck, -1)
    petals.push(heart)
    for (let row = 0; row < layers.length; row++) {
      const n = layers[row],
        inside = row / (layers.length - 1),
        outside = 1 - inside
      const ring = (0.09 + 0.91 * outside) * (0.56 + 0.44 * open)
      for (let j = 0; j < n; j++) {
        const angle = offset + row * 2.4 + (2 * PI * j) / n + rand(-0.088, 0.088)
        const width = rand(4.48, 5.24) / n
        const roll = rand(0.205, 0.318) * open * outside ** 1.49
        const lift = rand(-0.1, 0.083) * (0.28 + 0.72 * outside)
        const hue = wine
          .clone()
          .lerp(core, 0.15 * inside)
          .multiplyScalar(rand(0.81, 1.08))
        const shift = rand(-0.32, 0.32)
        const detail = radius > 0.05 && row < 3
        const g = new T.PlaneGeometry(1, 1, detail ? 34 : 18, detail ? 19 : 12)
        const { uv, position } = g.attributes
        const colors = []
        for (let i = 0; i < position.count; i++) {
          const x = uv.getX(i) * 2 - 1,
            t = uv.getY(i)
          const lip = t ** 4
          const shoulder = pow(abs(x), 3)
          const a =
            angle +
            x * width * (0.58 + 0.42 * sin(t * 1.92) - 0.032 * lip) +
            0.46 * t * (0.56 + inside)
          const frill =
            0.023 * sin(x * 11 + angle) + 0.014 * sin(x * 17 - angle) + 0.034 * cos(x * 4.2 + angle)
          const fold =
            (0.038 * sin(4 * x + angle) + 0.105 * x) * t - 0.095 * shoulder * t * Math.max(x, 0)
          const curl = roll * (1 - 0.46 * shoulder)
          // Young flowers close to a point. Mature ones have a broad, rounded cup.
          const cup =
            0.12 +
            0.626 * sin(t * 2.32) +
            (0.206 - 0.11 * inside) * t +
            (0.068 + 0.16 * (1 - open)) * sin(PI * Math.sqrt(t)) -
            0.42 * (1 - open) ** 2 * lip
          const r = ring * (cup + fold + lip * (curl + 0.7 * frill - 0.038 * shoulder))
          const z =
            -0.62 +
            (1.27 + 0.25 * (1 - open) - outside * 0.172 * open + lift) * sin(1.48 * t) -
            0.261 * t * pow(abs(x), 2.35) -
            curl * lip +
            lip * (frill - 0.04 * Math.exp(-((x - shift) ** 2) * 90))
          const p = point(r * cos(a), r * sin(a), z)
            .multiplyScalar(radius)
            .applyQuaternion(spin)
            .add(center)
          position.setXYZ(i, p.x, p.y, p.z)
          const rim = pow(t, 8) * (0.165 + 0.165 * outside) * (1 - 0.56 * x * x)
          const c = core
            .clone()
            .lerp(hue, 0.18 + 0.82 * t ** 0.84)
            .lerp(edge, rim)
          const veins = 0.038 * sin(31 * x + 1.4 * t + angle) + 0.028 * sin(18 * x - t - angle)
          c.multiplyScalar(
            (0.44 + 0.56 * t) * (1 - 0.46 * inside ** 2) * (1 - 0.25 * x * x + veins),
          )
          colors.push(c.r, c.g, c.b)
        }
        g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
        hinge(g, neck, -1)
        g.computeVertexNormals()
        petals.push(g)
      }
    }
  }

  // A loose group at the lip, a smaller flower on the downward shoot,
  // and two young buds. Keep the front of the stand mostly bare.
  rose(cane, 13, [-0.44, 0.719, 0.302], [-0.155, 0.58, 1], 0.087, 0.99, 0x950f32)
  rose(cane, 14, [-0.538, 0.748, 0.196], [-0.78, 0.53, 0.48], 0.059, 0.52, 0x800d2c)
  rose(frontSpray, 3, [-0.233, 0.635, 0.397], [0.39, 0.08, 1], 0.062, 0.81, 0x8c1432)
  rose(cane, 17, [-0.493, 0.497, 0.275], [-0.5, -0.35, 0.88], 0.057, 0.65, 0xa31a40)
  rose(cane, 4, [-0.255, 0.287, 0.263], [-0.6, 0.52, 0.76], 0.046, 0.32, 0x790b2b)
  rose(outside, 3, [-0.423, 0.651, 0.127], [-0.45, 0.92, 0.32], 0.037, 0.13, 0x951329)
  rose(frontSpray, 5, [-0.1, 0.478, 0.361], [0.16, -0.84, 0.51], 0.031, 0.12, 0x751026)

  // Rose leaves grow in groups of three. Alternate fuller side shoots
  // with short leaves near the flowers and fine new growth at the tips.
  function spray(branch, count, scale) {
    for (let i = 0; i < count; i++) {
      const t = (i + rand(0.12, 0.82)) / count
      const node = branch.getPointAt(t)
      const tangent = branch.getTangentAt(t)
      const out = radial(node).lerp(front, 0.34).normalize()
      const lateral = tangent.clone().cross(out).normalize()
      const axis = tangent
        .clone()
        .multiplyScalar(rand(0.3, 0.91))
        .addScaledVector(out, rand(0.2, 0.69))
        .addScaledVector(lateral, (i % 2 ? 1 : -1) * rand(0.68, 1.34))
      if (node.y < 0.075) axis.y = Math.max(0.14, axis.y)
      if (node.y > 0.695) axis.y = Math.min(0.31, axis.y)
      axis.normalize()
      const len = scale * rand(0.79, 1.13) * (1 - 0.36 * t ** 4)
      const petiole = node
        .clone()
        .addScaledVector(axis, len * 0.43)
        .addScaledVector(out, len * 0.08)
      if (branch === rim) petiole.y = Math.max(0.778, petiole.y)
      const mid = node.clone().lerp(petiole, 0.58).addScaledVector(up, 0.003)
      const fan = axis.clone().cross(out).normalize().applyAxisAngle(axis, rand(-0.54, 0.54))
      const shade = new T.Color(green[Math.floor(rng() * green.length)])
      if (t > 0.79) shade.lerp(new T.Color(0x9eaa63), 0.31)
      function leaflet(start, d, size) {
        const tip = start.clone().addScaledVector(d, size)
        const middle = start.clone().lerp(tip, 0.54)
        if (flowers.some(({ p, r }) => p.distanceTo(middle) < r + 0.009 || p.distanceTo(tip) < r))
          return false
        blade(start, d, size, rand(0.227, 0.325), out, shade)
        return true
      }
      const terminal = leaflet(petiole, axis, len * 0.77)
      let pair = false
      if (i % 4 !== 2) {
        for (let flip of [-1, 1]) {
          const lateralDir = axis
            .clone()
            .multiplyScalar(0.32)
            .addScaledVector(fan, flip * 0.93)
            .addScaledVector(out, 0.25)
            .normalize()
          if (leaflet(mid, lateralDir, len * rand(0.48, 0.66))) pair = true
        }
      }
      if (terminal) stem([node, mid, petiole], 0.00156, 0.00084)
      else if (pair) stem([node, mid], 0.00124, 0.00083)
    }
  }
  spray(cane, 26, 0.099)
  spray(frontSpray, 8, 0.079)
  spray(outside, 5, 0.084)
  spray(low, 4, 0.071)
  spray(side, 5, 0.081)
  spray(rim, 7, 0.077)
  // Short lateral growth breaks up the silhouette above the falling shoots.
  const crest = fork(
    cane,
    13,
    [
      [-0.374, 0.817, 0.183],
      [-0.405, 0.831, 0.192],
      [-0.455, 0.816, 0.212],
    ],
    0.0025,
  )
  spray(crest, 3, 0.061)
  const spill = fork(
    frontSpray,
    1,
    [
      [-0.289, 0.741, 0.315],
      [-0.323, 0.688, 0.339],
      [-0.31, 0.638, 0.361],
    ],
    0.0024,
  )
  spray(spill, 4, 0.066)
  for (const branch of [cane, side, rim, low, crest, spill, frontSpray]) {
    const tip = branch.getPointAt(1)
    const dir = branch.getTangentAt(1).addScaledVector(radial(tip), 0.43)
    blade(tip, dir, rand(0.033, 0.051), 0.265, front, new T.Color(0x8c9e59))
  }

  const root = cane.getPointAt(0.014)
  blade(root, point(-0.91, 0.47, 0.18), 0.077, 0.32, front, new T.Color(0x516335))
  blade(root, point(0.43, 0.59, 0.32), 0.058, 0.28, front, new T.Color(0x788853))

  const silk = new T.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.71,
    side: T.DoubleSide,
    bumpMap: velvet(),
    bumpScale: 0.00021,
    sheen: 0.46,
    sheenColor: 0xa33349,
    sheenRoughness: 0.72,
  })
  // Retain some transmitted wine-red light on the curled backs of the petals.
  silk.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      'totalEmissiveRadiance += diffuseColor.rgb * vec3(.15,.085,.095);',
    )
  }
  const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide })
  inWind(depth, wind)
  for (const [shapes, material] of [
    [
      leaves,
      new T.MeshStandardMaterial({
        map: palette.leaf,
        bumpMap: palette.leaf,
        bumpScale: 0.00044,
        roughness: 0.68,
        vertexColors: true,
        side: T.DoubleSide,
      }),
    ],
    [stems, new T.MeshStandardMaterial({ color: 0x574c27, roughness: 0.84 })],
    [petals, silk],
  ]) {
    const mesh = new T.Mesh(mergeGeometries(shapes), material)
    inWind(material, wind)
    mesh.customDepthMaterial = depth
    mesh.castShadow = true
    mesh.receiveShadow = shapes !== petals
    plant.add(mesh)
    shapes.forEach((g) => g.dispose())
  }
}
