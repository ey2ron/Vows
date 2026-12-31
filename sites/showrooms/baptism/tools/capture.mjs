// Run from the repository root with the baptism dev server on port 5177.
import { chromium } from 'playwright'
import { writeFile } from 'node:fs/promises'

const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || (process.platform === 'win32' ? 'msedge' : undefined),
  args: ['--enable-unsafe-swiftshader'],
})
const assets = new URL('../public/assets/', import.meta.url)
const save = (name, url) =>
  writeFile(new URL(name, assets), Buffer.from(url.split(',')[1], 'base64'))
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  // Load the real fonts and shader modules, without React's live tour loop.
  await page.route('**/src/main.tsx*', (route) =>
    route.fulfill({ contentType: 'text/javascript', body: "import '/src/styles/style.css'" }),
  )
  await page.goto('http://localhost:5177/')
  const prints = await page.evaluate(async () => {
    const { setup } = await import('/src/scene/world.js')
    const { designs } = await import('/src/invitations/designs.ts')
    const { frame } = await import('/src/scene/path.js')
    const { V } = await import('/src/scene/forms.js')
    const { waveOrigin } = await import('/src/scene/pond.js')
    // Regressions at the handoff from the falling drop to the garden can
    // hide between stills. Check the framing continuously in both orientations.
    for (const aspect of [390 / 844, 1.5, 1920 / 856]) {
      const camera = { aspect, position: new V(), lookAt() {}, rotateZ() {} }
      const drop = new V(waveOrigin.x, 0.044, waveOrigin.y)
      let lastWidth = 0,
        lastFov
      for (let i = 495; i <= 1000 * (designs.length + 2); i++) {
        const { d } = frame(camera, i / 1000, drop, 0, 0)
        const width = 2 * d * Math.tan((camera.fov * Math.PI) / 360) * aspect
        if (
          !Number.isFinite(width) ||
          width <= 0 ||
          (i <= 710 && width < lastWidth - 0.00001) ||
          (lastFov != null && Math.abs(camera.fov - lastFov) > 0.39)
        ) {
          throw new Error('Discontinuous camera at progress ' + i / 1000 + ' with aspect ' + aspect)
        }
        lastWidth = width
        lastFov = camera.fov
      }
    }
    const { loadPrint, paint } = await import('/src/scene/print.js')
    document.body.innerHTML = '<canvas style="display:block;width:100vw;height:100vh"></canvas>'
    const canvas = document.querySelector('canvas')
    const engine = await setup(canvas, true, new AbortController().signal)
    window.drawStill = (position) => {
      engine.size()
      engine.draw(position, 0, 0, 0, -1, null)
      return canvas.toDataURL('image/jpeg', 0.93)
    }
    const photo = await loadPrint()
    return designs.map((d) => [d.id, paint(d, photo).toDataURL('image/webp', 0.896)])
  })
  for (const [id, url] of prints) await save(id + '-print.webp', url)
  const stops = ['pearl', 'garden', ...prints.map(([id]) => id), 'clearing']
  for (const [width, height, suffix] of [
    [1440, 960, ''],
    [780, 1688, '-phone'],
    [1920, 856, '-wide'],
  ]) {
    await page.setViewportSize({ width, height })
    for (const [index, name] of stops.entries()) {
      const data = await page.evaluate((i) => window.drawStill(i), index)
      if (errors.length) throw new Error(errors.join('\n'))
      await save(name + suffix + '.jpg', data)
    }
  }
} finally {
  await browser.close()
}
