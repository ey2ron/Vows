import * as T from 'three'
import { group, mesh, drum, box, pipe, ctx, texture, surface, basic, PI, smooth } from './kit.js'
import { acrylic } from './pass.js'
import { designs } from '../invitations/designs'
import { artwork } from '../invitations/print'

export const width = 0.27,
  height = 0.378
function setupDisplay(root, k, i) {
  const { shade, stone, brass, silver, iron, oak, teal } = k
  const sheet = group(root)
  const table = group(root, 0, -height / 2 - 0.036, 0)
  let update = () => {}
  if (i === 0) {
    // Countertop at 1.071 m
    acrylic(table, k, 0.375)
    for (const [x, z] of [
      [0.337, -0.023],
      [-0.369, -0.102],
    ]) {
      shade(table, x, 0, z, 0.24, 0.21)
      drum(table, k.cloth, x, 0.009, z, 0.098, 0.015, 0.071)
      drum(table, k.stone, x, 0.068, z, 0.066, 0.113, 0.045)
      drum(table, brass, x, 0.124, z, 0.0668, 0.003)
      drum(table, basic(0x613722), x, 0.126, z, 0.061, 0.002)
      mesh(table, new T.TorusGeometry(0.032, 0.006, 9, 32), k.stone, x + 0.059, 0.079, z)
    }
    const tie = surface(0x075458, 0.81, 0, { bumpMap: k.woven, bumpScale: 0.001 })
    mesh(table, new T.TorusGeometry(0.087, 0.008, 6, 56), tie, -0.291, 0.012, 0.095).rotation.x =
      PI / 2
    box(table, tie, -0.212, 0.014, 0.159, 0.196, 0.009, 0.027, 0.003).rotation.y = 0.08
    box(table, brass, -0.098, 0.015, 0.151, 0.043, 0.013, 0.033, 0.003)
    update = (p) => {
      sheet.rotation.y = PI * (1 - smooth(1.46, 1.926, p))
    }
  } else if (i === 2) {
    box(table, oak, 0, -0.058, -0.26, 2.62, 0.116, 1.24, 0.026)
    for (const x of [-1, 1]) box(table, k.walnut, x, -0.45, -0.23, 0.081, 0.88, 0.9)
    box(table, k.frost, 0, 0.018, 0, 0.44, 0.036, 0.145, 0.006)
    box(table, teal, -0.395, 0.018, 0.034, 0.245, 0.035, 0.307, 0.013).rotation.y = 0.19
    box(table, k.stone, -0.395, 0.038, 0.034, 0.229, 0.006, 0.283, 0.003).rotation.y = 0.19
    const pen = group(table, -0.326, 0.055, 0.065)
    pen.rotation.y = -0.21
    drum(pen, iron, 0, 0, 0, 0.008, 0.19).rotation.x = PI / 2
    drum(pen, brass, 0, 0, 0.098, 0.008, 0.019, 0.002).rotation.x = PI / 2
    pipe(
      pen,
      brass,
      [
        [0, 0, -0.09],
        [0, 0.01, -0.085],
        [0, 0.01, -0.035],
      ],
      0.002,
    )
    for (let j = 0; j < 4; j++)
      box(
        table,
        j % 2 ? teal : k.stone,
        0.411,
        0.007 + j * 0.009,
        0.01,
        0.214,
        0.009,
        0.29,
        0.004,
      ).rotation.y = -0.11 - j * 0.027
    const tabs = ['#ee8c50', '#82c0ec', '#5b9c76'].map((color, j) => {
      const tab = group(table, 0, 0.043, -0.022 - j * 0.013)
      const g = ctx(480, 690)
      g.fillStyle = color
      g.fillRect(0, 0, 480, 690)
      g.fillStyle = '#163734'
      g.textAlign = 'center'
      g.font = '32px Manrope'
      g.fillText(
        '0' + (j + 1) + '  /  ' + ['MAP', 'BUILD', 'TEST'][j],
        240 + (j - 1) * 77 + (j === 1 ? 72 : 0),
        57,
      )
      mesh(
        tab,
        new T.PlaneGeometry(0.248, 0.354),
        new T.MeshBasicMaterial({ map: texture(g), side: T.DoubleSide }),
        0,
        0.177,
        0,
      )
      return tab
    })
    update = (p) =>
      tabs.forEach((tab, j) => {
        const fan = smooth(3.65 + j * 0.047, 3.942 + j * 0.023, p) * (1 - smooth(4.09, 4.45, p))
        tab.rotation.z = (1 - j) * fan * 0.455
        tab.position.y = 0.041 + (0.087 - 0.008 * Math.abs(j - 1)) * fan
      })
  } else {
    const y = root.position.y + table.position.y - (i === 4 ? 0.765 : 0)
    const m = i === 1 ? teal : i === 3 ? iron : k.walnut
    drum(table, m, 0, -y / 2 - 0.016, 0, 0.297, y - 0.032, 0.354)
    drum(table, i === 4 ? brass : i === 3 ? silver : stone, 0, -0.016, 0, 0.313, 0.032)
    drum(table, i === 3 ? k.blue : k.lamp, 0, -0.054, 0, 0.302, 0.012)
    drum(table, brass, 0, -y + 0.043, 0, 0.356, 0.081)
    box(table, i === 3 ? silver : brass, 0, 0.021, 0, 0.227, 0.042, 0.06, 0.005)
    shade(table, 0, 0, 0, 0.451, 0.19)
    shade(table, 0, -y, 0, 1.53, 1.36)
    if (i === 3) {
      const plinth = group(table, 0.69, 0, -1.14)
      drum(plinth, iron, 0, -y / 2, 0, 0.53, y, 0.54)
      drum(plinth, silver, 0, 0.006, 0, 0.537, 0.036)
      drum(plinth, k.blue, 0, 0.034, 0, 0.44, 0.021)
      box(plinth, k.glass, 0, 0.576, 0, 1.05, 1.11, 1.05, 0.009)
      for (const x of [-0.524, 0.524])
        for (const z of [-0.524, 0.524]) box(plinth, silver, x, 0.583, z, 0.008, 1.11, 0.008)
      const product = group(plinth, 0, 0.52, 0)
      product.name = 'Orbit'
      mesh(product, new T.TorusGeometry(0.347, 0.095, 28, 88), iron)
      for (const r of [0.286, 0.411])
        mesh(product, new T.TorusGeometry(r, 0.008, 10, 88), silver, 0, 0, 0.069)
      const slots = new T.InstancedMesh(new T.BoxGeometry(0.005, 0.096, 0.024), k.teal, 112)
      for (let j = 0; j < 112; j++) {
        const a = (2 * PI * j) / 112
        slots.setMatrixAt(
          j,
          new T.Matrix4()
            .makeRotationZ(-a)
            .setPosition(0.348 * Math.sin(a), 0.348 * Math.cos(a), 0.085),
        )
      }
      product.add(slots)
      drum(plinth, iron, 0, 0.081, 0, 0.225, 0.091, 0.265)
      const spot = new T.PointLight(0xbbf6ff, 0, 2.1)
      plinth.add(spot)
      spot.position.set(0.08, 0.51, 0.72)
      update = (p, t) => {
        const a = smooth(4.45, 4.97, p)
        spot.intensity = a * 1.38
        product.rotation.y = -0.48 + 0.91 * a + 0.32 * Math.sin(t * 0.64)
      }
    }
  }
  return { sheet, update }
}

