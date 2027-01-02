import * as T from 'three'
import { add, mesh, tube, pi, tone, step, colorMap, V } from './kit'
import { engrave } from '../invitations/print'
import { designs } from '../invitations/designs'
import { bloom, petalColor } from './botany'
export const width = 0.632,
  height = 0.948
export const centerY = (i) => 1.066 + height / 2 + (i === 4 ? 0.27 : 0)
function print(d, image, m) {
  const plate = colorMap(engrave(d, image))
  const uniforms = {
    ink: { value: plate },
    stock: { value: new T.Color(d.stock) },
    textureMap: { value: d.id === 'scarlet' ? m.pile : m.paper },
    ratio: { value: new T.Vector2(1, 1) },
    open: { value: 0 },
    sun: { value: 0 },
    reveal: { value: 1 },
    nap: { value: d.id === 'scarlet' ? 1 : 0 },
    metalMap: { value: m.patina },
  }
  const finish = new T.ShaderMaterial({
    uniforms,
    vertexShader: `varying vec2 p;
   void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
    uniform vec3 stock;
    uniform sampler2D ink,textureMap;
    uniform float open,sun,reveal,nap;
    uniform sampler2D metalMap;
    uniform vec2 ratio;
    varying vec2 p;
    void main(){
      vec2 uv=(p-.5)*ratio+.5;
      vec4 medium=texture2D(ink,uv);
      if(max(abs(uv.x-.5),abs(uv.y-.5))>.499)medium.a=0.;
      float fiber=texture2D(textureMap,p*vec2(2.23,3.34)).r;
      float grit=(fiber-mix(.928,.34,nap))*mix(1.45,2.65,nap);
      float metal=texture2D(metalMap,p*vec2(2.74,4.11)).g;
      float shadow=1.-.19*length(p-.5)+.075*sin(5.*p.x+3.*p.y)-.05*p.y;
      vec3 rgb=stock*(shadow+grit*.47);
      float glint=exp(-100.*pow(abs(uv.x+uv.y*.53-.55-sun),2.));
      float rim=texture2D(ink,uv+vec2(.0014,-.0015)).a;
      float recess=texture2D(ink,uv+vec2(-.0023,.0026)).a;
      float edge=max(abs(uv.x-.5),abs(uv.y-.5));
      float visibleInk=mix(reveal,1.,smoothstep(.39,.43,edge));
      medium.a*=visibleInk;
      rim*=visibleInk;
      rgb*=.36+.64*reveal;
      float foil=smoothstep(.04,.47,medium.r);
      rgb*=1.-.21*visibleInk*max(0.,recess-medium.a);
      rgb=mix(rgb*(1.-.18*rim),medium.rgb*(1.+.46*glint*foil+.19*grit+.26*(metal-.64)*foil),medium.a);
      rgb+=foil*medium.a*vec3(.42,.27,.09)*(glint+max(0.,medium.a-rim));
      gl_FragColor=vec4(rgb*(.35+.65*open),1.);
      #include <colorspace_fragment>
    }`,
  })
  return finish
}
export function displays(scene, m, carving, image, plants) {
  // Planar coordinates for the cap avoid stretching the fluted shaft UVs
  // across the flat top during close-ups.
  const { position, uv } = carving.attributes
  for (let i = 0; i < position.count; i++)
    if (position.getY(i) > 0.999) {
      uv.setXY(i, 0.5 + position.getX(i), 0.5 + position.getZ(i))
    }
  const goldRose = bloom(55, 1)
  return designs.map((d, i) => {
    const root = add(scene, new T.Group(), d.x, i === 4 ? 0.27 : 0, d.z)
    root.rotation.y = d.angle
    plants.column(d.x, d.z, 0.47, root.position.y + 1)
    mesh(root, carving, m.stone).castShadow = true
    m.shadow(root, 0, 0.009, 0, 1.75)
    m.shadow(root, 0, 1.004, 0, 0.89, 0.48)
    // Scroll feet and a saddle on the reading lip.
    for (const s of [-1, 1]) {
      m.shadow(root, 0.245 * s, 1.005, 0.17, 0.09, 0.13)
      const foot = tube(
        [
          [0.246 * s, 1.018, 0.174],
          [0.218 * s, 1.03, 0.154],
          [0.214 * s, 1.122, 0.063],
          [0.214 * s, 1.073, 0.05],
          [0.214 * s, 1.043, -0.037],
          [0.214 * s, 1.026, -0.204],
        ],
        0.012,
        10,
        32,
      )
      mesh(root, foot, m.brass)
      mesh(root, new T.SphereGeometry(0.018, 16, 12), m.brass, s * 0.245, 1.02, 0.174)
    }
    mesh(root, new T.BoxGeometry(0.474, 0.024, 0.079), m.brass, 0, 1.054, -0.006)
    mesh(
      root,
      tube(
        [
          [-0.17, 1.019, -0.184],
          [0, 1.512, -0.071],
          [0.17, 1.019, -0.184],
        ],
        0.012,
      ),
      m.brass,
    )
    const mount = add(root, new T.Group(), 0, 1.066, 0)
    mount.rotation.x = -0.073
    const body = mesh(
      mount,
      new T.BoxGeometry(width + 0.012, height + 0.012, i === 2 ? 0.088 : 0.025),
      m.brass,
      0,
      height / 2,
      i === 2 ? -0.048 : -0.017,
    )
    body.castShadow = true
    const front = print(d, i === 1 ? image : undefined, m)
    const panel = mesh(mount, new T.PlaneGeometry(width, height), front, 0, height / 2, 0)
    panel.userData.index = i
    let hinge, emblem, film
    const pearls = []
    if (i === 1 || i === 2) {
      hinge = add(mount, new T.Group(), -width / 2, 0, 0.006)
      if (i === 2) {
        const cover = mesh(
          hinge,
          new T.BoxGeometry(width, height, 0.031),
          tone('#57081b', 0.86, 0, { bumpMap: m.weave, bumpScale: 0.004 }),
          width / 2,
          height / 2,
          0,
        )
        cover.castShadow = true
        // Share the engraved plate, but let the lid shade the inner lettering
        // until the crest on the outside has turned away from the viewer.
        const lid = new T.ShaderMaterial({
          vertexShader: front.vertexShader,
          fragmentShader: front.fragmentShader,
          uniforms: { ...front.uniforms, reveal: { value: 1 } },
        })
        mesh(hinge, new T.PlaneGeometry(width, height), lid, width / 2, height / 2, 0.016)
      } else {
        film = mesh(
          hinge,
          new T.PlaneGeometry(width, height, 22, 22),
          tone('#fff9ed', 0.72, 0, {
            alphaMap: m.paper,
            emissive: '#fff2d9',
            emissiveIntensity: 0.48,
            transparent: true,
            opacity: 0.33,
            side: T.DoubleSide,
            depthWrite: false,
          }),
          width / 2,
          height / 2,
          0,
        )
        const pearl = tone('#ffeed4', 0.17, 0.38, { emissive: '#ac8461', emissiveIntensity: 0.48 })
        const bead = new T.SphereGeometry(0.009, 14, 10)
        for (let j = 0; j < 21; j++) {
          pearls.push(mesh(hinge, bead, pearl, width - 0.026, 0.045 + 0.043 * j, 0.006))
        }
      }
    }
    if (i === 4) {
      emblem = mesh(
        mount,
        goldRose,
        tone('#ffcb78', 0.29, 0.8, {
          side: T.DoubleSide,
          envMapIntensity: 1.22,
          emissive: '#854e1b',
          emissiveIntensity: 0.65,
          vertexColors: true,
        }),
        0,
        0.686,
        0.008,
      )
      emblem.material.onBeforeCompile = petalColor
      emblem.scale.set(0.049, 0.049, 0.025)
    }
    // Bouquet on the outside shoulder, clear of the swept opening volume.
    for (let j = 0; j < 9; j++) {
      const s = d.x > 0 ? 1 : -1
      plants.cluster(
        d.x + s * (0.525 + 0.093 * Math.cos(j * 2.4)),
        root.position.y + 0.933 - j * 0.055,
        d.z + 0.11 * Math.sin(j * 2.4) + 0.12,
        0.076 + j * 0.004,
        i === 1,
      )
    }
    function update(p, t, zoom, hover, mag = 1, aspect = 1) {
      const u = front.uniforms
      if (i === 2) u.reveal.value = step(0.241, 0.355, zoom)
      const fitH = Math.min(0.76, aspect * 1.28)
      const scale = step(0.02, 0.75, zoom)
      const h = 1 + ((height * mag) / (fitH + 0.038 * Math.sin(zoom * pi)) - 1) * scale
      u.ratio.value.set(h, h)
      u.open.value = 1 - step(0.32, 1.18, Math.abs(p - i - 2))
      u.sun.value =
        0.058 * Math.sin(t * 0.58 + i) +
        0.85 * zoom +
        (hover === i ? 0.16 : 0) +
        0.16 * Math.sin(p * 4)
      if (hinge) {
        const breeze =
          i === 1
            ? (0.084 + 0.062 * Math.sin(t * 0.85) + 0.041 * Math.cos(t * 1.34)) * step(2.5, 2.95, p)
            : 0
        if (film) {
          // Bend around the sewn edge on a circular arc. Pearl positions
          // follow that same arc so the thread remains against the vellum.
          const curve = (u, v) => {
            const pull =
              0.165 + 0.069 * Math.sin(t * 1.19 + v * 1.6) + 0.035 * Math.cos(t * 0.92 + v * 2.8)
            const turn =
              pull * (1 - step(0.12, 0.48, zoom)) + 0.38 * Math.sin(pi * step(0, 0.52, zoom))
            const angle = turn * u,
              length = u * width
            const x = turn < 0.00001 ? length : (width * Math.sin(angle)) / turn
            const z = turn < 0.00001 ? 0 : (width * (1 - Math.cos(angle))) / turn
            return [x, z]
          }
          const { position: vertices, uv } = film.geometry.attributes
          for (let n = 0; n < vertices.count; n++) {
            const [x, z] = curve(uv.getX(n), uv.getY(n))
            vertices.setX(n, x - width / 2)
            vertices.setZ(n, z)
          }
          for (const bead of pearls) {
            const [x, z] = curve(1 - 0.026 / width, bead.position.y / height)
            bead.position.x = x
            bead.position.z = z + 0.0055
          }
          vertices.needsUpdate = true
          film.geometry.computeVertexNormals()
        }
        hinge.rotation.y = -breeze - 2.98 * step(0, 0.59, zoom)
        hinge.visible = zoom < 0.9
      }
      if (emblem) {
        emblem.visible = zoom < 0.45
        emblem.scale.set(0.052, 0.052, 0.033).multiplyScalar(1 - step(0.05, 0.45, zoom))
      }
    }
    return { panel, update }
  })
}

export function approach(camera, panel, z) {
  panel.updateWorldMatrix(true, false)
  const q = panel.getWorldQuaternion(new T.Quaternion())
  const center = panel.getWorldPosition(new V())
  const axis = camera.position.clone().sub(center),
    start = axis.length()
  const normal = new V(0, 0, 1).applyQuaternion(q)
  const endFov = T.MathUtils.clamp(camera.fov * 0.86, 28, 46)
  const end =
    Math.min(height * 0.88, (width * 0.9) / camera.aspect) / (2 * Math.tan((endFov * pi) / 360))
  const distance = start * Math.pow(end / start, z),
    align = step(0, 0.83, z)
  camera.position
    .copy(center)
    .addScaledVector(axis.normalize().lerp(normal, align).normalize(), distance)
  camera.quaternion.slerp(q, align)
  camera.fov = T.MathUtils.lerp(camera.fov, endFov, z)
  return { distance, mag: 1 / (2 * distance * Math.tan((camera.fov * pi) / 360)) }
}
