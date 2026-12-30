import { expect, test, type Page } from '@playwright/test'
import { createServer, preview, type PreviewServer, type ViteDevServer } from 'vite'

import { siteConfig } from '../vite.config.mjs'
import { resolveSite } from '../scripts/sites.mjs'

let server: PreviewServer | ViteDevServer
test.beforeAll(async () => {
  const config = siteConfig(resolveSite(['showroom', 'weddings']))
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
      .some((entry) => entry.name.endsWith('/assets/chapel.js')),
  )
  expect(loadedModel).toBe(renderer === 'three')
  await page.evaluate(() => document.fonts.ready)
}

test('the live paper opens every design and restores the tour', async ({ page }) => {
  await open(page, 'three')
  const body = page.locator('body')
  await expect(page.locator('#head')).toHaveCSS('display', 'flex')
  await expect(page.locator('#break')).toHaveAccessibleName('Click to peel the wax seal')
  await page.locator('#break').click()
  await expect(body).toHaveAttribute('data-stop', '1')
  await expect(page.locator('#walk')).toHaveAccessibleName('scroll to explore invitations')
  await page.locator('#walk').click()
  const designs = [
    ['The Chapel', 'Isla & Theo', 'Bellavista Chapel'],
    ['Olive Grove', 'Clara & Julian', 'Villa Oliva'],
    ['Nocturne', 'Luna & Elias', 'The Meridian'],
  ]
  for (const [i, [name, couple, venue]] of designs.entries()) {
    await expect(page.locator('#preview')).toBeVisible()
    await expect(page.locator('#preview')).toHaveAccessibleName('click to open ' + name)
    await expect(page.locator('#design')).toHaveText(name)
    const position = await body.getAttribute('data-position')
    if (i === 0) await page.mouse.click(480, 320)
    else await page.locator('#preview').click()
    await expect(body).toHaveAttribute('data-visit', 'open')
    await expect(page.locator('#demo .cover #room')).toHaveCount(1)
    await expect(page.locator('#site h1')).toHaveText(couple)
    await expect(page.locator('#plan h2')).toHaveText(venue)
    if (i === 0) await page.goBack()
    if (i === 1) await page.keyboard.press('Escape')
    if (i === 2) await page.locator('#back').click()
    await expect(body).toHaveAttribute('data-visit', 'venue')
    await expect(body).toHaveAttribute('data-position', position!)
    await expect(page.locator('#venue > #room')).toHaveCount(1)
    await page.keyboard.press('ArrowDown')
  }
  await expect(page.locator('#inquiry')).toBeVisible()
  await page.locator('#revisit').click()
  await expect(page.locator('#design')).toHaveText('The Chapel')
  await page.locator('#home').click()
  await expect(page.locator('#break')).toBeVisible()
})

test('sample RSVP can be edited and is discarded on exit', async ({ page }) => {
  await open(page, 'still', '#grove')
  await page.locator('#preview').click()
  await page.locator('#goRSVP').click()
  await page.getByLabel('Your name').fill('Sam')
  await page.getByLabel('Attendance').selectOption('yes')
  await page.getByLabel('Party size').selectOption('2')
  await page.locator('#form button').click()
  await expect(page.locator('#response')).toContainText('see you both')
  await page.locator('#change').click()
  await expect(page.locator('#guest')).toHaveValue('Sam')
  await page.getByLabel('Attendance').selectOption('no')
  await expect(page.locator('#party')).toBeHidden()
  await page.locator('#form button').click()
  await expect(page.locator('#response')).toContainText('miss you')
  await page.locator('#returnToVenue').click()
  await page.locator('#preview').click()
  await expect(page.locator('#guest')).toHaveValue('')
})

test('context loss while reading keeps the current invitation and RSVP usable', async ({
  page,
}) => {
  await open(page, 'three', '#night')
  await page.locator('#preview').click()
  await page.locator('#goRSVP').click()
  await page.locator('#guest').fill('Alex')
  await page.locator('#room').evaluate((canvas: HTMLCanvasElement) => {
    const loss = canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')
    if (!loss) throw new Error('Context loss extension is unavailable')
    loss.loseContext()
  })
  await expect(page.locator('body')).toHaveAttribute('data-renderer', 'still')
  await expect(page.locator('#guest')).toHaveValue('Alex')
  await expect(page.locator('#site h1')).toHaveText('Luna & Elias')
  await expect(page.locator('.cover svg')).toBeVisible()
  await page.locator('#back').click()
  await expect(page.locator('#still')).toHaveCSS('background-image', /night\.jpg/)
})

