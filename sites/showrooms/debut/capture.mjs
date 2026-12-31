// Regenerate the 24 local fallback views from the same scene, with no tour UI.
// Run from the repository root with the Debut dev server running.
import { chromium } from '@playwright/test'
import { writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || (process.platform === 'win32' ? 'msedge' : undefined),
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage()
  const output = []
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  await page.route('**/src/main.tsx*', (route) =>
    route.fulfill({ contentType: 'text/javascript', body: "import '/src/styles/style.css'" }),
  )
  await page.goto('http://localhost:5176/')
  const stops = await page.evaluate(async () => {
    document.body.innerHTML = '<canvas id="room"></canvas>'
    const [{ setup }, { designs }] = await Promise.all([
      import('/src/scene/world.js'),
      import('/src/invitations/designs.ts'),
    ])
    const canvas = document.getElementById('room')
    window.engine = await setup(canvas, true, new AbortController().signal)
    return ['rose', 'garden', ...designs.map((d) => d.id), 'inquiry']
  })
  for (const [width, height, suffix] of [
    [1440, 900, ''],
    [780, 1688, '-phone'],
    [1920, 820, '-wide'],
  ]) {
    await page.setViewportSize({ width, height })
    await page.evaluate(() => window.engine.size())
    for (const [i, id] of stops.entries()) {
      // Include the side gardens for tablets. A centered portrait crop keeps
      // every light at the same height below the inquiry, even on short phones.
      if (id === 'inquiry' && suffix === '-phone') {
        await page.setViewportSize({ width: height - 1, height })
        await page.evaluate(() => window.engine.size())
      }
      await page.evaluate((p) => window.engine.draw(p, 0, 0, 0, -1, null), i)
      if (errors.length) throw Error(errors.join('\n'))
      const path = fileURLToPath(
        new URL('./public/assets/' + id + suffix + '.jpg', import.meta.url),
      )
      output.push([path, await page.screenshot({ type: 'jpeg', quality: 92 })])
      console.log(path)
    }
  }
  for (const [path, bytes] of output) await writeFile(path, bytes)
} finally {
  await browser.close()
}
