import { expect, test, type Page } from '@playwright/test'
import { createServer, preview, type PreviewServer, type ViteDevServer } from 'vite'

import { siteConfig } from '../vite.config.mjs'
import { resolveSite } from '../scripts/sites.mjs'

let server: PreviewServer | ViteDevServer
test.beforeAll(async () => {
  const config = siteConfig(resolveSite(['showroom', 'corporate']))
  const local = { host: '127.0.0.1', port: 0 }
  server =
    process.env.TEST_DEV === '1'
      ? await (
          await createServer({
            ...config,
            configFile: false,
            server: { ...config.server, ...local },
          })
        ).listen()
      : await preview({ ...config, configFile: false, preview: local })
})
test.afterAll(async () => {
  await server?.close()
})

const errors = new WeakMap<Page, string[]>()

test.beforeEach(async ({ page }) => {
  const problems: string[] = []
  errors.set(page, problems)
  page.on('pageerror', (error) => problems.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text())
  })
  page.on('response', (response) => {
    if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`)
  })
  page.on('request', (request) => {
    if (request.method() !== 'GET') problems.push(`Unexpected ${request.method()} request`)
  })
})

test.afterEach(async ({ page }) => {
  expect(errors.get(page)).toEqual([])
})

async function open(page: Page, renderer: 'three' | 'still', hash = '') {
  if (renderer === 'still') {
    await page.addInitScript(() => {
      Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined })
    })
  }
  await page.goto(server.resolvedUrls!.local[0] + hash)
  await expect(page.locator('body')).toHaveAttribute('data-renderer', renderer)
  await expect(page.locator('#loader')).toBeHidden()
  await expect(page.locator('#room')).toHaveCount(1)
  const loadedModel = await page.evaluate(() =>
    performance
      .getEntriesByType('resource')
      .some((entry) => entry.name.endsWith('/assets/salon.glb')),
  )
  expect(loadedModel).toBe(renderer === 'three')
  await page.evaluate(() => document.fonts.ready)
}

const ids = ['breakfast', 'keynote', 'workshop', 'unveil', 'legacy']
const at = (page: Page, n: number) =>
  expect(page.locator('body')).toHaveAttribute('data-position', n.toFixed(5))
const visit = (page: Page, stage = 'open') =>
  expect(page.locator('body')).toHaveAttribute('data-visit', stage)
async function noData(page: Page) {
  expect(
    await page.evaluate(() => [localStorage.length, sessionStorage.length, document.cookie]),
  ).toEqual([0, 0, ''])
}

for (const renderer of ['three', 'still'] as const) {
  test(
    renderer + ' menu, physical passes, calendar and editable sample registrations',
    async ({ page }) => {
      await open(page, renderer)
      await page.locator('#break').click()
      await at(page, 1)
      await expect(page.locator('#route button')).toHaveCount(7)
      await expect(page.locator('#list button')).toHaveCount(5)
      for (const [i, id] of ids.entries()) {
        await page.locator('#jump').click()
        await page.locator('#list button').nth(i).click()
        await at(page, i + 2)
        await page.mouse.click(480, 320)
        await visit(page)
        await expect(page.locator('#demo')).toHaveClass(new RegExp(id))
        await expect(page.locator('#demo [download]')).toHaveAttribute(
          'href',
          /^data:text\/calendar/,
        )
        await expect(
          page.locator('#demo .cover ' + (renderer === 'still' ? '.ink' : '#room')),
        ).toBeVisible()
        await page.locator('.more').click()
        if (i === 1 || i === 2) {
          await page.locator('.faculty button').last().click()
          await page.locator('#program details').first().locator('summary').click()
          await page.getByRole('button', { name: 'Save session' }).click()
          await page.getByRole('button', { name: 'Saved', exact: true }).click()
          await expect(page.locator('#program details')).toHaveCount(1)
        } else if (i === 3) {
          await page.getByRole('button', { name: 'Unveil Orbit / 01' }).click()
          await page.getByRole('button', { name: 'Driver' }).click()
          await expect(page.locator('.speaker img')).toHaveAttribute('src', '/assets/orbit-1.jpg')
        }
        await page.locator('.guest-nav button').last().click()
        const input = page.getByLabel('Guest name')
        await expect(input).toHaveValue('')
        await input.fill('Taylor Reyes')
        await page.locator('.selection').last().click()
        await page.locator('#reply .action').click()
        await expect(page.locator('.ticket')).toContainText('Taylor Reyes')
        await expect(page.locator('.ticket img')).toHaveAttribute(
          'src',
          '/assets/' + id + '-qr.svg',
        )
        await page.locator('.edit').click()
        await expect(input).toHaveValue('Taylor Reyes')
        await page.locator('#back').click()
        await visit(page, 'venue')
        await at(page, i + 2)
        await expect(page.locator('#venue canvas')).toHaveCount(1)
      }
      await noData(page)
      await page.mouse.wheel(0, 41)
      await at(page, 7)
      await page.locator('#inquiry .action').click()
      await page.getByLabel('Company name').fill('Aster')
      await page.getByLabel('Preferred event date').fill('2028-01-02')
      await page.getByLabel('Estimated number of attendees').fill('140')
      await page.locator('#quote .action').click()
      await expect(page.getByLabel('Quotation request')).toHaveValue(/Aster/)
      await page.keyboard.press('Escape')
      await page.locator('#revisit').click()
      await at(page, 2)
    },
  )

  test(
    renderer + ' supports every hash, keyboard navigation and a fresh response',
    async ({ page }) => {
      await open(page, renderer, '#breakfast')
      for (const [i, id] of ids.entries()) {
        if (i > 0) await page.goto(server.resolvedUrls!.local[0] + '#' + id)
        await at(page, i + 2)
        await page.locator('#preview').press('Enter')
        await visit(page)
        await expect(page.locator('#demo')).toHaveClass(new RegExp(id))
        await expect(page.locator('#back')).toBeFocused()
        await page.keyboard.press('Escape')
        await visit(page, 'venue')
        await expect(page.locator('#preview')).toBeFocused()
      }
      await page.keyboard.press('Home')
      await at(page, 0)
      await page.keyboard.press('End')
      await at(page, 7)
    },
  )
}

test('still mode without reduced motion survives rotation during a visit', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 320, height: 600 })
  await open(page, 'still', '#unveil')
  await expect(page.locator('#still')).toHaveCSS('background-image', /unveil-phone\.jpg/)
  await page.locator('#preview').click()
  await visit(page)
  await page.getByLabel('Guest name').fill('Kai')
  await page.setViewportSize({ width: 844, height: 390 })
  await expect(page.getByLabel('Guest name')).toHaveValue('Kai')
  await page.keyboard.press('Escape')
  await visit(page, 'venue')
  await expect(page.locator('#still')).toHaveCSS('background-image', /unveil-wide\.jpg/)
  await noData(page)
})

for (const mobile of [false, true]) {
  test.describe('cinematic ' + (mobile ? 'touch' : 'desktop'), () => {
    test.use({
      reducedMotion: 'no-preference',
      hasTouch: mobile,
      viewport: mobile ? { width: 390, height: 844 } : { width: 900, height: 600 },
    })
    test('five reversible visits and the stage turn', async ({ page }, info) => {
      test.setTimeout(220000)
      await open(page, 'three')
      if (mobile) await page.locator('#break').tap()
      else await page.mouse.wheel(0, 66)
      await expect
        .poll(async () => Number(await page.locator('body').getAttribute('data-position')))
        .toBeGreaterThan(0.22)
      await page.screenshot({ path: info.outputPath('clasp.jpg') })
      await at(page, 1)
      await page.screenshot({ path: info.outputPath('reveal.jpg') })
      async function swipe(d: number) {
        const session = await page.context().newCDPSession(page)
        const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', y = 0) =>
          session.send('Input.dispatchTouchEvent', {
            type,
            touchPoints: type === 'touchEnd' ? [] : [{ x: 124, y }],
          })
        await send('touchStart', 422)
        await send('touchMove', 422 - d * 154)
        await send('touchEnd')
        await session.detach()
      }
      for (const [i, id] of ids.entries()) {
        if (mobile) await swipe(1)
        else await page.keyboard.press('ArrowDown')
        await at(page, i + 2)
        if (mobile) await page.touchscreen.tap(195, 422)
        else await page.mouse.click(450, 300)
        await visit(page, 'entering')
        if (i === 0) {
          await page.waitForTimeout(640)
          await page.screenshot({ path: info.outputPath('zoom.jpg') })
        }
        await visit(page)
        await expect(page.locator('.cover #room')).toHaveCount(1)
        await expect(page.locator('#demo')).toHaveClass(new RegExp(id))
        await page.screenshot({ path: info.outputPath(id + '-cover.jpg') })
        await page.locator('#back').click()
        if (i === 0) {
          await page.waitForTimeout(900)
          await page.screenshot({ path: info.outputPath('reverse.jpg') })
        }
        await visit(page, 'venue')
        await at(page, i + 2)
      }
      if (mobile) await swipe(1)
      else await page.mouse.wheel(0, 36)
      await at(page, 7)
      if (mobile) await swipe(-1)
      else await page.keyboard.press('ArrowUp')
      await at(page, 6)
    })
  })
}
test('interrupting zoom, forward, exact fractional restore and context loss', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await open(page, 'three', '#workshop')
  await page.mouse.wheel(0, 61)
  await page.waitForFunction(() => Number(document.body.dataset.position) > 4.05)
  await page.waitForTimeout(850)
  await page.locator('#preview').press('Enter')
  const position = await page.locator('body').getAttribute('data-position')
  expect(Number(position)).toBeGreaterThan(4)
  await page.waitForTimeout(410)
  await page.goBack()
  await page.goForward()
  await visit(page)
  await page.getByLabel('Guest name').fill('Alex')
  await page.keyboard.press('Escape')
  await visit(page, 'venue')
  await expect(page.locator('body')).toHaveAttribute('data-position', position!)
  await page.locator('#preview').click()
  await visit(page)
  await expect(page.getByLabel('Guest name')).toHaveValue('')
  await page.getByLabel('Guest name').fill('Mia')
  await page.evaluate(() =>
    document
      .querySelector('canvas')!
      .getContext('webgl2')!
      .getExtension('WEBGL_lose_context')!
      .loseContext(),
  )
  await expect(page.locator('body')).toHaveAttribute('data-renderer', 'still')
  await expect(page.getByLabel('Guest name')).toHaveValue('Mia')
  await page.locator('#back').click()
  await visit(page, 'venue')
  await page.locator('#preview').click()
  await visit(page)
  await expect(page.getByLabel('Guest name')).toHaveValue('')
  await noData(page)
})
