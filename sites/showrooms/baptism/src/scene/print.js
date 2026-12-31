import * as T from 'three'
import { dateLabel } from '../invitations/designs'
import { randomSequence } from './studio'
export async function loadPrint() {
  const photo = new Image(),
    artwork = new Image()
  artwork.src = '/assets/watercolour.webp'
  photo.src = '/assets/families.webp'
  await Promise.all([
    photo.decode(),
    artwork.decode(),
    ...['16px Display', 'italic 16px Display', '16px Script', '16px Sans'].map((f) =>
      document.fonts.load(f),
    ),
  ])
  return { photo, artwork }
}

// Keep all decoration in page coordinates, including the translucent leaf.
function imprint(g, artwork, tile, x, y, w, h, opacity = 1) {
  const a = artwork.width * 0.5,
    b = artwork.height * 0.5
  g.save()
  g.globalCompositeOperation = 'multiply'
  g.globalAlpha = opacity
  g.translate(x, y)
  g.scale(Math.sign(w), Math.sign(h))
  g.drawImage(
    artwork,
    (tile % 2) * a,
    Math.floor(tile / 2) * b,
    a,
    b,
    0,
    0,
    Math.abs(w),
    Math.abs(h),
  )
  g.restore()
}
export function vellum({ artwork }) {
  const page = document.createElement('canvas')
  page.width = 600
  page.height = 870
  const g = page.getContext('2d')
  g.fillStyle = '#fffcef'
  g.fillRect(0, 0, 600, 870)
  g.lineWidth = 1.7
  g.strokeStyle = '#c1a571'
  g.strokeRect(17, 17, 566, 836)
  imprint(g, artwork, 1, 683, -29, -382, 384)
  imprint(g, artwork, 1, 228, 898, -285, -322)
  imprint(g, artwork, 0, 108, 255, 376, 376)
  const tex = new T.CanvasTexture(page)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}
