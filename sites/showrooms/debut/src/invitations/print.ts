import { dateLabel, type Design } from './designs'

// Transparent ink separated from the stock. The same plate is used on
// the mesh, the responsive cover and the still-mode guest preview.
export function engrave(d: Design, portrait?: HTMLImageElement) {
  const plate = document.createElement('canvas')
  plate.width = 1024
  plate.height = 1536
  const c = plate.getContext('2d')!
  const { foil, ink } = d
  const gold = c.createLinearGradient(182, 200, 820, 1280)
  ;[foil, '#ffebad', foil, '#78461e', '#f4ce88', foil, '#ffe7a1'].forEach((v, i) =>
    gold.addColorStop(
      i / 6,
      d.id === 'moonlit-bloom' ? ['#d1afca', '#e9eafa', '#ae9ec5'][i % 3] : v,
    ),
  )
  function script(
    text: string,
    font: string,
    y: number,
    color: string | CanvasGradient = ink,
    spacing = 0,
    w = 820,
    x = 512,
  ) {
    c.save()
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = color
    c.font = font
    c.letterSpacing = spacing + 'px'
    const box = c.measureText(text)
    const width = box.actualBoundingBoxLeft + box.actualBoundingBoxRight
    c.translate(x, y)
    c.scale(Math.min(1, w / width), 1)
    c.fillText(
      text,
      (box.actualBoundingBoxLeft - box.actualBoundingBoxRight) / 2,
      (box.actualBoundingBoxAscent - box.actualBoundingBoxDescent) / 2,
    )
    c.restore()
  }
  function emboss(text: string, font: string, y: number, width = 720) {
    c.save()
    c.shadowColor = '#350914a8'
    c.shadowOffsetY = 6
    c.shadowBlur = 7
    script(text, font, y + 4, '#734222', 0, width)
    c.shadowBlur = 0
    c.shadowOffsetY = -3
    c.shadowColor = '#fff4d1'
    script(text, font, y, gold, 0, width)
    c.restore()
  }
  function stroke(path: string, weight = 3, paint: string | CanvasGradient = gold) {
    c.strokeStyle = paint
    c.lineWidth = weight
    c.stroke(new Path2D(path))
  }
  function circle(x: number, y: number, r: number, paint: string | CanvasGradient = gold, w = 3) {
    c.strokeStyle = paint
    c.lineWidth = w
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.stroke()
  }
  function rosette(x: number, y: number, s: number) {
    c.save()
    c.translate(x, y)
    c.scale(s, s)
    for (let i = 0; i < 14; i++) {
      c.rotate(2.394)
      c.scale(0.91, 0.91)
      stroke('M-33 7 Q-57 -45 -24 -47 C6 -48 25 -72 42 -27 Q46 -11 27 15 Q6 -41 -33 7Z', 3.5)
    }
    c.restore()
  }
  function branches(x: number, y: number, scale: number) {
    for (const h of [-1, 1]) {
      c.save()
      c.translate(x, y)
      c.scale(h * scale, scale)
      stroke('M-12 87 Q19 52 99 34 T188 -36 M97 35 Q145 15 167 25', 4)
      for (let i = 0; i < 6; i++) {
        c.save()
        c.translate(54 + i * 23, 49 - 6 * i - i * i * 1.7)
        c.rotate(i % 2 ? -0.38 : 1.28)
        stroke('M0 0 Q-24 -42 4 -65 Q21 -30 0 0 M0 0 L3 -49', 2.5)
        c.restore()
      }
      c.restore()
    }
    rosette(x, y, 0.93 * scale)
  }
  function rule(n: number, r: number, w: number) {
    const right = 1024 - n,
      b = 1536 - n
    stroke(
      'M' +
        (n + r) +
        ' ' +
        n +
        'H' +
        (right - r) +
        'q0 ' +
        r +
        ' ' +
        r +
        ' ' +
        r +
        ' V' +
        (b - r) +
        ' q-' +
        r +
        ' 0 -' +
        r +
        ' ' +
        r +
        ' H' +
        (n + r) +
        'q0 -' +
        r +
        ' -' +
        r +
        ' -' +
        r +
        ' V' +
        (n + r) +
        'q' +
        r +
        ' 0 ' +
        r +
        ' -' +
        r +
        'Z',
      w,
    )
  }
  function small(text: string, y: number, size = 28) {
    script(text.toUpperCase(), size + 'px Sans', y, ink, 7)
  }
  switch (d.id) {
    case 'blush':
      rule(38, 58, 6)
      rule(53, 56, 2)
      for (const h of [-1, 1])
        for (const v of [-1, 1]) {
          c.save()
          c.translate(512 + 421 * h, 768 + 679 * v)
          c.scale(-h, -v)
          stroke('M-18 167 Q-19 37 33 33 Q37 -19 167 -18 M7 108 Q40 12 106 8', 2)
          rosette(43, 42, 0.56)
          c.restore()
        }
      small('You are invited', 263)
      emboss('18', 'italic 595px Display', 622)
      branches(512, 895, 0.86)
      script(d.short, '195px Script', 1112, ink)
      small(dateLabel(d), 1328)
      break
    case 'petal-pearl':
      c.strokeStyle = foil
      c.lineWidth = 2
      c.strokeRect(54, 55, 916, 1426)
      small('Portrait no. 18', 160, 25)
      if (portrait) {
        c.save()
        c.beginPath()
        c.roundRect(224, 246, 576, 813, [288, 288, 4, 4])
        c.clip()
        c.drawImage(portrait, 3, 0, portrait.width / 3 - 7, portrait.height, 224, 246, 576, 865)
        c.restore()
      }
      branches(795, 956, 0.7)
      script('M I A', '135px Display', 1173, ink)
      small('Villanueva  /  Eighteen', 1317, 25)
      break
    case 'scarlet':
      rule(38, 18, 5)
      rule(62, 66, 3)
      rule(78, 66, 2)
      for (const x of [44, 980]) for (let y = 108; y < 1450; y += 36) circle(x, y, 7, foil, 2)
      for (const y of [135, 1401]) {
        c.save()
        c.translate(512, y)
        c.scale(1, y > 500 ? -1 : 1)
        for (const h of [-1, 1]) {
          c.scale(h, 1)
          stroke(
            'M0 51 C-88 -40 -197 101 -300 0 Q-350 -36 -374 7 Q-393 39 -357 46 C-310 52 -385 -20 -390 77 Q-397 172 -323 150 Q-288 127 -307 84 Q-324 52 -344 84 Q-362 115 -327 110',
            5,
          )
          for (let i = 0; i < 6; i++) rosette(64 + i * 43, 18 + 16 * Math.cos(i), 0.29)
        }
        c.restore()
      }
      stroke(
        'M512 352 C566 414 664 373 718 443 Q671 676 512 764 Q353 676 306 443 C360 373 458 414 512 352Z',
        7,
      )
      stroke('M433 347 L406 275 L476 308 L512 246 L548 308 L618 275 L591 347Z', 5)
      emboss('S', '310px Script', 535)
      branches(512, 755, 1.23)
      script('SOFIA', '171px Display', 1016, gold, 8)
      small('de Leon', 1140, 41)
      small('The eighteenth ball', 1283)
      break
    case 'moonlit-bloom':
      rule(45, 112, 3)
      c.save()
      c.translate(512, 614)
      c.rotate(-0.41)
      stroke('M0 -280A280 280 0 1 0 240 146A258 258 0 0 1 0 -280', 8)
      for (let j = 0; j < 47; j++) {
        const x = 343 * Math.sin(53 * j),
          y = 380 * Math.sin(j * 14.3)
        script('✦', (j % 5 ? 18 : 48) + 'px Georgia', y, gold, 0, 70, x)
      }
      stroke('M-49 -174 L67 -118 L153 -178 L242 19 L120 73 L-23 4', 1.8)
      c.restore()
      branches(475, 839, 1.44)
      script('Tala', '221px Script', 1064, ink)
      small('Under eighteen stars', 1242, 29)
      small(dateLabel(d), 1364, 23)
      break
    case 'midnight-rose':
      rule(28, 0, 9)
      rule(48, 0, 2)
      small('A black-tie evening', 240, 23)
      rosette(512, 421, 1.46)
      emboss('18', '615px Display', 763)
      script('AMARA', '113px Display', 1129, gold, 12)
      small('Santos', 1234, 25)
      small(dateLabel(d), 1381, 21)
  }
  return plate
}