export async function stations(scene, k, photo) {
  const cards = []
  for (const [i, d] of designs.entries()) {
    const [x, y, z, bearing] = d.mount
    const root = group(scene, x, y, z)
    root.rotation.y = bearing
    const { sheet, update } = setupDisplay(root, k, i)
    const isGlass = i === 3
    const stock = surface(d.stock, isGlass ? 0.23 : 0.75, isGlass ? 0.38 : 0, {
      bumpMap: k.fibres,
      bumpScale: 0.00022,
      transparent: isGlass,
      opacity: isGlass ? 0.916 : 1,
    })
    const board = box(sheet, stock, 0, 0, 0, width, height, 0.008, 0.0038)
    board.userData.index = i
    const art = texture(await artwork(d, photo, i === 0))
    art.wrapS = art.wrapT = T.ClampToEdgeWrapping
    const uniforms = {
      art: { value: art },
      scale: { value: 1 },
      phase: { value: -1 },
      clock: { value: 0 },
      id: { value: i },
      zoom: { value: 0 },
      color: { value: new T.Color(d.stock) },
    }
    const material = new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `
    uniform sampler2D art;uniform float scale,phase,id,clock,zoom;uniform vec3 color;
    varying vec2 v;
    void main(){
     vec2 uv=(v-.5)/scale+.5;
     float inside=step(0.,min(uv.x,uv.y))*step(max(uv.x,uv.y),1.);
     vec4 ink=texture2D(art,uv);ink.a*=inside;
     float foil=step(ink.b*1.25,ink.r);
     // Bright bevel on the illuminated edge and a contact line below it.
     if(id==0. || id==4. || id==3.){
      vec2 offset=vec2(-.0014,.001);
      float slope=texture2D(art,uv+offset).a-texture2D(art,uv-offset).a;
      ink.rgb*=1.-.46*slope*foil*(1.-zoom);
     }
     if(id==1.)foil=step(ink.r*1.3,ink.g);
     if(id==3.)foil=1.;
     float sweep=exp(-abs(uv.x+uv.y*.34-phase)*16.)*(1.-smoothstep(.25,.82,zoom));
     if(id==1. && uv.y<.47 && uv.y>.16)ink.rgb+=foil*vec3(.05,.29,.22)*pow(.5+.5*sin(19.*uv.x-3.*uv.y-1.8*clock),6.);
     ink.rgb*=1.+foil*(.22*cos(12.*uv.x+6.*uv.y+clock*.58)+1.4*sweep);
     float coverage=smoothstep(.48,.95,zoom);
     vec3 col=mix(color,ink.rgb,ink.a);
     gl_FragColor=vec4(mix(ink.rgb,col,coverage),mix(ink.a,1.,coverage));
     if(id==3.){
      // Dense smoked band under the inscription protects the silver type.
      float density=.76*(1.-smoothstep(.28,.4,uv.y))*(1.-coverage);
      gl_FragColor.rgb=mix(gl_FragColor.rgb,color,density*(1.-ink.a));
      gl_FragColor.a=max(gl_FragColor.a,density);
      gl_FragColor.rgb+=vec3(.35,.45,.55)*sweep;
      gl_FragColor.a=max(gl_FragColor.a,sweep*.65);
     }
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`,
    })
    const panel = mesh(sheet, new T.PlaneGeometry(width, height), material, 0, 0, 0.0041)
    panel.castShadow = false
    panel.renderOrder = 6
    if (i === 0) {
      const back = mesh(
        sheet,
        new T.PlaneGeometry(width, height),
        new T.MeshBasicMaterial({ map: texture(await artwork(d, photo)), transparent: true }),
        0,
        0,
        -0.0041,
      )
      back.rotation.y = PI
    }
    cards.push({
      root,
      panel,
      board,
      update(p, t, zoom) {
        update(p, t)
        uniforms.clock.value = t
        uniforms.phase.value = -0.18 + 1.9 * smooth(i + 1.69, i + 2.035, p)
        uniforms.zoom.value = zoom
        uniforms.scale.value = 1
      },
      fit(magnification, aspect, zoom) {
        const fit = Math.min(
          0.84 / (height * magnification),
          (0.94 * aspect) / (width * magnification),
        )
        uniforms.scale.value = T.MathUtils.lerp(1, fit, smooth(0, 0.62, zoom))
      },
    })
  }
  return cards
}
