// Bake the raised satin stitches once, in cloth coordinates. The script and
// caption share the weave's motion and never move independently of the silk.
function embroidery(loader: HTMLElement) {
  const patch = document.createElement('canvas')
  const scale = 3
  const w = (patch.width = 360 * scale)
  const h = (patch.height = 184 * scale)
  const ctx = patch.getContext('2d')!
  ctx.scale(scale, scale)
  ctx.textAlign = 'center'
  ctx.translate(180, 92)
  ctx.save()
  ctx.rotate(-0.074)
  ctx.font = '112px Script'
  ctx.letterSpacing = '-4px'
  ctx.lineWidth = 1.75
  ctx.lineJoin = 'round'
  const name = loader.querySelector('div')!.textContent!
  ctx.strokeText(name, -4, 21)
  ctx.fillText(name, -4, 21)
  ctx.restore()
  ctx.font = '12px Sans'
  ctx.letterSpacing = '2.5px'
  ctx.fillText(loader.querySelector('span')!.textContent!.toUpperCase(), 0, 62)

  const ink = ctx.getImageData(0, 0, w, h)
  const mask = ink.data.slice()
  const coverage = (i: number) => mask[i + 3] / 255
  for (let y = 8; y < h - 8; y++) {
    for (let x = 8; x < w - 8; x++) {
      const i = 4 * (w * y + x)
      if (!mask[i + 3]) continue
      const caption = y > 139 * scale
      // Alternating strands follow the turns of the pen. A beveled edge
      // catches light at the upper left and darkens at the needle holes.
      const edge = coverage(i + 4 * (w + 1)) - coverage(i - 4 * (w + 1))
      const relief = coverage(i + 4 * (4 * w + 2)) - coverage(i - 4 * (4 * w + 2))
      const stitch = y + x * 0.38 + 9 * Math.sin(x * 0.038 + y * 0.012)
      const thread = 0.5 + 0.5 * Math.cos(stitch * 0.94)
      const gloss = 0.5 + 0.5 * Math.sin(x * 0.032 - y * 0.046)
      const light = 49 * edge + 24 * relief + thread ** 2 * (50 + 72 * gloss) - 20
      ink.data[i] = (caption ? 119 : 116) + light
      ink.data[i + 1] = (caption ? 84 : 21) + light * 0.87
      ink.data[i + 2] = (caption ? 52 : 38) + light * 0.8
    }
  }
  ctx.putImageData(ink, 0, 0)
  ctx.resetTransform()
  ctx.shadowColor = '#47150c80'
  ctx.shadowOffsetY = 0.85 * scale
  ctx.shadowOffsetX = 0.4 * scale
  ctx.shadowBlur = 0.9 * scale
  ctx.drawImage(patch, 0, 0)
  return patch
}

// Without WebGL, paint the same thread texture on a softly curved sheet.
function flatSilk(patch: HTMLCanvasElement) {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  function draw(t: number) {
    const w = innerWidth,
      h = innerHeight
    const dpi = Math.min(devicePixelRatio, 2, 1600 / Math.max(w, h))
    if (canvas.width !== Math.round(w * dpi) || canvas.height !== Math.round(h * dpi)) {
      canvas.width = Math.round(w * dpi)
      canvas.height = Math.round(h * dpi)
    }
    const fall = 1.63 * t * t * h
    const bend = Math.sin(Math.PI * t) ** 2 * Math.min(w, h)
    ctx.setTransform(dpi, 0, 0, dpi, 0, 0)
    ctx.clearRect(0, 0, w, h)
    ctx.translate(0, fall)
    ctx.beginPath()
    ctx.moveTo(0, -0.06 * h)
    ctx.bezierCurveTo(
      0.28 * w,
      0.06 * bend - 0.06 * h,
      0.57 * w,
      0.21 * bend - 0.06 * h,
      w,
      -0.19 * bend - 0.06 * h,
    )
    ctx.lineTo(w, h)
    ctx.lineTo(0, h)
    const silk = ctx.createLinearGradient(0, 0, w, 0.44 * h)
    silk.addColorStop(0, '#e6ded3')
    silk.addColorStop(0.22, '#fffdf8')
    silk.addColorStop(0.42, '#efeae2')
    silk.addColorStop(0.7, '#fffcf6')
    silk.addColorStop(0.83, '#e8e2d8')
    silk.addColorStop(1, '#fffdf6')
    ctx.fillStyle = silk
    ctx.fill()
    const s = Math.min(1.18, w / 420, h / 350)
    ctx.translate(w / 2, h / 2 + 0.04 * bend)
    ctx.rotate((-0.08 * bend) / w)
    ctx.drawImage(patch, -180 * s, -92 * s, 360 * s, 184 * s)
  }
  draw(0)
  return { canvas, draw, dispose() {} }
}

export async function createBlanket(loader: HTMLElement, signal: AbortSignal) {
  await Promise.all([document.fonts.load('112px Script'), document.fonts.load('11px Sans')])
  if (signal.aborted) return null
  const patch = embroidery(loader)
  const silk = window.WebGL2RenderingContext ? await import('./silk') : null
  if (signal.aborted) return null
  const sheet = silk?.createSilk(patch) ?? flatSilk(patch)
  const { canvas } = sheet
  canvas.setAttribute('aria-hidden', 'true')
  loader.prepend(canvas)
  return {
    draw: sheet.draw,
    dispose() {
      sheet.dispose()
      canvas.remove()
    },
  }
}
