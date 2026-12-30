import * as T from 'three'

// Positions are in viewport heights. Let the corners slip at different
// times, then conserve the lengths of the warp, weft and diagonal fibers.
function drape(aspect: number) {
  const width = aspect * 1.28 + 0.22
  const height = 1.24
  const nx = Math.round(T.MathUtils.clamp(width * 37, 44, 128))
  const ny = 54
  const geometry = new T.PlaneGeometry(width, height, nx, ny)
  const pos = geometry.attributes.position
  const stride = nx + 1
  const points = pos.array
  const delay = new Float32Array(pos.count)
  const { sin, cos, exp } = Math
  const gaussian = (x: number) => exp(-x * x)
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const u = x / aspect
    // Long bias folds run diagonally from the supports. Keep the center
    // under light tension so the monogram reads clearly while at rest.
    const a = x + 0.55 * y + 0.32 * y * y
    const b = x - 0.67 * y + 0.2 * sin(4 * x + y)
    const gather = 0.18 + 0.72 * (1 - gaussian(4.5 * u) * gaussian(5 * y))
    const z =
      gather *
      (0.035 * sin(9 * a + 1.4 * cos(4 * y)) +
        0.018 * cos(15 * b + 1.1) +
        0.006 * sin(28 * a + 0.6 * sin(12 * b)) +
        0.002 * cos(43 * b + 2 * sin(7 * a)))
    pos.setXYZ(i, x, y - 0.064, z)
    delay[i] = 0.015 + 0.235 * gaussian((u - 0.46) * 3.6) + 0.11 * gaussian((u + 0.47) * 5)
  }
  const rest = points.slice()
  const previous = points.slice()
  const links: number[] = []
  function join(i: number, j: number, stiffness: number) {
    const a = i * 3,
      b = j * 3
    const length = Math.hypot(
      rest[a] - rest[b],
      rest[a + 1] - rest[b + 1],
      rest[a + 2] - rest[b + 2],
    )
    links.push(a, b, length, stiffness * 0.5)
  }
  for (let i = 0; i < pos.count; i++) {
    const col = i % stride
    if (col) join(i, i - 1, 1)
    if (i >= stride) {
      join(i, i - stride, 1)
      if (col) join(i, i - stride - 1, 0.44)
      if (col < nx) join(i, i - stride + 1, 0.44)
    }
    if (col > 1) join(i, i - 2, 0.4)
    if (i >= 2 * stride) join(i, i - 2 * stride, 0.4)
  }
  const constraints = new Float32Array(links)
  const hz = 90
  let tick = 0
  function step() {
    const t = ++tick / hz
    for (let i = 0; i < pos.count; i++) {
      const k = i * 3
      if (i < stride && t < delay[i]) continue
      const age = Math.max(0, t - delay[i])
      const release = T.MathUtils.smoothstep(age, 0, 0.08)
      const x = rest[k],
        y = rest[k + 1]
      // Verlet integration with air drag. A pocket of air rolls under
      // the loose edge, travelling down the sheet as it gathers speed.
      const billow = release * gaussian(7 * (y - 0.54 + age * 0.86))
      const gust = 0.6 * sin(6 * x + 2 * y + 3 * t) + 0.4 * cos(11 * x - 4 * y)
      const px = points[k],
        py = points[k + 1],
        pz = points[k + 2]
      points[k] += (px - previous[k]) * 0.982 + (0.28 * gust - 0.32 * x) / (hz * hz)
      points[k + 1] += (py - previous[k + 1]) * 0.994 - (release * (5.1 + 0.32 * gust)) / (hz * hz)
      points[k + 2] +=
        (pz - previous[k + 2]) * 0.957 +
        (billow * (6 + 3 * gust) + 1.6 * gust - 14 * (pz - rest[k + 2])) / (hz * hz)
      previous[k] = px
      previous[k + 1] = py
      previous[k + 2] = pz
    }
    for (let pass = 0; pass < 3; pass++) {
      for (let k = 0; k < constraints.length; k += 4) {
        const a = constraints[k],
          b = constraints[k + 1]
        const x = points[b] - points[a],
          y = points[b + 1] - points[a + 1],
          z = points[b + 2] - points[a + 2]
        const length = Math.sqrt(x * x + y * y + z * z)
        const pull = (1 - constraints[k + 2] / Math.max(length, 1e-6)) * constraints[k + 3]
        points[a] += x * pull
        points[a + 1] += y * pull
        points[a + 2] += z * pull
        points[b] -= x * pull
        points[b + 1] -= y * pull
        points[b + 2] -= z * pull
      }
      for (let i = 0; i < stride; i++) {
        if (t < delay[i]) pos.setXYZ(i, rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2])
      }
    }
  }
  return {
    geometry,
    update(t: number) {
      while (tick < Math.round(t * hz)) step()
      pos.needsUpdate = true
      geometry.computeVertexNormals()
    },
  }
}