test('silk is visible before fonts load and navigation waits for the full reveal', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.addInitScript(() => {
    Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined })
  })
  let releaseFont!: () => void
  const waitForFont = new Promise<void>((resolve) => (releaseFont = resolve))
  await page.route('**/pinyon-script-*.woff2', async (route) => {
    await waitForFont
    await route.continue()
  })
  await page.goto(server.resolvedUrls!.local[0], { waitUntil: 'domcontentloaded' })
  await expect(page.locator('.loading #loader img')).toBeVisible()
  await page.locator('#loader img').evaluate((img: HTMLImageElement) => img.decode())
  await expect(page.locator('#loader')).toHaveText('')
  await page.mouse.wheel(0, 100)
  releaseFont()
  await expect(page.locator('.arriving #loader canvas')).toBeVisible()
  await expect(page.locator('#still')).toHaveCSS('background-image', /envelope\.jpg/)
  await page.mouse.wheel(0, 100)
  await page.keyboard.press('PageDown')
  await expect(page.locator('#loader')).toBeHidden()
  await expect(page.locator('#loader canvas')).toHaveCount(0)
  await expect(page.locator('body')).toHaveAttribute('data-position', '0.00000')
  await page.mouse.wheel(0, 100)
  await expect(page.locator('#still')).toHaveCSS('background-image', /aisle\.jpg/)
  await expect(page.locator('#walk')).toBeVisible()
})

test('the first scroll plays the full seal opening, including with trackpad momentum', async ({
  page,
}) => {
  await page.setViewportSize({ width: 540, height: 380 })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await open(page, 'three')
  const body = page.locator('body')
  await expect(body).toHaveAttribute('data-position', '0.00000')
  await expect(page.locator('#break')).toBeVisible()
  await page.mouse.move(240, 160)
  await page.mouse.wheel(0, 10)
  await page.mouse.wheel(0, 5)
  await expect(body).toHaveClass(/opening/)
  await expect(body).toHaveAttribute('data-position', '1.00000', { timeout: 60_000 })
  await expect(page.locator('#walk')).toHaveAccessibleName('scroll to explore invitations')
  await page.mouse.wheel(0, 120)
  await expect.poll(() => body.getAttribute('data-position').then(Number)).toBeGreaterThan(1)
})

test('normal motion can be interrupted during the envelope opening', async ({ page }) => {
  await page.setViewportSize({ width: 540, height: 380 })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await open(page, 'three')
  await page.locator('#break').click()
  await expect
    .poll(() => page.locator('body').getAttribute('data-position').then(Number))
    .toBeGreaterThan(0.02)
  await page.mouse.move(240, 160)
  await page.mouse.wheel(0, 120)
  await expect(page.locator('#walk')).toHaveAccessibleName('continue opening the envelope')
  await page.keyboard.press('Home')
  await expect(page.locator('#break')).toBeVisible()
})

test('a small forward scroll from Nocturne settles on How to inquire', async ({ page }) => {
  await page.setViewportSize({ width: 540, height: 380 })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await open(page, 'three', '#night')
  await expect(page.locator('#move')).toHaveCount(0)
  await expect(page.locator('#design')).toHaveText('Nocturne')
  await page.mouse.move(240, 160)
  await page.mouse.wheel(0, 24)
  await page.mouse.wheel(0, 3)
  await expect(page.locator('body')).toHaveAttribute('data-position', '5.00000')
  await expect(page.locator('#inquiry')).toBeVisible()
  await page.mouse.wheel(0, -1080)
  await expect(page.locator('#preview')).toBeVisible()
  await expect(page.locator('#design')).toHaveText('Nocturne')
})

