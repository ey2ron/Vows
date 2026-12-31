/** With npm run dev -- showroom baby running, rebuild the stills from the live scene. */
import { chromium } from '@playwright/test'
import { fileURLToPath } from 'node:url'
import { writeFile } from 'node:fs/promises'

const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || (process.platform === 'win32' ? 'msedge' : undefined),
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  await page.goto('http://localhost:5178/')
  await page.waitForFunction(() => !document.querySelector('#root').inert)
  if ((await page.locator('body').getAttribute('data-renderer')) !== 'three')
    throw Error('WebGL is required to render the set.')
  const ids = await page.evaluate(async () =>
    (await import('/src/invitations/designs.ts')).designs.map((d) => d.id),
  )
  const names = ['key', 'mobile', ...ids, 'lantern']
  await page.addStyleTag({
    content: '#shade,#controls,#route,#head,#inquiry{display:none!important}',
  })
  const output = new Map()
  for (const [width, height, suffix] of [
    [1440, 960, ''],
    [750, 1500, '-phone'],
    [1950, 810, '-wide'],
  ]) {
    await page.setViewportSize({ width, height })
    for (const [i, name] of names.entries()) {
      await page.keyboard.press(i ? 'ArrowDown' : 'Home')
      await page.waitForFunction((stop) => +document.body.dataset.position === stop, i)
      await page.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      )
      const bytes = await page.screenshot({ type: 'jpeg', quality: 92 })
      output.set(
        fileURLToPath(new URL('../public/assets/' + name + suffix + '.jpg', import.meta.url)),
        bytes,
      )
    }
  }
  if (errors.length) throw Error(errors.join('\n'))
  await page.close()
  for (const [path, data] of output) await writeFile(path, data)
  console.log('Captured', output.size, 'nursery views.')
} finally {
  await browser.close()
}
