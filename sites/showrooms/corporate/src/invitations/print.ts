import { dateLabel, type Design, guest } from './designs'

export async function artwork(d: Design, photo?: HTMLImageElement, reverse = false) {
  await Promise.all(['500 50px Cormorant', '600 50px Manrope'].map((f) => document.fonts.load(f)))
  if (!photo && d.id === 'keynote') {
    photo = new Image()
    photo.src = '/assets/faculty.png'
    await photo.decode()
  }
  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = 1680
  const g = canvas.getContext('2d')!
  const { ink, accent } = d
  function text(
    str: string,
    x: number,
    y: number,
    size: number,
    face = 'Manrope',
    color = ink,
    align: CanvasTextAlign = 'center',
    max = 1040,
  ) {
    g.font = size + 'px ' + face
    g.fillStyle = color
    g.textAlign = align
    g.fillText(str, x, y, max)
  }
  function line(x: number, y: number, x2: number, y2: number, color = accent, w = 2) {
    g.strokeStyle = color
    g.lineWidth = w
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(x2, y2)
    g.stroke()
  }
  function frame(pad: number) {
    g.lineWidth = 3
    g.strokeStyle = accent
    g.strokeRect(pad, pad, 1200 - 2 * pad, 1680 - 2 * pad)
  }
  const brand = d.brand.toUpperCase().split('').join(' ')
  const date = dateLabel(d).toUpperCase()
  const loc = d.city.toUpperCase() + '    /    PH'
  switch (d.id) {
    case 'breakfast':
      frame(64)
      frame(77)
      for (let i = 0; i < 5; i++) {
        g.strokeStyle = '#ad792e'
        g.lineWidth = 10
        g.beginPath()
        g.arc(705, 559, 95 + i * 32, Math.PI, 1.5 * Math.PI)
        g.stroke()
      }
      text(brand, 600, 217, 34)
      text('First Light', 600, 834, 204, 'Cormorant')
      text('E X E C U T I V E    B R E A K F A S T', 600, 971, 34)
      line(515, 1070, 685, 1070)
      text(reverse ? 'A R R I V A L   /   0 7 : 3 0' : date, 600, 1190, 38, 'Manrope', accent)
      text(reverse ? 'Lobby desk · Table 04' : d.place, 600, 1305, 69, 'Cormorant')
      text(reverse ? guest.toUpperCase() : loc, 600, 1492, 33)
      break
    case 'keynote':
      text('↗', 95, 209, 143, 'Arial', accent, 'left')
      text(brand, 1105, 175, 33, 'Manrope', ink, 'right')
      line(95, 264, 1105, 264)
      g.save()
      g.beginPath()
      g.arc(846, 1010, 277, 0, Math.PI * 2)
      g.clip()
      if (photo) g.drawImage(photo, 0, 0, photo.width / 2, photo.height / 2, 569, 733, 554, 554)
      g.restore()
      for (let i = 0; i < 35; i++) {
        g.beginPath()
        g.strokeStyle = accent
        g.lineWidth = 2.5
        g.moveTo(-5, 935 + i * 13)
        g.bezierCurveTo(600, 727 + i * 11, 297, 1694 - i * 10, 1205, 1240 + i * 3)
        g.stroke()
      }
      text('NEXT', 78, 490, 240, 'Arial', ink, 'left')
      text('CURRENT', 78, 698, 213, 'Arial', ink, 'left')
      text('LEADERSHIP   /   SUMMIT', 95, 815, 35, 'Manrope', accent, 'left')
      text(date, 95, 1510, 44, 'Manrope', ink, 'left')
      text(loc, 1105, 1510, 33, 'Manrope', ink, 'right')
      break
    case 'workshop':
      text('BUKAS  ✳  STUDIO', 78, 148, 45, 'Manrope', ink, 'left')
      text('LAB   /   03', 1125, 148, 39, 'monospace', ink, 'right')
      line(78, 211, 1122, 211, ink, 4)
      text('Field', 63, 511, 319, 'Arial', ink, 'left')
      text('Notes', 63, 770, 319, 'Arial', ink, 'left')
      text('SERVICE DESIGN WORKSHOP', 84, 897, 42, 'monospace', ink, 'left')
      ;['#ee8c50', '#82c0ec', '#5b9c76'].forEach((c, i) => {
        const x = 78 + 351 * i
        g.fillStyle = c
        g.fillRect(x, 1000, 342, 314)
        for (let j = 1; j < 7; j++) {
          g.beginPath()
          g.lineWidth = 5
          g.strokeStyle = ink
          if (i === 0) g.arc(x + 171, 1155, 19 * j, 0, 2 * Math.PI)
          if (i === 1) g.rect(x + 54 + 16 * j, 1037 + 16 * j, 239 - 32 * j, 239 - 32 * j)
          if (i === 2) {
            g.moveTo(x + 32 * j, 1253)
            g.lineTo(x + 130 + 32 * j, 1051)
          }
          g.stroke()
        }
      })
      line(78, 1430, 1122, 1430, ink, 3)
      text(date, 78, 1546, 44, 'monospace', ink, 'left')
      text(loc, 1122, 1546, 40, 'monospace', ink, 'right')
      break
    case 'unveil':
      text(brand, 600, 172, 37, 'Manrope')
      for (let i = 0; i < 70; i++) {
        g.lineWidth = 3
        g.strokeStyle = 'rgba(203,226,252,' + (0.14 + 0.83 * Math.pow(Math.cos(i * 0.053), 4)) + ')'
        g.beginPath()
        g.ellipse(600 + i * 0.52, 698, 276 - i * 1.34, 374 - i * 1.7, 0.57, 0, Math.PI * 2)
        g.stroke()
      }
      for (const x of [85, 1115])
        for (const y of [298, 1127]) {
          line(x - 17, y, x + 17, y)
          line(x, y - 17, x, y + 17)
        }
      text('O R B I T   /   0 1', 600, 1265, 98, 'Arial')
      text('P R I V A T E    L I S T E N I N G', 600, 1382, 31, 'Manrope', accent)
      text(date + '    —    ' + loc, 600, 1550, 36, 'monospace')
      break
    case 'legacy':
      frame(64)
      frame(86)
      for (let i = 0; i < 32; i++) {
        for (const s of [1, -1])
          for (const y of [0, 1680]) {
            const x = s === 1 ? 86 : 1114
            line(
              x + s * i * 10,
              y ? 1594 : 86,
              x,
              y ? 1594 - 310 + i * 10 : 86 + 310 - i * 10,
              accent,
              1.6,
            )
          }
      }
      text('H  /  H', 600, 249, 60, 'Cormorant', accent)
      text(brand, 600, 392, 35, 'Manrope', ink)
      text('25', 600, 793, 550, 'Cormorant', accent)
      text('Y E A R S', 600, 1004, 42, 'Manrope', accent)
      text('Silver Jubilee', 600, 1200, 139, 'Cormorant', ink)
      text(date, 600, 1356, 36, 'Manrope', accent)
      text(loc, 600, 1470, 27)
  }
  return canvas
}
