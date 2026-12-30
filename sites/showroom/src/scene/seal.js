import { islands } from './clearance.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// A soft diffraction glint for the tiny four-point star above the rings.
function starGlint() {
  const size = 128
  const pixels = new Uint8Array(size * size * 4)
  for (let i = 0; i < size * size; i++) {
    const x = Math.abs((((i % size) + 0.5) / size) * 2 - 1)
    const y = Math.abs(((Math.floor(i / size) + 0.5) / size) * 2 - 1)
    const halo = 0.54 * Math.exp(-5 * Math.hypot(x, y))
    const rays = Math.exp(-42 * Math.min(x, y)) * (1 - Math.max(x, y)) ** 2
    pixels.set([255, 255, 255, 255 * Math.min(1, halo + 2.4 * rays)], i * 4)
  }
  const map = new T.DataTexture(pixels, size, size)
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  const glint = new T.Sprite(
    new T.SpriteMaterial({
      map,
      color: 0xffda91,
      blending: T.AdditiveBlending,
      // The flare is visible only during the face-on close-up. Its rays
      // should pass across the raised gold instead of clipping against it.
      depthTest: false,
      depthWrite: false,
    }),
  )
  glint.position.set(0, 0.096, 0.028)
  return glint
}

// The wax is bonded to the painted side of the upper flap. Only the lower
// edge curls during release. All rigid motion comes from the paper hinge.
export function attachSeal(parts, pocket, flap) {
  const geometry = mergeGeometries(parts.map((p) => p.geometry))
  const pos = geometry.attributes.position,
    normal = geometry.attributes.normal
  const ids = [],
    above = [],
    below = []
  let offset = 0
  for (const part of parts) {
    const g = part.geometry,
      regions = islands(g)
    for (const group of g.groups) {
      const start = ids.length
      for (let i = group.start; i < group.start + group.count; i += 3) {
        const j = g.index.getX(i)
        // The tiny drops outside the impression stay on their own fold of paper.
        const x = g.attributes.position.getX(j),
          y = g.attributes.position.getY(j)
        const drop =
          group.materialIndex === 0 &&
          Math.hypot(x, y) > 0.218 &&
          regions[j].min.distanceTo(regions[j].max) < 0.024
        const out = drop ? (y > 0 ? above : below) : ids
        out.push(offset + j, offset + g.index.getX(i + 1), offset + g.index.getX(i + 2))
      }
      geometry.addGroup(start, ids.length - start, group.materialIndex)
    }
    offset += g.attributes.position.count
  }
  geometry.setIndex(ids)
  // A narrow reflection travels over the raised gold as the wax tilts.
  // Keep it local to the stamp, since the venue uses the same gold.
  const gleam = { value: -1 }
  const metals = parts[0].material.map((material, i) => {
    if (!i) return material
    const gold = material.clone()
    gold.onBeforeCompile = (shader) => {
      shader.uniforms.gleam = gleam
      shader.vertexShader =
        'varying float foil;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nfoil = position.x + 0.42 * position.y;',
        )
      shader.fragmentShader =
        'uniform float gleam; varying float foil;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `float d = abs(foil - gleam);
         outgoingLight += vec3(1., .74, .34) * (3.1 * exp(-d*d*3900.) + .82 * exp(-d*d*310.));
         #include <opaque_fragment>`,
        )
    }
    return gold
  })
  const stamp = new T.Mesh(geometry, metals)
  stamp.name = 'Wax seal · embossed rings'
  stamp.castShadow = stamp.receiveShadow = true
  stamp.position.set(0, -1.068, 0.0122)
  flap.add(stamp)
  const glint = starGlint()
  stamp.add(glint)
  for (const [sheet, indices, y, z] of [
    [pocket, below, -0.128, 0.025],
    [flap, above, -1.068, 0.0122],
  ]) {
    if (!indices.length) continue
    const drops = new T.BufferGeometry()
    for (const [name, attr] of Object.entries(geometry.attributes)) {
      const values = new Float32Array(indices.length * attr.itemSize)
      indices.forEach((j, k) =>
        values.set(
          attr.array.subarray(j * attr.itemSize, (j + 1) * attr.itemSize),
          k * attr.itemSize,
        ),
      )
      drops.setAttribute(name, new T.BufferAttribute(values, attr.itemSize))
    }
    const m = new T.Mesh(drops, parts[0].material[0])
    m.position.set(0, y, z)
    m.castShadow = true
    sheet.add(m)
  }
  const ease = (x, a, b) => T.MathUtils.smootherstep(x, a, b)
  // Fit the underside over the step at the tip of the V so the lower rim
  // meets the closed pocket. Neither the gold nor the front face moves.
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i)
    const overhang = ease(0.78 * Math.abs(x) - y, 0.13, 0.176)
    // The pocket surface is .0132 below the flap's wax mount.
    pos.setZ(i, Math.max(-0.01318, z - 0.0114 * overhang * (1 - ease(z, 0, 0.013))))
  }
  const original = pos.array.slice(),
    normals = normal.array.slice()
  pos.setUsage(T.DynamicDrawUsage)
  normal.setUsage(T.DynamicDrawUsage)

  // Darken only the narrow contact area on the paper. It softens as
  // the edge curls up, leaving the moving directional shadow behind.
  const gap = { value: 0 }
  pocket.material.onBeforeCompile = (s) => {
    s.uniforms.waxGap = gap
    s.vertexShader =
      'varying vec2 sealXY;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nsealXY=position.xy+vec2(0.,.128);',
      )
    s.fragmentShader =
      'varying vec2 sealXY; uniform float waxGap;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
      float distanceFromRim=length(sealXY-vec2(.006,-.011))-.203;
      float contact=1.-smoothstep(-.026,.042+.085*waxGap,distanceFromRim);
      diffuseColor.rgb*=1.-vec3(.28,.32,.34)*contact*(1.-waxGap);`,
      )
  }

  // Bias the release gently toward one side. The upper impression stays
  // fixed in flap coordinates, including when viewed past the fold.
  const dx = 0.38,
    dy = -Math.sqrt(1 - dx * dx)
  let last = 0
  function peel(p) {
    gleam.value = -0.29 + 0.58 * ease(p, 0, 0.205)
    const flash = ease(p, 0.081, 0.11) - ease(p, 0.11, 0.167)
    glint.visible = flash > 0
    glint.scale.setScalar(0.048 + 0.119 * flash)
    glint.material.opacity = 1.44 * flash
    glint.material.rotation = -0.32 + 0.57 * ease(p, 0.081, 0.167)
    const lift = ease(p, 0.008, 0.203)
    const flex =
      lift * (1 - ease(p, 0.203, 0.29)) + 0.19 * (ease(p, 0.283, 0.32) - ease(p, 0.32, 0.404))
    gap.value = ease(p, 0.02, 0.173)
    if (flex === last) return
    last = flex
    if (flex === 0) {
      pos.array.set(original)
      normal.array.set(normals)
      pos.needsUpdate = normal.needsUpdate = true
      return
    }
    // A gradual moving bend preserves arc length. As the flap takes the
    // weight, the free edge relaxes to the original wax profile.
    const contact = 0.103 - 0.113 * lift
    const radius = 0.216 / flex,
      maxArc = radius * 0.96
    const dst = pos.array,
      n = normal.array
    for (let i = 0; i < original.length; i += 3) {
      const x = original[i],
        y = original[i + 1],
        z = original[i + 2]
      const loose = Math.max(0, dx * x + dy * y - contact)
      const arc = Math.min(loose, maxArc),
        tail = loose - arc
      const s = Math.sin(arc / radius),
        c = Math.cos(arc / radius)
      const along = (radius - z) * s + tail * c - loose
      dst[i] = x + dx * along
      dst[i + 1] = y + dy * along
      dst[i + 2] = z + (radius - z) * (1 - c) + tail * s
      const u = normals[i],
        v = normals[i + 1],
        w = normals[i + 2]
      const h = u * dx + v * dy,
        tilt = h * (c - 1) - w * s
      n[i] = u + dx * tilt
      n[i + 1] = v + dy * tilt
      n[i + 2] = w * c + h * s
    }
    pos.needsUpdate = normal.needsUpdate = true
  }
  return { stamp, peel }
}