export function createSilk(patch: HTMLCanvasElement) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true })
  if (!context) return null
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  const scene = new T.Scene()
  const aspect = innerWidth / innerHeight
  const camera = new T.OrthographicCamera(-aspect / 2, aspect / 2, 0.5, -0.5, 0.01, 6)
  camera.position.z = 3
  const embroidery = new T.CanvasTexture(patch)
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: {
      embroidery: { value: embroidery },
      extent: { value: new T.Vector2() },
      patchSize: { value: new T.Vector2() },
    },
    vertexShader: `
      varying vec3 N;
      varying vec2 cloth;
      uniform vec2 extent;
      void main(){
        cloth=(uv-.5)*extent-vec2(0.,.064);
        N=normal;
        vec3 p=position;
        p.xy*=1.+.38*p.z;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      uniform sampler2D embroidery;
      uniform vec2 patchSize;
      varying vec2 cloth;
      varying vec3 N;
      void main(){
        vec3 n=normalize(N);
        if(!gl_FrontFacing)n=-n;
        vec3 L=normalize(vec3(-.64,.79,.93));
        vec3 H=normalize(L+vec3(0.,0.,1.));
        float key=max(0.,dot(n,L));
        float sheen=pow(max(0.,dot(n,H)),21.);
        float rim=pow(1.-abs(n.z),2.);
        // Warm bounce light in the creases, with cooler satin highlights.
        vec3 color=vec3(.786,.753,.70) + key*vec3(.185,.199,.222)
          + sheen*vec3(.085,.09,.105) + rim*.1;
        float seam=.556-cloth.y;
        color+=.042*exp(-pow(abs(seam-.002)*550.,2.))
              -.048*exp(-pow(abs(seam-.009)*650.,2.));
        vec4 stitch=texture2D(embroidery,cloth/patchSize+.5);
        color=mix(color,stitch.rgb*(.76+.32*key+.23*sheen),stitch.a);
        float fiber=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
        gl_FragColor=vec4(color+(fiber-.5)*.023,1.);
      }`,
  })
  let fabric = drape(aspect)
  let progress = 0
  const mesh = new T.Mesh(fabric.geometry, material)
  mesh.frustumCulled = false
  scene.add(mesh)
  function size() {
    const ratio = innerWidth / innerHeight
    if (camera.right !== ratio / 2) {
      mesh.geometry.dispose()
      fabric = drape(ratio)
      mesh.geometry = fabric.geometry
    }
    camera.left = -ratio / 2
    camera.right = ratio / 2
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, 2, Math.sqrt(2400000 / (innerWidth * innerHeight))),
    )
    renderer.setSize(innerWidth, innerHeight, false)
    const { width, height } = mesh.geometry.parameters
    material.uniforms.extent.value.set(width, height)
    const scale = Math.min(1.18, innerWidth / 420, innerHeight / 350) / innerHeight
    material.uniforms.patchSize.value.set(360 * scale, 184 * scale)
    draw(progress)
  }
  function draw(t: number) {
    progress = t
    fabric.update(t)
    renderer.render(scene, camera)
  }
  size()
  window.addEventListener('resize', size)
  return {
    canvas,
    draw,
    dispose() {
      window.removeEventListener('resize', size)
      mesh.geometry.dispose()
      embroidery.dispose()
      material.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
