// Exercise the scene meshes without a GPU. Browser review still covers
// the additional turbulence and reflections applied in the shaders.
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import * as T from 'three'
import { createServer } from 'vite'

const vite = await createServer({
  root: fileURLToPath(new URL('../', import.meta.url)),
  configFile: false,
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
})
try {
  const { macro } = await vite.ssrLoadModule('/src/scene/macro.js')
  const { garden } = await vite.ssrLoadModule('/src/scene/garden.js')
  const { waterfalls } = await vite.ssrLoadModule('/src/scene/waterfalls.js')
  const texture = new T.Texture()
  const flower = new T.Group()
  const update = macro(flower, texture, new T.MeshStandardMaterial({ map: texture }), 0)
  const [petal, drop] = flower.children
  const surface = drop.geometry.attributes.position
  const tip = new T.Vector3(),
    point = new T.Vector3()
  const edge = petal.geometry.attributes.position
  // The last row spans the tip of the petal. Measure the diagonal
  // diameters of the bead to catch a premature return to a sphere.
  const middle = edge.count - 1 - petal.geometry.parameters.widthSegments / 2
  let lastY = Infinity
  for (let i = 300; i <= 445; i++) {
    update(i / 1000)
    assert(drop.position.y < lastY, 'Drop reversed direction at ' + i)
    lastY = drop.position.y
    if (i > 355 && i !== 375) continue
    tip.fromBufferAttribute(edge, middle).add(petal.position)
    // The tip starts inside the water. Cast inward through the tip to
    // distinguish overlap (negative gap) from an early separation.
    drop.updateMatrixWorld(true)
    drop.geometry.computeBoundingSphere()
    const inward = drop.position.clone().sub(tip).normalize()
    const probe = new T.Raycaster(tip.clone().addScaledVector(inward, -1), inward)
    const [hit] = probe.intersectObject(drop, false)
    assert(hit, 'Missing droplet surface at ' + i)
    const gap = hit.distance - 1
    const axes = new T.Box2()
    const xy = new T.Vector2()
    for (let j = 0; j < surface.count; j++) {
      point.fromBufferAttribute(surface, j).multiply(drop.scale).add(drop.position)
      axes.expandByPoint(xy.set(point.x - point.y, point.x + point.y))
    }
    if (i === 375) assert(gap > 0.01, 'Drop failed to release')
    else {
      axes.getSize(xy)
      assert(xy.x > 1.09 * xy.y, 'Drop rounded too early at ' + i)
      assert(gap < 0.004, 'Lost contact with the tip at ' + i)
    }
  }
  console.log('Dewdrop contact, deformation, release and descent passed')

  const scene = new T.Scene()
  garden(scene, new T.Group(), texture, texture, texture, texture, texture, { disk() {} })(2, 0)
  scene.updateMatrixWorld(true)
  const rocks = []
  for (const batch of scene.children) {
    if (!batch.isInstancedMesh || batch.material.customProgramCacheKey() !== 'granite') continue
    for (let j = 0; j < batch.count; j++) {
      const rock = new T.Mesh(batch.geometry, batch.material)
      batch.getMatrixAt(j, rock.matrixWorld)
      rock.matrixWorld.premultiply(batch.matrixWorld)
      rock.position.setFromMatrixPosition(rock.matrixWorld)
      rocks.push(rock)
    }
  }
  assert(rocks.length, 'Missing granite boulders')
  assert.equal(waterfalls.length, 4)
  const a = new T.Vector3(),
    b = new T.Vector3(),
    d = new T.Vector3(),
    ray = new T.Raycaster()
  for (const fall of waterfalls) {
    const sheets = scene.children.filter(
      (o) => o.geometry?.attributes.flow && o.position.x === fall.x && o.position.z === fall.z,
    )
    assert(sheets.length, 'Missing waterfall at ' + fall.x)
    const nearby = rocks.filter(
      (o) => Math.abs(o.position.x - fall.x) < 2.8 && Math.abs(o.position.z - fall.z) < 2.8,
    )
    assert(nearby.length, 'Missing bank at ' + fall.x)
    let paths = 0
    for (const sheet of sheets) {
      const { position, flow } = sheet.geometry.attributes
      const cols = sheet.geometry.parameters.widthSegments + 1
      for (let col = 0; col < cols; col++) {
        paths++
        for (let j = col; j < position.count - cols; j += cols) {
          if (flow.getX(j + cols) < 0) continue
          a.fromBufferAttribute(position, j).applyMatrix4(sheet.matrixWorld)
          b.fromBufferAttribute(position, j + cols).applyMatrix4(sheet.matrixWorld)
          assert(b.y < a.y && b.z > a.z, 'Reversed flow at ' + fall.x)
          d.subVectors(b, a)
          ray.far = d.length()
          ray.set(a, d.normalize())
          assert(
            !ray.intersectObjects(nearby, false).length,
            'Boulder obstructs waterfall near ' + a.toArray(),
          )
        }
        assert(b.y <= 0, 'Waterfall ends above the pond at ' + fall.x)
      }
    }
    console.log('Waterfall at x = ' + fall.x + ' cleared ' + paths + ' paths')
  }
} finally {
  await vite.close()
}