test.describe('mobile', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  async function swipeUp(page: Page, cue?: '#break' | '#walk' | '#preview') {
    let start = 520
    if (cue) {
      await expect(page.locator(cue)).toHaveCSS('opacity', '1')
      start = await page.locator(cue).evaluate((el) => {
        const { top, height } = el.getBoundingClientRect()
        return top + height / 2
      })
    }
    await swipeBy(page, start, -200)
  }

  async function swipeBy(page: Page, start: number, delta: number) {
    const touch = await page.context().newCDPSession(page)
    for (const [type, y] of [
      ['touchStart', start],
      ['touchMove', start + delta * 0.35],
      ['touchMove', start + delta],
      ['touchEnd', 0],
    ] as const) {
      await touch.send('Input.dispatchTouchEvent', { type, touchPoints: y ? [{ x: 200, y }] : [] })
    }
    await touch.detach()
  }

  test('swipes only move the tour after the silk has fallen', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.addInitScript(() => {
      Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined })
    })
    await page.goto(server.resolvedUrls!.local[0])
    await expect(page.locator('.arriving #loader canvas')).toBeVisible()
    await swipeUp(page)
    await expect(page.locator('#loader')).toBeHidden()
    await expect(page.locator('body')).toHaveAttribute('data-position', '0.00000')
    await swipeUp(page)
    await expect(page.locator('body')).toHaveAttribute('data-position', '1.00000')
  })

  test('each swipe opens the seal or advances exactly one card with reduced motion', async ({
    page,
  }) => {
    await open(page, 'three')
    await expect(page.locator('#break')).toHaveAccessibleName('Tap to peel the wax seal')
    await swipeUp(page, '#break')
    await expect(page.locator('body')).toHaveAttribute('data-position', '1.00000')
    await expect(page.locator('#walk')).toHaveAccessibleName('swipe up to explore invitations')
    await swipeUp(page, '#walk')
    await expect(page.locator('body')).toHaveAttribute('data-position', '2.00000')
    await expect(page.locator('#design')).toHaveText('The Chapel')
    await swipeUp(page, '#preview')
    await expect(page.locator('body')).toHaveAttribute('data-position', '3.00000')
    await expect(page.locator('#design')).toHaveText('Olive Grove')
    await swipeBy(page, 740, -680)
    await expect(page.locator('body')).toHaveAttribute('data-position', '4.00000')
    await expect(page.locator('#design')).toHaveText('Nocturne')
    await swipeUp(page)
    await expect(page.locator('body')).toHaveAttribute('data-position', '5.00000')
    await swipeUp(page)
    await expect(page.locator('body')).toHaveAttribute('data-position', '5.00000')
    await swipeBy(page, 240, 350)
    await expect(page.locator('body')).toHaveAttribute('data-position', '4.00000')
    await expect(page.locator('#design')).toHaveText('Nocturne')
  })

  test('animated swipes settle on each invitation and stop at the inquiry', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.setViewportSize({ width: 320, height: 600 })
    await open(page, 'three', '#chapel')
    await swipeUp(page)
    await expect(page.locator('body')).toHaveAttribute('data-position', '3.00000')
    await expect(page.locator('#design')).toHaveText('Olive Grove')
    await swipeUp(page)
    await expect(page.locator('body')).toHaveAttribute('data-position', '4.00000')
    await expect(page.locator('#design')).toHaveText('Nocturne')
    await swipeUp(page)
    await expect(page.locator('body')).toHaveAttribute('data-position', '5.00000')
    await expect(page.locator('#inquiry')).toBeVisible()
  })

  test('portrait WebGL, invitation menu and rotation', async ({ page }) => {
    await open(page, 'three')
    await page.locator('#jump').tap()
    await page.locator('#list').getByText('Nocturne').tap()
    await expect(page.locator('#design')).toHaveText('Nocturne')
    await expect(page.locator('#preview')).toHaveAccessibleName('tap to open Nocturne')
    await page.locator('#preview').tap()
    await expect(page.locator('#demo .cover #room')).toBeVisible()
    await page.setViewportSize({ width: 844, height: 390 })
    await expect(page.locator('.cover')).toHaveCSS('height', '390px')
    await page.locator('#goRSVP').tap()
    await expect(page.locator('#guest')).toBeInViewport()
    await page.locator('#back').tap()
    await expect(page.locator('#demo')).toBeHidden()
  })

  test('without WebGL, swipe through stills, open a card, and load wide artwork', async ({
    page,
  }) => {
    await open(page, 'still')
    const still = page.locator('#still')
    await expect(still).toHaveCSS('background-image', /envelope-phone\.jpg/)
    await page.locator('#break').tap()
    await expect(still).toHaveCSS('background-image', /aisle-phone\.jpg/)
    await swipeUp(page, '#walk')
    await expect(still).toHaveCSS('background-image', /chapel-phone\.jpg/)
    await page.touchscreen.tap(195, 420)
    await expect(page.locator('.cover h1')).toHaveText('Isla & Theo')
    await page.locator('#back').tap()
    await page.setViewportSize({ width: 844, height: 390 })
    await expect(still).toHaveCSS('background-image', /chapel-wide\.jpg/)
  })
})
