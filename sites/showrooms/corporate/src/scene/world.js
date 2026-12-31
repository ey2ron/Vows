import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { sample } from './path.js'
import { studio } from './studio.js'
import { lens } from './optics.js'
import { kit, V, smooth as step } from './kit.js'
import { buildHall } from './hall.js'
import { stations } from './stations.js'
import { registration } from './pass.js'
import { LED } from './screen.js'

export async function setup(canvas, sky, reduce, signal) {
  const faculty = new Image()
  faculty.src = '/assets/faculty.png'
  const [data] = await Promise.all([
    fetch('/assets/salon.glb', { signal }).then((r) => r.arrayBuffer()),
    faculty.decode(),
    document.fonts.load('500 50px Cormorant'),
    document.fonts.load('600 50px Manrope'),
  ])
  signal.throwIfAborted()
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: false,
    powerPreference: 'high-performance',
  })
  renderer.toneMapping = T.NeutralToneMapping
  renderer.toneMappingExposure = 0.96
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(40, 1, 0.016, 90)
  let optics, hall
  function dispose() {
    const resources = new Set([scene.environment])
    scene.traverse((o) => {
      if (o.isInstancedMesh) resources.add(o)
      if (o.geometry) resources.add(o.geometry)
      if (o.shadow) resources.add(o.shadow)
      for (const m of [o.material, o.customDepthMaterial]) {
        if (!m || resources.has(m)) continue
        resources.add(m)
        for (const v of Object.values(m)) if (v?.isTexture) resources.add(v)
        for (const u of Object.values(m.uniforms ?? {}))
          if (u.value?.isTexture) resources.add(u.value)
      }
    })
    resources.forEach((r) => r?.dispose())
    hall?.glint.getRenderTarget().dispose()
    optics?.dispose()
    renderer.dispose()
  }
  signal.addEventListener('abort', dispose, { once: true })
  const { scene: chairs } = await new GLTFLoader().parseAsync(data, '')
  signal.throwIfAborted()
  scene.environment = studio()
  scene.fog = new T.FogExp2(0xffedd3, 0.026)
  const time = { value: 0 },
    k = kit(scene)
  const sun = new T.DirectionalLight(0xfff0d9, 3.29)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 16, bottom: -16, near: 1, far: 62 })
  sun.shadow.bias = -0.00011
  sun.shadow.normalBias = 0.009
  const fill = new T.HemisphereLight(0xfffaff, 0xffdfb3, 0.883)
  const key = new T.DirectionalLight(0xfff6e6, 0.65)
  key.position.set(-2, 3, 8)
  const rim = new T.DirectionalLight(0xffefd1, 0.33)
  rim.position.set(5, 6, -8)
  scene.add(sun, sun.target, fill, key, rim)
  hall = buildHall(scene, k, chairs, time)
  const screen = LED(scene, k, faculty, time)
  const pass = registration(scene, k)
  const cards = await stations(scene, k, faculty)
  signal.throwIfAborted()
  k.flush()
  optics = lens(renderer, scene, camera)
  const ray = new T.Raycaster(),
    faces = cards.map((c) => c.board)
  let progress = 0
  function pick(x, y) {
    const rect = canvas.getBoundingClientRect()
    ray.setFromCamera(
      { x: (2 * (x - rect.left)) / rect.width - 1, y: 1 - (2 * (y - rect.top)) / rect.height },
      camera,
    )
    const hit = ray.intersectObjects(faces, false)[0]
    return hit && progress > 0.93 ? hit.object.userData.index : -1
  }
  let renderScale = 1,
    baseScale = 1
  let cost = 0,
    frames = 0,
    lowSpec = false,
    shadowTime = -1,
    shadowPose = -1
  let settled = false
  function size() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    camera.aspect = w / h
    baseScale = Math.min(devicePixelRatio, 1.8, Math.sqrt(2200000 / (w * h)))
    renderer.setPixelRatio((settled ? 1 : renderScale) * baseScale)
    renderer.setSize(w, h, false)
    optics.resize()
    camera.updateProjectionMatrix()
  }
  size()
  // Pose the camera relative to the hinged sheet. Its normal, center and corners
  // move with the invitation as it rises, including during a long approach.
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
    const magnification = (d) => 1 / (2 * d * Math.tan(T.MathUtils.degToRad(camera.fov * 0.5)))

    const end = crop / (2 * Math.tan(T.MathUtils.degToRad(endFov * 0.5)))
    const distance = start * Math.pow(end / start, z)
    const align = step(0, 0.84, z)
    axis.normalize().lerp(normal, align).normalize()
    camera.position.copy(center).addScaledVector(axis, distance)
    camera.quaternion.slerp(faceRotation, align)
    camera.fov = T.MathUtils.lerp(camera.fov, endFov, z)
    card.fit(magnification(distance), camera.aspect, z)
    return distance
  }
  // Reduce fill rate on slower graphics hardware without altering scroll timing.
  function profile(delta) {
    if (lowSpec || reduce) return
    if (delta > 0 && delta < 210) {
      cost += delta
      frames++
    }
    if (frames >= 28) {
      let avg = cost / frames
      cost = frames = 0
      if (avg > 34 && renderScale > 0.72) {
        renderScale = Math.max(0.71, renderScale - (avg > 72 ? 0.29 : 0.15))
        size()
      } else if (avg > 42 && renderScale <= 0.72) {
        lowSpec = true
        optics.economy()
      }
    }
  }

  const dayColor = new T.Color(0xfff2dc),
    duskColor = new T.Color(0x0a252f)
  const aim = new V()
  function draw(p, t, mx, my, hover, visit, offset = 0, entrance = 0) {
    progress = p
    time.value = reduce ? 0 : (t + offset) % 7200
    const dark = step(5.12, 5.965, p),
      zoom = visit?.zoom ?? 0
    // The last frame stays on screen for the whole visit. Draw it at
    // reading resolution, then resume the adaptive scale on the way out.
    if (settled !== (zoom === 1)) {
      settled = zoom === 1
      if (renderScale < 1) size()
    }
    const [_, x, y, z, yaw, pitch, fov, distance, minW, bank] = sample(p)
    const read =
      step(1.45, 1.91, p) *
      (1 - step(6, 6.38, p)) *
      (1 - step(0.045, 0.36, Math.abs(p - Math.round(p))))
    const close = 1 - step(0.43, 0.775, p)
    const daylight = 1 - dark
    // Cache the 2K sun map between changes to the set. Keep the moving
    // clasp, rotating paper and fan in lockstep with their shadows.
    const casting = p < 0.81 || (p > 1.4 && p < 2) || (p > 3.6 && p < 4.46) || p > 5.1
    renderer.shadowMap.autoUpdate = false
    if (
      shadowTime < 0 ||
      ((casting || reduce) && p !== shadowPose) ||
      Math.abs(time.value - shadowTime) > (lowSpec ? 0.38 : 0.065)
    ) {
      renderer.shadowMap.needsUpdate = true
      shadowTime = time.value
      shadowPose = p
    }
    sun.position.set(-20 + dark * 3, 18 - dark * 6, 9 + Math.sin(time.value * 0.12) * 0.49)
    sun.intensity = daylight * 4.12
    fill.intensity = 0.25 + 0.41 * daylight
    key.intensity = 0.12 + 0.1 * daylight + 0.34 * read + 0.61 * close
    rim.intensity = 0.11 + 0.16 * daylight
    scene.environmentIntensity = 0.086 + 0.15 * daylight + 0.088 * read
    scene.fog.color.copy(dayColor).lerp(duskColor, dark)
    scene.fog.density = 0.01 + 0.002 * dark
    hall.update(p, time.value, dark, lowSpec)
    pass(p)
    screen(p)
    cards.forEach((c, i) => c.update(p, time.value, visit?.index === i ? zoom : 0))
    const sway = 0.025 * (1 - read) * (1 - 0.84 * close) * (1 - step(6.7, 7, p))
    camera.position.set(x + mx * sway, y - my * sway, z + entrance)
    aim.set(
      x + distance * Math.cos(pitch) * Math.sin(yaw),
      y + distance * Math.sin(pitch),
      z - distance * Math.cos(pitch) * Math.cos(yaw),
    )
    camera.lookAt(aim)
    camera.rotateZ(bank)
    camera.fov = Math.max(
      fov,
      Math.min(85, T.MathUtils.radToDeg(2 * Math.atan(minW / (2 * distance * camera.aspect)))),
    )
    let focus = distance
    if (zoom > 0) {
      const range = approach(cards[visit.index], zoom)
      focus = T.MathUtils.lerp(distance, range, step(0, 0.32, zoom))
    }
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    optics.draw(focus, (1.05 + 4.5 * read + 7.9 * close) * (1 - zoom))
  }
  return { draw, size, profile, pick }
}