export function paint(d, { photo, artwork }) {
  const page = document.createElement('canvas')
  page.width = 1200
  page.height = 1740
  const g = page.getContext('2d')
  g.scale(1.2, 1.2)
  const rand = randomSequence(137 + d.photo)
  const gold = g.createLinearGradient(200, 260, 810, 910)
  ;['#987331', '#eac374', '#926324', '#ffdf88', '#a27024', '#d5b166', '#80521b'].forEach((c, i) =>
    gold.addColorStop(i / 6, c),
  )
  g.fillStyle = d.paper
  g.fillRect(0, 0, 1000, 1450)
  function line(path, c = gold, w = 3, fill) {
    g.strokeStyle = c
    g.lineWidth = w
    const p = new Path2D(path)
    if (fill) {
      g.fillStyle = fill
      g.fill(p)
    }
    if (w) g.stroke(p)
  }
  function oval(x, y, w, h, c, tilt = 0, stroke = false) {
    g.beginPath()
    g.ellipse(x, y, w, h, tilt, 0, Math.PI * 2)
    if (stroke) {
      g.strokeStyle = c
      g.lineWidth = stroke
      g.stroke()
    } else {
      g.fillStyle = c
      g.fill()
    }
  }
  function text(str, y, size, font = 'Display', tracking = 0, c = d.ink, x = 500, max = 808) {
    g.save()
    g.fillStyle = c
    g.textAlign = x === 500 ? 'center' : 'left'
    g.letterSpacing = tracking + 'px'
    do {
      g.font =
        (font === 'Italic' ? 'italic ' : '') + size + 'px ' + (font === 'Italic' ? 'Display' : font)
      size--
    } while (size > 18 && g.measureText(str).width > max)
    g.fillText(str, x, y)
    g.restore()
  }
  const caps = (str, y, s = 30) => text(str.toUpperCase(), y, s, 'Sans', 6)
  function relief(draw) {
    g.save()
    g.shadowOffsetY = 4
    g.shadowColor = '#53380989'
    g.shadowBlur = 5
    draw()
    g.shadowOffsetY = -3
    g.shadowColor = '#fffde4'
    g.shadowBlur = 2
    draw()
    g.restore()
  }
  function frame(k, r, c, w) {
    line(
      `M${k + r} ${k} H${1000 - k - r} q0 ${r} ${r} ${r} V${1450 - k - r} q-${r} 0 -${r} ${r} H${k + r} q0 -${r} -${r} -${r} V${k + r} q${r} 0 ${r} -${r}Z`,
      c,
      w,
    )
  }
  switch (d.id) {
    case 'dewdrop':
      relief(() => frame(45, 74, '#d8dab3', 9))
      frame(60, 70, '#827647', 2)
      relief(() =>
        line(
          'M500 214 C491 287 403 364 403 440 A97 97 0 1 0 597 440 C597 366 509 287 500 214Z',
          gold,
          12,
        ),
      )
      line('M429 427 Q414 495 487 510', gold, 5)
      caps('The baptism of', 673)
      text(d.name, 851, 166)
      text(d.family, 937, 75, 'Italic')
      line('M386 1026H614', gold, 2)
      oval(500, 1026, 8, 8, gold)
      caps(dateLabel(d), 1132, 33)
      text('Makati', 1215, 53, 'Italic')
      break
    case 'water-lily':
      imprint(g, artwork, 0, 42, -176, 916, 916)
      imprint(g, artwork, 1, -103, 1084, 417, 409, 0.91)
      imprint(g, artwork, 1, 1103, 1084, -417, 409, 0.91)
      text('Please join us for the', 568, 50, 'Italic')
      caps('Christening of', 647)
      text(d.name, 861, 165, 'Script', 0, d.ink, 500, 755)
      text(d.family, 954, 62, 'Italic')
      caps(dateLabel(d), 1100)
      text('Tagaytay', 1185, 57, 'Script')
      line('M420 1309H580', gold, 1.9)
      oval(500, 1309, 7, 7, gold)
      break
    case 'living-water':
      for (let i = -5; i < 45; i++) {
        const y = 1205 + i * 9
        line(
          `M-20 ${y} C330 ${y + 218} 583 ${y - 341 - i * 4} 1060 ${y - 65}`,
          i % 9 ? '#33807977' : gold,
          2,
        )
      }
      relief(() => line('M500 154V407 M418 235H582', gold, 13))
      text('HOLY BAPTISM', 553, 31, 'Sans', 8, d.ink, 110)
      text(d.name.split(' ')[0], 742, 179, 'Sans', -9, d.ink, 104)
      text(d.name.split(' ')[1] + ' ' + d.family, 869, 101, 'Display', 0, d.ink, 110)
      text(dateLabel(d).toUpperCase(), 1011, 34, 'Sans', 4, d.ink, 110)
      break
    case 'little-dove':
      imprint(g, artwork, 2, 41, 123, 378, 612)
      imprint(g, artwork, 2, 959, 123, -378, 612)
      oval(500, 433, 238, 265, gold, 0, 5)
      g.save()
      g.beginPath()
      g.ellipse(500, 433, 226, 253, 0, 0, PI2)
      g.clip()
      g.drawImage(
        photo,
        photo.width * 0.6 + 2,
        2,
        photo.width * 0.2 - 4,
        photo.height / 3 - 4,
        247,
        180,
        506,
        506,
      )
      g.restore()
      oval(493, 668, 99, 34, gold, -0.23, 4)
      relief(() =>
        line(
          'M370 767 Q463 760 435 742 Q376 709 372 628 Q445 649 490 728 Q518 630 613 609 Q600 697 554 725 Q611 672 653 722 L672 736 Q622 727 583 777 Q517 833 451 792 L354 849Z',
          '#dacfb2',
          2,
          '#fffefa',
        ),
      )
      text(d.name, 994, 169, 'Script')
      caps('A little christening', 1086, 27)
      text(dateLabel(d), 1192, 64, 'Italic')
      break
    default:
      frame(45, 18, gold, 4)
      frame(57, 11, gold, 1.5)
      imprint(g, artwork, 3, -19, 89, 422, 394)
      imprint(g, artwork, 3, 1019, 89, -422, 394)
      imprint(g, artwork, 3, -19, 1361, 422, -394)
      imprint(g, artwork, 3, 1019, 1361, -422, -394)
      relief(() =>
        line(
          'M480 183H520L512 296L601 287V328L512 318L522 501H478L488 318L399 328V287L488 296Z',
          gold,
          4,
          '#cfa552',
        ),
      )
      line('M500 188V496M403 307H598', '#f9e6ae', 3)
      caps('Holy Baptism', 621)
      text(d.name, 808, 161, 'Script', 0, d.ink, 500, 743)
      text(d.family, 901, 65, 'Display', 6)
      text(dateLabel(d), 1030, 58, 'Italic')
      oval(500, 1195, 85, 85, gold, 0, 3)
      text(
        d.name
          .split(' ')
          .map((word) => word[0])
          .join(''),
        1223,
        78,
        'Script',
        0,
        gold,
      )
  }
  // Generate the paper fibres once per small tile, then composite the tile
  // over the print without a synchronous readback of the entire sheet.
  const grain = document.createElement('canvas')
  grain.width = 191
  grain.height = 227
  const fibers = grain.getContext('2d')
  const data = fibers.createImageData(grain.width, grain.height)
  for (let j = 0; j < data.data.length; j += 4) {
    const noise = (rand() + rand() - 1) * (d.photo === 2 ? 6 : 22)
    for (let k = 0; k < 3; k++) data.data[j + k] = noise > 0 ? 255 : 0
    data.data[j + 3] = Math.abs(noise) * 1.45
  }
  fibers.putImageData(data, 0, 0)
  g.resetTransform()
  g.fillStyle = g.createPattern(grain, 'repeat')
  g.fillRect(0, 0, page.width, page.height)
  return page
}
const PI2 = Math.PI * 2
export function print(d, photo) {
  const map = new T.CanvasTexture(paint(d, photo))
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const fit = { value: 1 },
    light = { value: 0 },
    zoom = { value: 0 },
    ground = { value: new T.Color(d.paper) },
    acrylic = { value: d.photo === 2 ? 1 : 0 }
  const mat = new T.MeshBasicMaterial({ map, transparent: !!acrylic.value, toneMapped: false })
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { fit, light, zoom, ground, acrylic })
    s.fragmentShader =
      'uniform float fit,light,zoom,acrylic;uniform vec3 ground;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
 vec2 q=(vMapUv-.5)*fit+.5;
 vec3 c=texture2D(map,clamp(q,.001,.999)).rgb;
 float edge=max(abs(q.x-.5),abs(q.y-.5));
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
 float fade=smoothstep(.485,.5,edge);
 float gold=smoothstep(.21,.4,c.r-c.b)*smoothstep(.24,.46,c.r);
 float shine=pow(max(0.,cos((q.x-.5)*7.+(q.y-.69)*4.+light)),9.);
 c+=gold*shine*vec3(.46,.31,.08);
 float moving=sin(q.x*11.+light)*sin(q.y*14.+sin(q.x*24.)+light);
 float grainFine=(grain-.5)*.043;
 float paper=sin(q.x*18.+3.*sin(q.y*9.))*.026+grainFine;
 float fleck=pow(max(0.,sin(q.x*26.+3.*sin(q.y*9.+light)+light)*cos(q.y*18.+sin(q.x*17.)+light)),4.);
 c*=1.+(1.-zoom)*(.142*(q.y-.55)+paper+acrylic*(.042*moving+.13*fleck));
 c+=gold*grainFine*.86;
 diffuseColor.rgb=mix(c,ground*(.99+.058*(grain-.5)),fade);
 diffuseColor.a=1.-acrylic*(1.-zoom)*.125*smoothstep(.18,.54,c.g);
 `,
      )
  }
  return { mat, fit, light, zoom }
}
