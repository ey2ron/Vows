import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { arches } from '../invitations/lights'
import { basic, patch, pi, tau, step, tone, randomSequence, tube, mesh } from './kit'
const { sin, cos, pow, abs } = Math
// Distant petals can be much smaller than a pixel. Multisampling the
// pigment outside the covered triangle extrapolates negative colours,
// especially on the metal rose. Keep it inside the covered samples.
export function petalColor(shader) {
  for (const stage of ['vertex', 'fragment']) {
    const key = 'color_pars_' + stage
    const code = T.ShaderChunk[key].replaceAll('varying ', 'centroid varying ')
    shader[stage + 'Shader'] = shader[stage + 'Shader'].replace('#include <' + key + '>', code)
  }
}
// Flowers face local +Z. Overlapping petals wrap around an asymmetric spiral.
// The foot of each petal is pinched and dark. Its lip turns out and back down.
export function bloom(seed, detail = 0) {
  const rng = randomSequence(seed),
    parts = []
  const count = [15, 26, 41, 9][detail]
  for (let k = 0; k < count; k++) {
    const f = pow((k + 0.45) / count, 0.73),
      outer = step(0.37, 1, f)
    const angle = k * 2.39996 + (rng() - 0.5) * 0.66
    const extent = (2.34 - 0.99 * f) * (0.93 + 0.15 * rng())
    const size = 0.9 + 0.21 * rng(),
      bend = rng() * tau,
      tilt = (rng() - 0.5) * 0.2
    // The guard petals on a tea rose lean away at unequal angles. Each
    // blade has its own lip, a soft central notch and a rolled shoulder.
    const guard = (detail === 2 ? 1 : 0.58) * (0.31 + 0.69 * outer)
    const notch = 0.14 * sin(bend * 11)
    const roll = 0.53 + 0.38 * cos(3.3 * bend)
    parts.push(
      patch([7, 10, 44, 4][detail], [5, 7, 26, 3][detail], (u, v) => {
        const s = 2 * u - 1,
          edge = pow(abs(s), 2.8),
          lip = step(0.72, 1, v)
        const w = extent * (0.45 + 0.79 * sin(v * 1.97)) * (1 - 0.1 * edge)
        const a = angle + s * w + 0.39 * (v - 0.6) + 0.09 * sin(v * 4 + bend)
        const curl =
          (0.012 + 0.19 * outer) * lip * (1 + 0.25 * sin(6 * s + bend) + 0.2 * sin(11 * s))
        const nick =
          detail === 2 ? 0.036 * Math.exp(-((s - notch) ** 2) * 320) * (1 + 0.7 * cos(bend * 8)) : 0
        const flank = step(0.59, 1, v) * guard * (1 - 0.6 * edge)
        const ripple =
          0.032 * sin(4 * s + bend * 1.7) +
          0.011 * cos(17 * s + bend) +
          0.004 * sin(35 * s + 1.12 * bend)
        const r =
          flank *
            (roll * (0.106 * sin(bend * 2.17) + 0.065 * sin(5 * s + bend * 3)) + ripple - nick) +
          size *
            (0.003 +
              f * (0.17 + 0.65 * sin(v * 1.95)) * (1 - 0.25 * edge + 0.115 * s) +
              curl -
              (1 - outer) * 0.009 * v * v +
              0.026 * sin(3 * s + bend) * v +
              0.041 * f * lip * sin(5 * s + 2 * bend) +
              0.008 * lip * sin(20 * s + bend))
        const height = (0.91 + 0.127 * sin(f * pi) - 0.31 * outer + tilt) * v - 0.19 * edge * v
        const z =
          flank *
            (0.094 * s * cos(2 * bend) + 0.039 * sin(7 * s + bend * 3) + 0.78 * ripple - nick) +
          height -
          0.36 -
          (0.129 + 0.043 * sin(6 * s + bend)) * lip * outer +
          v * v * (0.049 * sin(5 * s + bend) + 0.022 * cos(11 * s + bend) + 0.008 * sin(20 * s)) -
          0.038 * s +
          0.018 * f * lip * Math.sin(17 * s + bend)
        const light =
          (0.018 + 1.07 * pow(v, 3.05)) *
          (0.65 + 0.38 * f) *
          (0.93 + 0.12 * sin(bend)) *
          (1 - 0.44 * edge)
        return [
          cos(a) * r + 0.062 * v * cos(3 * f) * sin(seed),
          sin(a) * r * (0.96 + 0.04 * sin(seed * 0.7)) + 0.039 * v * sin(f * 4 + seed),
          z,
          [light, light * (0.64 + 0.55 * lip), light * (0.93 + 0.3 * lip)],
        ]
      }),
    )
  }
  const merged = mergeGeometries(parts)
  parts.forEach((g) => g.dispose())
  return merged
}
export function leaflet(high = false, distant = false) {
  return patch(high ? 18 : distant ? 2 : 4, high ? 66 : distant ? 3 : 7, (u, t) => {
    const s = 2 * u - 1
    const w = pow(sin(t * pi), 0.76) * (0.36 - 0.11 * t) * (1 + 0.047 * sin(t * 36 * pi + 2 * s))
    const c = (0.37 + 0.56 * sin(t * 2.3)) * (1 - 0.2 * abs(s))
    return [
      w * s,
      t,
      0.18 * sin(pi * t) -
        0.135 * t * t +
        0.111 * abs(s) * sin(pi * t) +
        0.022 * sin(13 * t + 3 * s) * s * s +
        0.032 * s * sin(9 * t),
      [c, c, c],
    ]
  })
}
export function leafFinish(m) {
  return tone('#bbdb9c', 0.41, 0, {
    side: T.DoubleSide,
    map: m.leafSkin,
    bumpMap: m.leafSkin,
    bumpScale: 0.0008,
    vertexColors: true,
    envMapIntensity: 0.67,
  })
}
export function petal(distant = false) {
  return patch(distant ? 5 : 12, distant ? 3 : 10, (u, v) => {
    const s = u * 2 - 1,
      w = 0.07 + 0.59 * pow(sin(pi * v), 0.46) * (0.59 + 0.74 * v)
    return [
      w * s,
      0.18 * w * s * s - 0.1 * sin(v * pi) + 0.04 * cos(6 * s + v * 3),
      v - 0.5 - 0.11 * s * s * v + 0.056 * v * v * sin(5 * s + 0.9),
    ]
  })
}
export function plantGarden(scene, batch, m, wind) {
  const rng = randomSequence(1807),
    { place } = batch
  const red = tone(0xffffff, 0.74, 0, {
    side: T.DoubleSide,
    vertexColors: true,
    bumpMap: m.petalSkin,
    bumpScale: 0.00054,
    envMapIntensity: 0.48,
  })
  const foliage = leafFinish(m),
    leaf = leaflet(),
    twig = new T.CylinderGeometry(0.58, 1, 1, 5)
  foliage.userData.cast = true
  foliage.userData.depth = new T.MeshDepthMaterial({
    depthPacking: T.RGBADepthPacking,
    side: T.DoubleSide,
  })
  const heads = [bloom(34), bloom(561), bloom(177, 1)]
  const loose = petal(),
    velvet = tone('#b40726', 0.65, 0, { side: T.DoubleSide })
  batch.simplify(leaf, leaflet(false, true), 10)
  batch.simplify(loose, petal(true), 7)
  heads.forEach((g, i) => batch.simplify(g, bloom([34, 561, 177][i], 3), i === 2 ? 11 : 13))
  const sources = []
  for (const finish of [red, foliage, foliage.userData.depth, m.limb]) {
    finish.customProgramCacheKey = () => (finish === red ? 'rose' : 'leaf')
    finish.onBeforeCompile = (shader) => {
      if (finish === red || finish === foliage) petalColor(shader)
      shader.uniforms.clock = wind
      if (finish === red)
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
      float fiber=texture2D(bumpMap,vBumpMapUv).r;
      float edge=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),2.);
      outgoingLight=outgoingLight*(.41+fiber*1.36)+diffuseColor.rgb*edge*.19;
      #include <opaque_fragment>`,
        )
      shader.vertexShader =
        'uniform float clock;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
    #ifdef USE_INSTANCING
     vec3 root = instanceMatrix[3].xyz;
     float a = sin(clock*1.08+root.z*.81+root.y*.52);
     transformed.x+=a*.046*(.46+max(0.,position.y));
     transformed.z+=.037*cos(1.4*clock+root.x*1.73+root.z)*position.y;
    #endif
    #include <project_vertex>`,
        )
    }
  }
  // A second shoot grows just outside each trellis, with alternately
  // spaced leaf pairs turning away from the iron rail.
  const shoots = randomSequence(319)
  for (const z of arches) {
    const nodes = []
    for (let i = 0; i <= 86; i++) {
      const a = (i * pi) / 86
      const r = 2.315 + 0.103 * sin(i * 0.64)
      const x = cos(a) * r,
        y = 2.34 + sin(a) * 2.3,
        depth = z + 0.19 + 0.117 * cos(i * 0.64)
      nodes.push([x, y, depth])
      if (shoots() < 0.17) continue
      for (const side of [-1, 1]) {
        const L = 0.14 + 0.127 * shoots()
        place(
          leaf,
          foliage,
          x,
          y,
          depth,
          L,
          L,
          L,
          shoots() * 1.39 - 0.6,
          shoots() * 2 - 1,
          a - pi * 0.5 + side * 0.94 + shoots() * 0.54,
          new T.Color(0.63 + shoots() * 0.55, 0.61 + shoots() * 0.54, 0.74),
        )
      }
    }
    mesh(scene, tube(nodes, 0.013, 5, 98), m.limb)
  }
  // A tapered stem meets the swollen hip and five pointed sepals under
  // each whorl. It uses the very same rotation and wind as the petals.
  function calyx(blades) {
    return patch(blades, 5, (u, v) => {
      const a = u * tau
      const point = Math.pow(0.5 + 0.5 * cos(a * 5), 2)
      const r = [0.045, 0.055, 0.15, 0.266, 0.39, 0.37 + point * 0.29][Math.round(v * 5)]
      const z = [-1, -0.57, -0.44, -0.344, -0.28, -0.22 + point * 0.244][Math.round(v * 5)]
      return [r * cos(a), r * sin(a), z]
    })
  }
  const cup = calyx(20)
  batch.simplify(cup, calyx(10), 9)
  const axis = new T.Vector3(),
    angles = new T.Euler()
  const shades = ['#bc0527', '#94051e', '#db092c', '#9e0a22', '#ce1528', '#fb3646']
  function cluster(x, y, z, r, champagne = false, large = false) {
    const rot = (rng() - 0.5) * 2.7
    const tint = champagne
      ? rng() < 0.5
        ? '#ffcca3'
        : '#ffe8c7'
      : z > -6 && rng() < 0.18
        ? '#ff8a91'
        : shades[Math.floor(rng() * shades.length)]
    const high = rng() < 0.145 || large
    const head = heads[high ? 2 : rng() > 0.5 ? 0 : 1]
    const depth = r * (0.78 + 0.3 * rng())
    const pitch = rng() * 1.64 - 0.82,
      roll = tau * rng()
    place(head, red, x, y, z, r, r, depth, pitch, rot, roll, tint)
    place(cup, m.limb, x, y, z, r, r, depth, pitch, rot, roll, new T.Color(0.92, 1.51, 0.78))
    axis.set(0, 0, -depth * 0.76).applyEuler(angles.set(pitch, rot, roll, 'YXZ'))
    if (y > 1.5 && rng() < 0.23) sources.push([x, y, z, r])
    for (let j = 0; j < 6; j++) {
      const a = tau * rng(),
        s = r * (0.98 + rng() * 1.22) * (large ? 0.8 : 1)
      const k = 0.31 + rng() * 0.76
      place(
        leaf,
        foliage,
        x + axis.x - 0.05 * r * sin(a),
        y + axis.y + 0.05 * r * cos(a),
        z + axis.z,
        s,
        s,
        s,
        rng() * 1.9 - 1,
        rng() * 2 - 1,
        a,
        new T.Color(k, k, 0.88 * k),
      )
    }
  }
  // An arched stem with branches trailing below the crown.
  for (const [bay, z] of arches.entries()) {
    for (let j = 0; j < 3; j++) {
      const nodes = []
      for (let i = 0; i <= 54; i++) {
        const t = i / 54,
          a = pi * step(0.12, 0.88, t)
        const r = 2.28 + 0.14 * cos(40 * t + j * 2)
        const x = -r * cos(a),
          y = 2.35 * Math.min(1, t * 4, (1 - t) * 4) + 1.89 * sin(a)
        const depth = z + 0.22 * sin(40 * t + j * 2)
        nodes.push([x, y, depth])
        if (rng() < 0.47 && j > 0) continue
        const lush = bay === 4 || bay === 5
        cluster(
          x + 0.15 * (rng() - 0.5),
          y + 0.22 * (rng() - 0.5),
          depth + 0.11,
          (0.086 + 0.122 * rng()) * (lush ? 1.18 : 1),
          bay === 3 && x > 1 && rng() < 0.78,
        )
        if (i % 8 === 0 && i > 12 && i < 44) {
          const length = rng() * 0.53 + 0.14
          const vine = [
            [x, y, depth],
            [x + 0.12, y - length * 0.49, depth + 0.1],
            [x, y - length, depth + 0.05],
          ]
          mesh(scene, tube(vine, 0.009, 4, 5), m.limb)
          for (let v = 0; v < 6; v++)
            place(
              leaf,
              foliage,
              x + 0.08 * sin(v * 0.58),
              y - (length * v) / 6,
              depth + 0.12,
              0.15,
              0.18,
              0.19,
              0.25,
              0,
              pi + (v % 2 ? 1 : -1),
            )
        }
      }
      mesh(scene, tube(nodes, 0.026, 5, 70), m.limb)
    }
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 245; i++) {
      const z = 4 - rng() * 45
      const x = side * ((z < -19 && z > -26 ? 3.75 : 2.55) + 0.66 * rng())
      const y = 0.12 + rng() ** 1.6 * 1.17
      cluster(x, y, z, 0.095 + rng() * 0.15, x > 0 && z < -8 && z > -12)
      place(twig, m.limb, x, y / 2, z, 0.023, y, 0.023, 0, 0, (rng() - 0.5) * 0.27)
    }
  }
  const fallen = new T.PlaneGeometry(1, 1)
  const stain = basic(0x1c0914, {
    map: m.glow,
    transparent: true,
    opacity: 0.83,
    depthWrite: false,
  })
  for (let i = 0; i < 1500; i++) {
    const z = 6 - rng() * 48,
      x = (rng() < 0.5 ? -1 : 1) * (0.1 + pow(rng(), 0.42) * 2.6)
    const s = 0.05 + 0.082 * rng()
    if (Math.abs(z - 3.15) < 0.16 && Math.abs(x + 1) < 0.19) continue
    place(fallen, stain, x + 0.006, 0.004, z, s * 2.19, s * 2.43, 1, -pi / 2)
    place(
      loose,
      velvet,
      x,
      0.008,
      z,
      s,
      s,
      s,
      0,
      rng() * tau,
      0.14 * (rng() - 0.5),
      new T.Color(0.47 + rng() * 0.86, 0.85, 0.9),
    )
  }
  // A released petal keeps its parent bloom's world position and moves with
  // the branch until the tip curls loose. Drag limits its terminal velocity.
  const drift = new T.InstancedMesh(loose, velvet, 52),
    o = new T.Object3D()
  drift.frustumCulled = false
  scene.add(drift)
  function fall(t) {
    for (let i = 0; i < drift.count; i++) {
      const cycle = t * (0.122 + (i % 7) * 0.0057) + i * 0.717 + 0.163
      const u = cycle % 1
      const [x, y, z, r] = sources[(i * 13 + Math.floor(cycle)) % sources.length]
      const wind = sin(t * 1.08 + z * 0.81 + y * 0.52)
      // The air slows a broadside petal more than an edge-on petal.
      // Use a drag-limited descent, then hold the last pose on the stone.
      const h = Math.min(1, u / (0.51 + 0.079 * y))
      const glide = (h - 0.089 * (1 - Math.exp(-h / 0.089))) / 0.911
      const f = step(0, 1, h),
        bank = i * 1.7 + 15 * h
      const rest = step(0.91, 1, h)
      const flutter = (1 - rest) * sin(pi * h)
      const landing = z < -35.4 && Math.hypot(x, z + 38) < 3.35 ? 0.284 : 0.009
      o.position.set(
        x +
          wind * 0.028 * r * (1 - f) +
          f * (0.49 * sin(i * 17) + 0.16 * cos(z * 3)) +
          0.15 * flutter * sin(bank),
        landing + (y - landing) * (1 - glide) + 0.037 * flutter * cos(bank * 2),
        z + r * 0.5 + f * 0.31 * cos(i) + 0.19 * flutter * cos(0.63 * bank),
      )
      o.scale.setScalar(r * 0.41 * (1 - step(0.962, 1, u)))
      o.rotation.set(
        (1 - rest) * (0.93 * sin(bank) + 0.23 * i + 3 * h),
        i + 7.4 * f,
        0.085 * sin(i) + 0.97 * flutter * sin(bank * 1.13),
      )
      o.updateMatrix()
      drift.setMatrixAt(i, o.matrix)
    }
    drift.instanceMatrix.needsUpdate = true
  }
  return { cluster, fall }
}
