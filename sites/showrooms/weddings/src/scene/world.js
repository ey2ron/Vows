import * as T from 'three'
import { designs } from '../invitations/designs'
import { displays } from './displays.js'
import { lens } from './optics.js'
import { materials, stationery, studio, softShadow } from './materials.js'
import { unpack, buildChapel } from './chapel.js'
import { atmosphere } from './atmosphere.js'
import { curtains } from './curtains.js'
import { sample } from './path.js'
const V = T.Vector3,
  step = (a, b, x) => T.MathUtils.smoothstep(x, a, b)
export async function setup(canvas, sky, reduce, signal) {
  const [asset, artwork] = await Promise.all([unpack(), Promise.all(designs.map(stationery))])
  signal.throwIfAborted()
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: false,
    powerPreference: 'high-performance',
  })
  renderer.toneMapping = T.NeutralToneMapping
  renderer.toneMappingExposure = 0.83
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(38, 1, 0.045, 85)
  let optics
  function dispose() {
    const resources = new Set([scene.environment, ...artwork.map((card) => card.print.mask)])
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
  const palette = materials()
  scene.environment = studio()
  scene.environmentIntensity = 0.63
  scene.fog = new T.FogExp2(0xf3eeea, 0.026)
  const sun = new T.DirectionalLight(0xfff0db, 1.97)
  sun.position.set(-8, 10, 3.4)
  sun.target.position.set(0, 1, -4)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, {
    top: 14,
    bottom: -14,
    left: -11,
    right: 11,
    near: 0.5,
    far: 38,
  })
  sun.shadow.bias = -0.000126
  sun.shadow.normalBias = 0.0038
  const rimLight = new T.DirectionalLight(0xfff5ee, 0.97)
  rimLight.position.set(-4, 6, -10)
  scene.add(rimLight)
  const fill = new T.HemisphereLight(0xf2f5ff, 0xf2e8e4, 1.235)
  const softbox = new T.DirectionalLight(0xfffbf6, 0.73)
  softbox.position.set(2, 2, 7)
  scene.add(sun, sun.target, fill, softbox)
  const chapel = buildChapel(scene, asset, palette),
    soft = softShadow()
  const air = atmosphere(
    scene,
    chapel.petalMeshes,
    soft,
    palette,
    chapel.releaseMatrix,
    chapel.bounds,
  )
  const wind = { value: new T.Vector2(0, reduce ? 0 : 1) }
  const breeze = curtains(scene, palette.silk, wind)
  optics = lens(renderer, scene, camera)
  function shade(x, y, z, w, h, o) {
    let m = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({
        color: 0x503530,
        map: soft,
        transparent: true,
        opacity: o,
        depthWrite: false,
      }),
    )
    m.rotation.x = -Math.PI / 2
    m.position.set(x, y, z)
    scene.add(m)
    return m
  }
  for (const x of [-1, 1]) shade(2.21 * x, 0.564, -7, 2.3, 2.3, 0.37)
  const cards = displays(scene, palette, artwork, shade, wind)
  const hit = new T.Raycaster()
  function pick(x, y) {
    const rect = canvas.getBoundingClientRect()
    hit.setFromCamera(
      new T.Vector2((2 * (x - rect.left)) / rect.width - 1, 1 - (2 * (y - rect.top)) / rect.height),
      camera,
    )
    const result = hit.intersectObjects(
      cards.map((c) => c.mount),
      false,
    )
    return result[0]?.object.userData.index ?? -1
  }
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
  let dark = -1
  const shadowColor = new T.Color(0xf5f1ec),
    evening = new T.Color(0x616983)
  const white = new T.Color(0xfffcfd),
    torch = new T.Color(0xffedcf),
    moon = new T.Color(0xf2c787)
  let cost = 0,
    frames = 0,
    lowSpec = false
  const edgeGlint = new T.Sprite(
    new T.SpriteMaterial({
      map: soft,
      transparent: true,
      depthWrite: false,
      color: 0xffdda0,
      blending: T.AdditiveBlending,
      toneMapped: false,
    }),
  )
  edgeGlint.scale.setScalar(6.4)
  edgeGlint.position.set(-2.14, 5.78, -6.32)
  scene.add(edgeGlint)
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
    const original = magnification(start)
    const end = crop / (2 * Math.tan(T.MathUtils.degToRad(endFov * 0.5)))
    const distance = start * Math.pow(end / start, z)
    const align = step(0, 0.84, z)
    axis.normalize().lerp(normal, align).normalize()
    camera.position.copy(center).addScaledVector(axis, distance)
    camera.quaternion.slerp(faceRotation, align)
    camera.fov = T.MathUtils.lerp(camera.fov, endFov, z)
    card.placeInk({ z, start: original, scale: magnification(distance), aspect: camera.aspect })
    return distance
  }
  function draw(p, t, mouseX, mouseY, hover, visit, ambientOffset = 0, entrance = 0) {
    // Push in, arc under the lifting rim, then follow the tip into the wide shot.
    const detail = step(0, 0.204, p) * (1 - step(0.218, 0.478, p))
    const push = step(0, 0.151, p) * (1 - step(0.198, 0.366, p))
    const reveal = step(0.27, 0.486, p) * (1 - step(0.51, 0.84, p))
    const [_, ex, ey, ez, yaw, pitch, fov, roll, distance, minW] = sample(p - 0.138 * detail)
    const flat = distance * Math.cos(pitch)
    const ax = ex + flat * Math.sin(yaw),
      ay = ey + distance * Math.sin(pitch),
      az = ez - flat * Math.cos(yaw)
    const reading =
      1 - step(0.075, 0.38, Math.min(Math.abs(p - 2), Math.abs(p - 3), Math.abs(p - 4)))
    const ratio = camera.aspect
    const narrow = 1 - step(0.66, 1.48, ratio)
    const night = step(3.13, 3.975, p) * (1 - step(4.21, 4.97, p))
    if (Math.abs(night - dark) > 0.001) {
      dark = night
      sky.style.setProperty('--night', night.toFixed(3))
      document.body.classList.toggle('evening', night > 0.65)
      scene.fog.color.copy(shadowColor).lerp(evening, night)
      sun.color.copy(torch).lerp(moon, night)
      sun.intensity = 2.43 - 1.58 * night
      fill.intensity = 0.55 - 0.24 * night
      softbox.intensity = 0.245 + 0.18 * night
      scene.environmentIntensity = 0.385 - 0.1 * night
      palette[1].color.set(0xfffaf5).lerp(evening, 0.65 * night)
      palette[2].color.set(0xfffbf5).lerp(evening, 0.58 * night)
    }
    const wide = step(0, 0.6, p)
    const close = 1 - step(0.13, 0.56, p)
    const shift = reduce ? 0 : Math.cos(t * 0.38) * (0.012 + 0.037 * wide) * (1 - 0.78 * reading)
    rimLight.intensity = (0.93 - 0.67 * night) * wide
    scene.environmentIntensity = 0.397 - 0.093 * night + 0.081 * close
    sun.intensity = 2.49 - 1.74 * night - 1.23 * close
    sun.color.copy(torch).lerp(moon, night).lerp(white, close)
    softbox.intensity = 0.237 + 0.36 * night + 0.04 * close
    const sway = (0.045 + 0.113 * wide) * (1 - 0.6 * reading)
    // Keep the bottom of the envelope outside the taller portrait crop.
    const approachDistance = (0.16 + 1.16 * step(0.43, 0.82, ratio)) * entrance
    camera.position.set(
      ex + mouseX * sway + shift - 0.44 * detail + 0.84 * reveal + 0.56 * entrance,
      ey - mouseY * sway * 0.62 - 0.86 * detail + 0.62 * reveal + 0.235 * approachDistance,
      ez - 0.504 * push - 0.35 * reveal + approachDistance,
    )
    cameraAim.set(ax + mouseX * sway * 0.147, ay - mouseY * sway * 0.12, az)
    if (p < 0.15) cameraAim.y -= 0.03 * step(1.8, 2.85, ratio) * (1 - step(0, 0.15, p))
    const minFov = T.MathUtils.radToDeg(2 * Math.atan(minW / (2 * distance * ratio)))
    // Blend into the portrait limit without a kink when the two fields of view cross.
    const desired = fov + narrow * wide * 2.4 + close * step(1.82, 2.45, ratio) * 2.35
    const blend = Math.max(0, 2 - Math.abs(desired - minFov))
    camera.fov = Math.min(88, Math.max(desired, minFov) + (blend * blend) / 8)
    sky.style.backgroundPosition =
      50 + 19 * yaw - mouseX * 0.72 + '% ' + (51 + 15 * pitch + mouseY * 0.41) + '%'
    const openingAngle = chapel.update(54 + Math.min(p, 1) * 156, p)
    // One pressure wave crosses the sheer curtains and the rose shoots.
    const time = reduce ? 0 : t + ambientOffset
    wind.value.x = reduce ? 0 : time * 0.79 + p * 0.78
    air(time, p, night, openingAngle)
    breeze(p, night)
    edgeGlint.material.opacity = 0.31 * (1 - step(2.14, 2.84, p))
    edgeGlint.visible = edgeGlint.material.opacity > 0
    cards.forEach((c) => {
      c.update(p, visit ? null : reduce ? -1 : hover, night)
      c.placeInk(null)
    })
    const zoom = visit?.zoom || 0
    let focus = distance + approachDistance
    if (detail > 0) {
      // Keep the wax in focus as the flap tilts toward the lens.
      chapel.stamp.getWorldPosition(center)
      focus = T.MathUtils.lerp(distance, camera.position.distanceTo(center), detail)
      cameraAim.lerp(center, 0.9 * detail)
      cameraAim.y += 0.014 * detail
    }
    camera.lookAt(cameraAim)
    camera.rotateZ(roll - 0.154 * detail + 0.081 * reveal - 0.18 * entrance)
    if (zoom > 0) {
      const range = approach(cards[visit.index], zoom)
      focus = T.MathUtils.lerp(distance, range, step(0, 0.32, zoom))
    }
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    optics.draw(focus, (3 + reading * 2.46 + close * 6) * (1 - zoom))
  }
  // Reduce fill rate on slower graphics hardware without altering scroll timing.
  function profile(delta) {
    if (lowSpec || reduce) return
    if (delta > 0 && delta < 210) {
      cost += delta
      frames++
    }
    if (frames >= 40) {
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
