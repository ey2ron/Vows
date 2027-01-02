import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { designs, portraits } from '../invitations/designs'
import { add, mesh, batches, materials, step, studio, randomSequence } from './kit'
import { plantGarden } from './botany'
import { lanterns, stonework } from './architecture'
import { opening } from './opening'
import { displays, approach } from './displays'
import { pose } from './path'
import { lens } from './optics'

function twilight(scene, glow) {
  const finish = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: { night: { value: 0 }, time: { value: 0 } },
    vertexShader: `
 varying vec3 v;
 void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
 `,
    fragmentShader: `
 varying vec3 v;
 uniform float night,time;
 float rand(vec2 p){
    vec3 r=fract(p.xyx*vec3(.1031,.103,.0973));
    r+=dot(r,r.yzx+33.33);
    return fract((r.x+r.y)*r.z);
 }
 float noise(vec2 p){
    vec2 f=fract(p),a=floor(p);
    f=f*f*(3.-2.*f);
    return mix(mix(rand(a),rand(a+vec2(1.,0.)),f.x),mix(rand(a+vec2(0.,1.)),rand(a+1.),f.x),f.y);
 }
 float cloud(vec2 p){
    return .51*noise(p)+.27*noise(p*2.1)+.14*noise(p*4.15)+.08*noise(p*8.23);
 }
 void main(){
 vec3 ray=normalize(v);
 vec3 horizon=mix(vec3(.39,.201,.20),vec3(.066,.057,.142),night);
 vec3 zenith=mix(vec3(.047,.082,.2),vec3(.003,.007,.043),night);
 float e=smoothstep(-.08,.62,ray.y);
 vec3 sky=mix(horizon,zenith,sqrt(e));
 sky=mix(vec3(.006,.008,.016),sky,smoothstep(-.15,.004,ray.y));
 vec2 uv=ray.xz/(.21+max(ray.y,0.));
 float fog=cloud(uv*5.+vec2(.003*time,0.));
 float veil=smoothstep(.31,.86,fog)*smoothstep(-.04,.34,ray.y);
 sky=mix(sky,sky*vec3(.57,.53,.75)+mix(vec3(.057,.025,.04),vec3(.004,.003,.012),night),veil);
 vec3 dir=normalize(vec3(.18,.44,-1.));
 float moon=distance(ray,dir);
 float maria=cloud((ray.xy-dir.xy)*143.+13.34);
 float disc=(1.-smoothstep(.029,.03,moon))*(.67+.47*maria);
 sky+=vec3(.91,.92,1.)*(.1*exp(-moon*7.)+.23*exp(-moon*39.)+disc)*(1.-.53*veil);
 vec2 tile=ray.xz/(.4+ray.y)*170.;
 float hash=rand(floor(tile));
 sky+=step(.976,hash)*(1.-smoothstep(.006,.088,length(fract(tile)-.5)))*e;
 gl_FragColor=vec4(sky,1.);
 #include <colorspace_fragment>
 }`,
  })
  const sky = mesh(scene, new T.SphereGeometry(84, 32, 20), finish)
  const rng = randomSequence(71)
  const flies = Array.from({ length: 62 }, (_, i) => {
    const o = add(
      scene,
      new T.Sprite(
        new T.SpriteMaterial({
          color: '#ffdc73',
          map: glow,
          transparent: true,
          blending: T.AdditiveBlending,
          depthWrite: false,
        }),
      ),
    )
    o.scale.setScalar(0.092 + rng() * 0.094)
    o.position.z = 3 - rng() * 43
    return o
  })
  return (t, night, pos) => {
    sky.position.copy(pos)
    finish.uniforms.night.value = night
    finish.uniforms.time.value = t
    flies.forEach((o, i) => {
      o.position.x = (i % 2 ? 1.81 : -1.81) + 0.63 * Math.sin(t * 0.41 + 2 * i)
      o.position.y = 1.6 + Math.sin(t * 0.74 + i * 43)
      o.material.opacity = 0.74 * Math.max(0, Math.sin(t * 1.31 + i)) ** 4
    })
  }
}
function cleanup(scene, batch) {
  const owned = new Set()
  scene.traverse((o) => {
    if (o.isReflector) owned.add(o.getRenderTarget())
    if (o.isInstancedMesh) owned.add(o)
    if (o.geometry) owned.add(o.geometry)
    if (o.shadow) owned.add(o.shadow)
    if (o.customDepthMaterial) owned.add(o.customDepthMaterial)
    if (!o.material) return
    owned.add(o.material)
    for (const x of Object.values(o.material)) if (x?.isTexture) owned.add(x)
    for (const x of Object.values(o.material.uniforms || {}))
      if (x.value?.isTexture && !x.value.isRenderTargetTexture) owned.add(x.value)
  })
  if (scene.environment) owned.add(scene.environment)
  for (const [g, { distant }] of batch.levels) {
    owned.add(g)
    owned.add(distant)
  }
  owned.forEach((o) => o.dispose())
}

