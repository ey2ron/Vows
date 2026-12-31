import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { studio, softShadow } from './studio'
import { loadPrint } from './print'
import { lens } from './optics'
import { frame } from './path'
import { contacts } from './materials'
import { pond } from './pond'
import { garden } from './garden'
import { flowers } from './lily'
import { stands } from './displays'
const V = T.Vector3,
  step = (a, b, x) => T.MathUtils.smoothstep(x, a, b)
export async function setup(canvas, reduce, signal) {
  // Give the animated cover a frame between expensive setup stages.
  const yieldFrame = async () => {
    signal.throwIfAborted()
    await new Promise((resolve) => requestAnimationFrame(resolve))
    signal.throwIfAborted()
  }
  const [model, canopy, atlas, botany, mineral, photo] = await Promise.all([
    new GLTFLoader().loadAsync('/assets/sanctuary.glb'),
    new T.TextureLoader().loadAsync('/assets/canopy.webp'),
    new T.TextureLoader().loadAsync('/assets/leaves.webp'),
    new T.TextureLoader().loadAsync('/assets/botany.webp'),
    new T.TextureLoader().loadAsync('/assets/mineral.webp'),
    loadPrint(),
  ])
  signal.throwIfAborted()
  mineral.colorSpace = botany.colorSpace = atlas.colorSpace = canopy.colorSpace = T.SRGBColorSpace
  mineral.anisotropy = botany.anisotropy = 4
  await yieldFrame()
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: false,
    powerPreference: 'high-performance',
  })
  renderer.toneMapping = T.NeutralToneMapping
  renderer.toneMappingExposure = 0.91
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(38, 1, 0.014, 105)
  let optics, water
  function dispose() {
    const resources = new Set([scene.environment, canopy, botany, mineral])
    scene.traverse((node) => {
      if (node.isInstancedMesh) resources.add(node)
      if (node.geometry) resources.add(node.geometry)
      if (node.shadow) resources.add(node.shadow)
      const mats = Array.isArray(node.material) ? node.material : [node.material]
      for (const material of mats) {
        if (!material || resources.has(material)) continue
        resources.add(material)
        for (const value of Object.values(material)) if (value?.isTexture) resources.add(value)
        for (const uniform of Object.values(material.uniforms ?? {}))
          if (uniform.value?.isTexture) resources.add(uniform.value)
      }
    })
    for (const resource of resources) resource?.dispose()
    optics?.dispose()
    water?.dispose()
    renderer.dispose()
  }
  signal.addEventListener('abort', dispose, { once: true })

  scene.background = new T.Color(0xffefc7)
  scene.environment = studio()
  scene.environmentIntensity = 0.55
  scene.fog = new T.FogExp2(0xede8d5, 0.0178)
  const sun = new T.DirectionalLight(0xffe6bb, 2.21),
    rim = new T.DirectionalLight(0xe5f1ff, 1.96)
  rim.position.set(-4, 4, 5)
  const skyLight = new T.HemisphereLight(0xe6f4ff, 0x98bda4, 0.61)
  sun.castShadow = true
  sun.shadow.mapSize.set(1536, 1536)
  Object.assign(sun.shadow.camera, { top: 5, bottom: -5, left: -6, right: 6, near: 0.5, far: 26 })
  sun.shadow.normalBias = 0.0035
  sun.shadow.bias = -0.00017
  scene.add(sun, sun.target, rim, skyLight)
  const shade = softShadow()
  const contact = contacts()
  const set = garden(
    scene,
    model.scene.getObjectByName('Portico'),
    canopy,
    shade,
    atlas,
    botany,
    mineral,
    contact,
  )
  await yieldFrame()
  const animate = flowers(scene, canopy, botany, contact)
  await yieldFrame()
  const cards = stands(scene, photo, shade, model.scene.getObjectByName('Dove'))
  water = pond(scene, renderer, camera, mineral, contact.map)
  optics = lens(renderer, scene, camera)
  const hit = new T.Raycaster()
  function pick(x, y) {
    const rect = canvas.getBoundingClientRect()
    hit.setFromCamera(
      new T.Vector2((2 * (x - rect.left)) / rect.width - 1, 1 - (2 * (y - rect.top)) / rect.height),
      camera,
    )
    const result = hit.intersectObjects(
      cards.map((c) => c.mount),
      true,
    )
    for (const { object } of result) {
      let visible = true
      for (let node = object; node; node = node.parent) visible &&= node.visible
      if (visible && object.userData.index != null) return object.userData.index
    }
    return -1
  }
  let cost = 0,
    frames = 0,
    lowSpec = false
  let renderScale = 1,
    baseScale = 1

  function size() {
    const w = Math.max(1, canvas.clientWidth),
      h = Math.max(1, canvas.clientHeight)
    camera.aspect = w / h
    baseScale = Math.min(devicePixelRatio, 1.8, Math.sqrt(2200000 / (w * h)))
    renderer.setPixelRatio(renderScale * baseScale)
    renderer.setSize(w, h, false)
    optics.resize()
    water.size(renderScale)
    camera.updateProjectionMatrix()
  }

  const previousSun = new V(0, 100, 0)
  let previousPose
  const center = new V(),
    axis = new V(),
    normal = new V(),
    faceRotation = new T.Quaternion()
  function approach(card, z) {
    const panel = card.panel
    panel.updateWorldMatrix(true, false)
    panel.getWorldQuaternion(faceRotation)
    const { width, height } = panel.geometry.parameters
    center.set(0, 0, 0.001).applyMatrix4(panel.matrixWorld)
    normal.set(0, 0, 1).applyQuaternion(faceRotation)
    axis.subVectors(camera.position, center)
    const start = axis.length()
    const endFov = T.MathUtils.clamp(camera.fov * 0.84, 28, 47)
    // Cover both dimensions with room to spare at the edges of the paper.
    const crop = Math.min(height * 0.875, (width * 0.89) / camera.aspect)
    const startHeight = 2 * start * Math.tan(T.MathUtils.degToRad(camera.fov / 2))
    const end = crop / (2 * Math.tan(T.MathUtils.degToRad(endFov * 0.5)))
    const distance = start * Math.pow(end / start, z)
    const align = step(0, 0.84, z)
    axis.normalize().lerp(normal, align).normalize()
    camera.position.copy(center).addScaledVector(axis, distance)
    camera.quaternion.slerp(faceRotation, align)

    camera.fov = T.MathUtils.lerp(camera.fov, endFov, z)
    const visible = 2 * (distance + 0.001) * Math.tan(T.MathUtils.degToRad(camera.fov / 2))
    // Counter the lens magnification with the ink scale, so the mark grows
    // monotonically while the actual edges of the stock leave the viewport.
    const targetHeight = Math.min(0.805, camera.aspect * 1.27)
    const projected = T.MathUtils.lerp(height / startHeight, targetHeight, z)
    card.page.fit.value = Math.max(1, height / (projected * visible))
    return distance
  }
  function draw(p, t, mx, my, hover, visit) {
    const time = reduce ? 0 : t
    const zoom = visit?.zoom ?? 0
    const macroFocus = animate(p, time)
    const { d, read } = frame(camera, p, macroFocus, mx, my)
    set(p, time)
    cards.forEach((card, i) => card.update(p, time, zoom, hover === i && !reduce ? 0.45 : 0))
    const range = zoom > 0 ? approach(cards[visit.index], zoom) : d
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    sun.target.position
      .copy(camera.position)
      .addScaledVector(camera.getWorldDirection(axis), Math.min(d, 4))
    sun.position.copy(sun.target.position).add(lightOffset)
    sun.intensity = 3.11 + 0.085 * Math.sin(time * 0.78) + 0.31 * step(5.55, 6, p)
    rim.intensity = 0.85
    skyLight.intensity = 1.19
    scene.environmentIntensity = 0.24
    renderer.shadowMap.autoUpdate = false
    renderer.shadowMap.needsUpdate =
      p !== previousPose || previousSun.distanceToSquared(sun.target.position) > 0.031
    if (renderer.shadowMap.needsUpdate) {
      previousPose = p
      previousSun.copy(sun.target.position)
    }
    water.draw(p, time, zoom)
    optics.draw(range, (2.55 + 3.15 * read + 15 * (1 - step(0.36, 0.88, p))) * (1 - zoom))
  }
  // Reduce fill rate on slower graphics hardware without altering scroll timing.
  function profile(delta) {
    if (lowSpec || reduce) return
    if (delta > 0 && delta <= 210) {
      cost += delta
      frames++
    }
    if (frames >= 24) {
      let avg = cost / frames
      cost = frames = 0
      if (avg > 30 && renderScale > 0.72) {
        renderScale = Math.max(0.71, renderScale - 0.15)
        size()
      } else if (avg > 42 && renderScale <= 0.72) {
        lowSpec = true
        renderScale = 0.64
        optics.economy()
        size()
      }
    }
  }
  await yieldFrame()
  // Both the reflected garden and the direct view render offscreen. Prepare
  // those programs with the same colour pipeline used by the first draw.
  await optics.warm()
  await yieldFrame()
  size()
  return { draw, pick, size, profile, canvas }
}

const lightOffset = new V(5.1, 7, -6.4)
