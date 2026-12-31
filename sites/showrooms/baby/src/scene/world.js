import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { designs } from '../invitations/designs'
import { studio } from './studio'
import { loadPrint } from './print'
import { lens } from './optics'
import { sample } from './path'
import { materials, mobile } from './craft'
import { nursery } from './nursery'
import { displays } from './displays'
const V = T.Vector3,
  step = (a, b, x) => T.MathUtils.smoothstep(x, a, b)
export async function setup(canvas, sky, reduce, signal) {
  const [model, wool, photo] = await Promise.all([
    new GLTFLoader().loadAsync('/assets/mobile.glb'),
    new T.TextureLoader().loadAsync('/assets/wool.webp'),
    loadPrint(),
  ])
  signal.throwIfAborted()
  await new Promise((resolve) => requestAnimationFrame(resolve))
  signal.throwIfAborted()
  wool.colorSpace = T.SRGBColorSpace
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
  const camera = new T.PerspectiveCamera(38, 1, 0.027, 64)
  let optics
  function dispose() {
    const resources = new Set([scene.environment, wool])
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
    renderer.dispose()
  }
  signal.addEventListener('abort', dispose, { once: true })

  scene.background = new T.Color(0x333721)
  scene.environment = studio()
  scene.environmentIntensity = 0.55
  scene.fog = new T.FogExp2(0xa39276, 0.031)
  const sun = new T.DirectionalLight(0xffedd2, 2.21),
    rim = new T.DirectionalLight(0xffdfac, 1.96)
  rim.position.set(4, 5, -4)
  const skyLight = new T.HemisphereLight(0xfff8ec, 0xe6b28a, 0.61)
  sun.castShadow = true
  sun.shadow.mapSize.set(1536, 1536)
  Object.assign(sun.shadow.camera, { top: 5, bottom: -5, left: -6, right: 6, near: 0.5, far: 26 })
  sun.shadow.normalBias = 0.0035
  sun.shadow.bias = -0.00017
  scene.add(sun, sun.target, rim, skyLight)
  const palette = materials(model.scene)
  const animate = mobile(scene, palette),
    set = nursery(scene, palette, wool, designs)
  const cards = displays(scene, palette, photo, set)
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
  const cameraAim = new V()
  function size() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    camera.aspect = w / h
    baseScale = Math.min(devicePixelRatio, 1.8, Math.sqrt(2200000 / (w * h)))
    renderer.setPixelRatio(renderScale * baseScale)
    renderer.setSize(w, h, false)
    optics.resize()
    camera.updateProjectionMatrix()
  }
  size()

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
    const targetHeight = Math.min(0.94, camera.aspect * 1.46)
    const projected = T.MathUtils.lerp(height / startHeight, targetHeight, z)
    card.page.fit.value = Math.max(1, height / (projected * visible))
    return distance
  }
  function draw(p, t, mx, my, hover, visit, offset = 0, entrance = 0) {
    const [, x, y, z, yaw, pitch, fov, roll, focus, width] = sample(p)
    const zoom = visit?.zoom ?? 0,
      time = reduce ? 0 : t
    const end = step(designs.length + 1.51, designs.length + 1.97, p)
    const read = step(1.6, 1.9, p) * (1 - step(0.02, 0.35, Math.abs(p - Math.round(p))))
    const shift = (1 - read * 0.82) * (0.055 + step(0.39, 0.95, p) * 0.073)
    camera.position.set(x + shift * mx + 0.15 * entrance, y - shift * my * 0.6, z + 0.11 * entrance)
    cameraAim.set(x + Math.sin(yaw) * focus, y + Math.tan(pitch) * focus, z - Math.cos(yaw) * focus)
    camera.lookAt(cameraAim)
    camera.rotateZ(roll)
    camera.fov = Math.min(
      91,
      Math.max(fov, T.MathUtils.radToDeg(2 * Math.atan(width / (2 * focus * camera.aspect)))),
    )
    animate(p, time)
    cards.forEach((card, i) => card.update(p, zoom, hover === i && !reduce ? 0.48 : 0))
    const range = zoom > 0 ? approach(cards[visit.index], zoom) : focus
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    sun.target.position.set(0, Math.max(1, y - 0.56), z - Math.min(5, focus))
    sun.position.copy(sun.target.position).add(lightOffset)
    sun.intensity = 2.03 - 1.7 * end
    skyLight.intensity = 0.68 - 0.47 * end
    rim.intensity = 2.17 - 1.91 * end
    scene.environmentIntensity = 0.49 - 0.38 * end
    set.update(p, time, camera)
    optics.draw(range, (4.05 + 2 * read + 4.85 * (1 - step(0.2, 0.75, p))) * (1 - zoom))
  }
  // Reduce fill rate on slower graphics hardware without altering scroll timing.
  function profile(delta) {
    if (lowSpec || reduce) return
    if (delta > 0 && delta < 210) {
      cost += delta
      frames++
    }
    if (frames >= 30) {
      let avg = cost / frames
      cost = frames = 0
      if (avg > 34 && renderScale > 0.72) {
        renderScale = Math.max(0.71, renderScale - 0.15)
        size()
      } else if (avg > 42 && renderScale <= 0.72) {
        lowSpec = true
        optics.economy()
      }
    }
  }
  return { draw, pick, size, profile, canvas }
}

const lightOffset = new V(-5, 7, 4.1)