export async function setup(canvas, reduced, signal) {
  const image = new Image(),
    atlas = new Image(),
    details = new Image()
  details.src = '/assets/details.jpg'
  atlas.src = '/assets/materials.jpg'
  image.src = portraits(designs[1])
  const [model] = await Promise.all([
    new GLTFLoader().loadAsync('/assets/carving.glb'),
    image.decode(),
    atlas.decode(),
    details.decode(),
    ...['16px Display', 'italic 16px Display', '16px Script', '16px Sans'].map((name) =>
      document.fonts.load(name),
    ),
  ])
  const carving = model.scene.children[0].geometry
  model.scene.children[0].material.dispose()
  if (signal.aborted) carving.dispose()
  signal.throwIfAborted()
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: false,
    powerPreference: 'high-performance',
  })
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(45, 1, 0.022, 117)
  const optics = lens(renderer, scene, camera)
  const batch = batches(scene)
  const mirrors = renderer.extensions.has('EXT_color_buffer_float')
  signal.addEventListener(
    'abort',
    () => {
      cleanup(scene, batch)
      optics.dispose()
      renderer.dispose()
    },
    { once: true },
  )
  scene.environment = studio()
  scene.environmentIntensity = 0.188
  scene.fog = new T.FogExp2(0x785060, 0.036)
  const key = add(scene, new T.DirectionalLight('#ffd7b9', 1.37))
  const pavilion = add(scene, new T.PointLight('#ffae66', 6.8, 8, 1.6), 0, 3.1, -38)
  const moon = add(scene, new T.DirectionalLight('#b9caff', 1.12), 4, 8, -6)
  const hemi = add(scene, new T.HemisphereLight('#b7c8ff', '#a16360', 0.75))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 0.1, far: 21 })
  key.shadow.normalBias = 0.009
  key.shadow.bias = -0.0006
  scene.add(key.target)
  const m = materials(atlas, details),
    wind = { value: 0 }
  const sky = twilight(scene, m.glow)
  const roses = plantGarden(scene, batch, m, wind)
  const fountain = stonework(scene, m, batch, roses)
  const candles = lanterns(scene, m, batch, roses)
  const rose = opening(scene, m)
  const cards = displays(scene, m, carving, image, roses)
  roses.settle()
  batch.flush()
  const panels = cards.map((c) => c.panel),
    ray = new T.Raycaster()
  function pick(x, y) {
    const rect = canvas.getBoundingClientRect()
    ray.setFromCamera(
      { x: ((x - rect.left) * 2) / rect.width - 1, y: 1 - ((y - rect.top) * 2) / rect.height },
      camera,
    )
    const hit = ray.intersectObjects(panels, false)[0]
    return hit && hit.distance < 6.5 ? hit.object.userData.index : -1
  }
  let scale = 1,
    frames = 0,
    cost = 0,
    economy = false
  function size() {
    camera.aspect = innerWidth / innerHeight
    renderer.setPixelRatio(
      scale * Math.min(devicePixelRatio, 1.85, Math.sqrt(2170000 / (innerWidth * innerHeight))),
    )
    renderer.setSize(innerWidth, innerHeight, false)
    optics.resize()
  }
  size()
  optics.prepare()
  function draw(p, t, x, y, hover, visit) {
    const night = step(1.91, 6.06, p),
      end = step(6.21, 6.96, p)
    const zoom = visit?.zoom || 0
    const time = reduced ? 0 : t
    wind.value = time
    let focus = pose(camera, p, x, y),
      mag = 1
    const waterFocus = step(5.14, 5.29, p) * (1 - step(5.344, 5.414, p))
    if (waterFocus)
      focus = T.MathUtils.lerp(
        focus,
        Math.hypot(camera.position.x + 0.58, camera.position.y - 1.66, camera.position.z + 23.9),
        waterFocus,
      )
    if (zoom) {
      const a = approach(camera, cards[visit.index].panel, zoom)
      focus = a.distance
      mag = a.mag
    }
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    cards.forEach((c, i) =>
      c.update(p, time, visit?.index === i ? zoom : 0, hover, mag, camera.aspect),
    )
    const eye = camera.position
    batch.focus(eye)
    sky(time, night, eye)
    rose(p, time)
    candles(p, time, eye)
    fountain(time, p, mirrors && !economy && zoom < 0.6)
    roses.fall(time)
    key.position.set(-4 + 0.032 * Math.sin(time * 4.2), 7, eye.z + 1.77)
    key.target.position.set(0, 0, eye.z - 3.12)
    key.intensity = 1.11 - 0.81 * night
    moon.intensity = 0.71 + 0.33 * night
    pavilion.intensity = 6 + night * 6 + 0.28 * Math.sin(time * 4.11)
    hemi.intensity = 0.34 - 0.19 * night
    scene.environmentIntensity = 0.117 - 0.057 * night
    scene.fog.color.set('#483348').lerp(new T.Color('#19234a'), night)
    scene.fog.density = (0.026 + 0.003 * night) * (1 - 0.8 * end)
    const near = 1 - step(0.52, 0.92, p)
    optics.draw(
      focus,
      (2.05 + near * 12.15 + 2.1 * step(1.4, 1.95, p)) * (1 - zoom) * (1 - 0.8 * end),
    )
  }
  function profile(dt) {
    if (reduced || economy) return
    cost += dt
    if (++frames < 40) return
    const ms = cost / frames
    frames = cost = 0
    if (ms > 34 && scale > 0.72) {
      scale = Math.max(0.71, scale - 0.145)
      size()
    } else if (ms > 42) {
      economy = true
      optics.economy()
      renderer.shadowMap.enabled = false
    }
  }
  return { draw, pick, profile, size }
}
