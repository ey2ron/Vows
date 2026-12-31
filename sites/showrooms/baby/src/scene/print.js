import * as T from 'three'
import { dateLabel } from '../invitations/designs'
import { randomSequence } from './studio'

export async function loadPrint() {
  const photo = new Image()
  photo.src = '/assets/luca.webp'
  await Promise.all([
    photo.decode(),
    ...['Display', 'italic 40px Display', 'Script', 'Sans'].map((font) =>
      document.fonts.load(font.includes('px') ? font : '40px ' + font),
    ),
  ])
  return photo
}

// All measurements are in the same 1:1.45 print coordinate system as the mount.
export function print(d, photo) {
  const page = document.createElement('canvas')
  page.width = 1000
  page.height = 1450
  const g = page.getContext('2d'),
    rand = randomSequence(62)
  const { ink, paper } = d,
    gold = g.createLinearGradient(120, 120, 830, 1200)
  for (const [j, c] of ['#98602b', '#e1b66c', '#a66926', '#f0cf85', '#996029', '#dca85d'].entries())
    gold.addColorStop(j / 5, c)
  g.fillStyle = paper
  g.fillRect(0, 0, 1000, 1450)
  const ellipse = (x, y, w, h, color) => {
    g.fillStyle = color
    g.beginPath()
    g.ellipse(x, y, w, h, 0, 0, 7)
    g.fill()
  }
  const line = (s, c = gold, w = 3) => {
    g.lineWidth = w
    g.strokeStyle = c
    g.stroke(new Path2D(s))
  }
  function text(str, y, size, font = 'Display', color = ink, space = 0) {
    g.fillStyle = color
    g.textAlign = 'center'
    g.letterSpacing = space + 'px'
    do {
      g.font =
        font.replace('~', size + 'px') === font
          ? size + 'px ' + font
          : font.replace('~', size + 'px')
      size--
    } while (g.measureText(str).width > 808)
    g.fillText(str, 500, y)
  }
  const small = (s, y) => text(s.toUpperCase(), y, 32, 'Sans', ink, 6)
  const star = (x, y, r, c = gold) => {
    g.save()
    g.translate(x, y)
    g.scale(r, r)
    g.fillStyle = c
    g.fill(new Path2D('M0 -1Q.08 -.08 .75 0Q.08 .08 0 1Q-.08 .08 -.75 0Q-.08 -.08 0 -1'))
    g.restore()
  }
  const frame = (inset, r = 24) => {
    g.beginPath()
    g.roundRect(inset, inset, 1000 - inset * 2, 1450 - inset * 2, r)
    g.lineWidth = 3
    g.strokeStyle = gold
    g.stroke()
  }
  const stitched = () => {
    g.setLineDash([12, 10])
    frame(52)
    g.setLineDash([])
  }
  const dust = (y, h, n) => {
    for (let j = 0; j < n; j++) star(105 + rand() * 790, y + rand() * h, 4 + rand() ** 3 * 22)
  }
  switch (d.id) {
    case 'moon-shower':
      frame(34)
      stitched()
      small(d.intro, 215)
      g.save()
      g.fillStyle = gold
      g.shadowOffsetY = 7
      g.shadowBlur = 4
      g.shadowColor = '#73411599'
      g.fill(new Path2D('M544 317 A166 166 0 1 0 660 558 A151 151 0 0 1 544 317'))
      g.restore()
      star(555, 444, 58)
      star(615, 384, 27)
      star(619, 485, 16)
      for (let i = 0; i < 32; i++) {
        const a = i * 0.63
        ellipse(500 + 226 * Math.cos(a), 475 + 206 * Math.sin(a), 3, 3, gold)
      }
      text(d.name, 887, 211, 'Script')
      text(d.sub, 982, 60, 'italic ~ Display')
      line('M360 1060H640')
      text(dateLabel(d), 1170, 65)
      small(d.city, 1270)
      break
    case 'little-star':
      frame(30, 0)
      frame(56, 0)
      for (let i = 0; i < 9; i++) {
        const x = 125 + i * 94,
          y = [384, 268, 445, 326, 495, 207, 396, 310, 425][i]
        line('M' + x + ' 56V' + y)
        star(x, y, i === 4 ? 126 : 34 + rand() * 30, ink)
      }
      dust(138, 460, 57)
      text(d.intro, 720, 68, 'Script')
      text(d.name.toUpperCase(), 860, 120, 'Display', ink, 6)
      small(d.sub, 978)
      star(500, 1080, 34, ink)
      text(dateLabel(d), 1210, 61)
      small(d.city, 1300)
      break
    case 'cloud-nine':
      g.fillStyle = '#b9cfca'
      g.fillRect(0, 0, 1000, 1450)
      g.beginPath()
      g.roundRect(34, 37, 932, 1376, [466, 466, 20, 20])
      g.fillStyle = paper
      g.fill()
      g.save()
      g.beginPath()
      g.arc(500, 431, 311, 0, 7)
      g.clip()
      g.drawImage(photo, 188, 119, 624, 624)
      g.restore()
      g.beginPath()
      g.arc(500, 431, 325, 0, 7)
      g.strokeStyle = gold
      g.lineWidth = 4
      g.stroke()
      small(d.intro, 861)
      text(d.name, 1000, 129)
      text(dateLabel(d), 1110, 58, 'italic ~ Display')
      small(d.weight + '    ✦    ' + d.height, 1210)
      text(d.sub, 1325, 46)
      break
    case 'beary-loved':
      for (let i = 0; i < 1450; i += 58) {
        g.fillStyle = '#a6502833'
        g.fillRect(0, i, 1000, 29)
        g.fillRect(i, 0, 29, 1450)
      }
      g.beginPath()
      g.roundRect(69, 69, 862, 1312, 160)
      g.fillStyle = paper
      g.fill()
      g.setLineDash([14, 9])
      g.strokeStyle = ink
      g.stroke()
      g.setLineDash([])
      text(d.intro, 234, 81, 'italic ~ Display')
      for (let j = 0; j < 24; j++) {
        g.save()
        g.translate(500 + rand() * 6, 493 + rand() * 5)
        g.globalAlpha = 0.16
        for (let x of [-1, 1]) {
          ellipse(x * 133, -116, 67, 67, '#ae6c3f')
          ellipse(x * 133, -116, 38, 38, '#e9b894')
        }
        ellipse(0, 0, 180, 164, '#bc8151')
        for (let x of [-1, 1]) {
          ellipse(x * 67, -5, 12, 15, '#492911')
          ellipse(x * 104, 36, 29, 16, '#ca7665')
        }
        ellipse(0, 47, 72, 56, '#fff0cf')
        ellipse(0, 28, 25, 17, '#442612')
        line('M0 35V65Q-20 84 -38 56M0 65Q20 84 38 56', ink, 6)
        line('M0 170Q-140 90 -91 212L0 170Q143 90 91 212Z', '#597059', 17)
        g.restore()
      }
      text(d.name, 908, 170, 'bold ~ Georgia')
      text(d.sub, 1002, 63, 'italic ~ Display')
      star(500, 1087, 29)
      small(dateLabel(d), 1202)
      text(d.city, 1291, 51)
      break
    default:
      for (const base of [0, 1450]) {
        for (let i = 0; i < 11; i++) {
          const x = rand() * 1050,
            y = base + (base ? -1 : 1) * rand() * 220,
            c = ['#c08f83', '#d2b6a6', '#879d9f', '#e9bb87'][i % 4]
          g.globalAlpha = 0.027
          for (let j = 0; j < 21; j++)
            ellipse(x + rand() * 80, y + rand() * 70, 65 + rand() * 146, 45 + rand() * 94, c)
        }
        g.globalAlpha = 1
      }
      frame(40, 190)
      dust(170, 190, 43)
      small(d.intro, 440)
      line('M267 606L418 542L532 633L731 539')
      for (const [x, y] of [
        [267, 606],
        [418, 542],
        [532, 633],
        [731, 539],
      ])
        star(x, y, 40)
      text(d.name, 844, 158, 'Script')
      text(d.sub, 968, 59, 'italic ~ Display')
      small(dateLabel(d), 1115)
      text(d.city, 1205, 54)
      dust(1260, 134, 41)
  }
  const pixels = g.getImageData(0, 0, 1000, 1450)
  for (let j = 0; j < pixels.data.length; j += 4) {
    const noise = (rand() - 0.5) * 15
    for (let k = 0; k < 3; k++) pixels.data[j + k] += noise
  }
  g.putImageData(pixels, 0, 0)
  const map = new T.CanvasTexture(page)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const fit = { value: 1 },
    light = { value: 0 },
    ground = { value: new T.Color(paper) },
    printKind = {
      value: d.weight ? 1 : d.id === 'beary-loved' ? 2 : d.id === 'a-little-wish' ? 3 : 0,
    }
  const mat = new T.MeshBasicMaterial({ map, toneMapped: false })
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { fit, light, ground, printKind })
    s.fragmentShader =
      'uniform float fit,light,printKind;uniform vec3 ground;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
    vec2 q=(vMapUv-.5)*fit+.5;
    vec3 c=texture2D(map,clamp(q,.002,.998)).rgb;
    float edge=max(abs(q.x-.5),abs(q.y-.5));
    float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
    vec3 stock=ground*(.99+.035*(grain-.5));
    float expand=smoothstep(1.,1.55,fit);
    float border=smoothstep(.404,.441,edge);
    if(printKind==1. && q.y>.47){
      // Keep the portrait and its foil rim. Let the arched surround dissolve.
      border=max(border,smoothstep(.33,.339,length((q-vec2(.5,.70276))*vec2(1.,1.45))));
    }else if(printKind==2.){
      vec2 a=abs(q-.5);
      border=max(border,smoothstep(.407,.426,a.x));
      if(a.y>.35)border=max(border,smoothstep(.32,.35,a.x+1.7*(a.y-.35)));
    }else if(printKind==3. && abs(q.y-.5)>.26){
      border=max(border,smoothstep(.25,.442,abs(q.x-.5)));
    }
    c=mix(c,stock,mix(smoothstep(.492,.5,edge),border,expand));
    float gold=smoothstep(.19,.32,c.r-c.b)*smoothstep(.16,.4,c.r)*(1.-smoothstep(.5,.76,c.b));
    // The raised ink catches first on its light-facing edges.
    vec3 slope=texture2D(map,q+vec2(.001,.001)).rgb-texture2D(map,q-vec2(.001,.001)).rgb;
    c+=gold*.29*slope*(1.-smoothstep(.42,.49,edge));
    float shine=pow(max(0.,cos(q.x*7.+q.y*4.+light)),10.);
    diffuseColor.rgb=c*(.98+.04*vMapUv.y)+gold*shine*vec3(.23,.13,.05)*(1.-smoothstep(.42,.49,edge));
  `,
      )
  }
  return { mat, fit, light }
}
