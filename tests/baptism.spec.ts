import { expect, test, type Page } from '@playwright/test'
import { createServer, preview, type PreviewServer, type ViteDevServer } from 'vite'

import { siteConfig } from '../vite.config.mjs'
import { resolveSite } from '../scripts/sites.mjs'

let server: PreviewServer | ViteDevServer
test.beforeAll(async () => {
  const config = siteConfig(resolveSite(['showroom', 'baptism']))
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
      .some((entry) => entry.name.endsWith('/assets/sanctuary.glb')),
  )
  expect(loadedModel).toBe(renderer === 'three')
  await page.evaluate(() => document.fonts.ready)
}

const designs = [
  ['Dewdrop', 'dewdrop', 'Elio Rafael'],
  ['Water Lily', 'water-lily', 'Maria Clara'],
  ['Living Water', 'living-water', 'Noah Luis'],
  ['Little Dove', 'little-dove', 'Ana Sofia'],
  ['The Blessing', 'the-blessing', 'Gabriel José'],
]
async function position(page: Page, stop: number) {
  await expect(page.locator('body')).toHaveAttribute('data-position', stop.toFixed(5))
}
async function visit(page: Page, state: string) {
  await expect(page.locator('body')).toHaveAttribute('data-visit', state)
}
async function swipe(page: Page, delta: number) {
  const session = await page.context().newCDPSession(page)
  for (const [type, y] of [
    ['touchStart', 420],
    ['touchMove', 420 + delta * 0.35],
    ['touchMove', 420 + delta],
    ['touchEnd', 0],
  ] as const)
    await session.send('Input.dispatchTouchEvent', { type, touchPoints: y ? [{ x: 192, y }] : [] })
  await session.detach()
}

async function holdGarden(page: Page) {
  let release!: () => void
  const blocked = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route('**/sanctuary.glb', async (route) => {
    await blocked
    await route.continue()
  })
  return release
}

test('preloader releases to the still view on GPU loss during startup', async ({ page }) => {
  const release = await holdGarden(page)
  try {
    const requested = page.waitForRequest('**/sanctuary.glb')
    await page.goto(server.resolvedUrls!.local[0], { waitUntil: 'domcontentloaded' })
    await requested
    await page
      .locator('#room')
      .evaluate((c) =>
        (c as HTMLCanvasElement)
          .getContext('webgl2')!
          .getExtension('WEBGL_lose_context')!
          .loseContext(),
      )
    await expect(page.locator('#loader')).toBeHidden()
    await expect(page.locator('body')).toHaveAttribute('data-renderer', 'still')
    await position(page, 0)
    await page.locator('#break').click()
    await position(page, 1)
  } finally {
    release()
  }
})

for (const phone of [false, true])
  test.describe(phone ? 'phone' : 'desktop', () => {
    test.use({
      viewport: phone ? { width: 390, height: 844 } : { width: 1050, height: 700 },
      hasTouch: phone,
      isMobile: phone,
    })
    for (const renderer of ['three', 'still'] as const) {
      test(renderer + ' menu, physical papers and temporary responses', async ({ page }) => {
        await open(page, renderer)
        const click = async (selector: string) =>
          phone ? page.locator(selector).tap() : page.locator(selector).click()
        await click('#break')
        await position(page, 1)
        await expect(page.locator('#route button')).toHaveCount(7)
        await expect(page.locator('#list button')).toHaveCount(5)
        expect(new Set(designs.map((d) => d[1])).size).toBe(5)
        for (const [i, [title, id, name]] of designs.entries()) {
          await click('#jump')
          const item = page
            .getByRole('button', { name: new RegExp(title) })
            .filter({ has: page.locator('small') })
          if (phone) await item.tap()
          else await item.click()
          await position(page, i + 2)
          if (phone) await page.touchscreen.tap(195, 422)
          else await page.mouse.click(525, 350)
          await visit(page, 'open')
          await expect(page).toHaveURL(new RegExp('#' + id + '$'))
          await expect(page.locator('h1').filter({ hasText: name })).toHaveCount(1)
          await expect(page.locator('a[href*="maps"]')).toHaveCount(2)
          await click('.gallery button:last-of-type')
          await expect(page.locator('.gallery [role=img]')).toHaveAttribute(
            'aria-label',
            /moment 2/,
          )
          await page.locator('#reply input').first().fill('Demo guest')
          await page.locator('#reply textarea').fill('Welcome!')
          await click('#reply button')
          await expect(page.locator('#reply [role=status]')).toContainText('Thank you')
          await page.locator('#reply textarea').fill('Edited')
          await expect(page.locator('#reply [role=status]')).toHaveCount(0)
          await click('#back')
          await visit(page, 'venue')
          await position(page, i + 2)
          await click('#preview')
          await visit(page, 'open')
          await expect(page.locator('#reply textarea')).toHaveValue('')
          await page.keyboard.press('Escape')
          await visit(page, 'venue')
          await expect(page.locator('#venue #room')).toHaveCount(1)
        }
        await page.keyboard.press('Home')
        await position(page, 0)
        await page.keyboard.press('End')
        await position(page, 7)
        await click('#revisit')
        await position(page, 2)
      })
      test(renderer + ' deep links, navigation and final clearing', async ({ page }) => {
        for (const [i, [, id]] of designs.entries()) {
          await open(page, renderer, '#' + id)
          await position(page, i + 2)
          await page.locator('#preview').press('Enter')
          await visit(page, 'open')
          await expect(page.locator('#back')).toBeFocused()
          await page.keyboard.press('Escape')
          await visit(page, 'venue')
          await expect(page.locator('#preview')).toBeFocused()
        }
        await page.locator('#route button').nth(3).click()
        await position(page, 4)
        for (const stop of [5, 6, 7, 6]) {
          if (phone)
            await swipe(
              page,
              stop === 6 && (await page.locator('body').getAttribute('data-stop')) === '7'
                ? 200
                : -200,
            )
          else
            await page.keyboard.press(
              (await page.locator('body').getAttribute('data-stop')) === '7'
                ? 'ArrowUp'
                : 'ArrowDown',
            )
          await position(page, stop)
        }
      })
    }
    test('preloader blocks navigation until the garden is ready', async ({ page }) => {
      const release = await holdGarden(page)
      const cover = page.locator('#loader')
      const root = page.locator('#root')
      try {
        await page.goto(server.resolvedUrls!.local[0], { waitUntil: 'domcontentloaded' })
        await expect(cover).toBeVisible()
        await expect(cover).toHaveRole('status')
        await expect(root).toHaveJSProperty('inert', true)
        await expect(root).toHaveAttribute('aria-busy', 'true')
        await expect(cover.locator('svg')).toBeVisible()
        await expect(cover.locator('.signature')).toHaveText('Still Waters')
        await expect(cover.locator('.thread, .measure, #loader-message')).toHaveCount(0)
        await page.keyboard.press('PageDown')
        await page.keyboard.press('End')
        await page.mouse.wheel(0, 480)
        if (phone) await swipe(page, -180)
        const state = await cover.evaluate((el) => {
          const blocked = (e: Event) => !el.dispatchEvent(e)
          const options = { bubbles: true, cancelable: true }
          return {
            wheel: blocked(new WheelEvent('wheel', { ...options, deltaY: 80 })),
            zoom: blocked(new WheelEvent('wheel', { ...options, deltaY: 80, ctrlKey: true })),
            key: blocked(new KeyboardEvent('keydown', { ...options, key: 'ArrowDown' })),
            scroll: window.scrollY,
            busy: document.body.classList.contains('loading'),
          }
        })
        expect(state).toEqual({ wheel: true, zoom: false, key: true, scroll: 0, busy: true })
        await expect(cover).toBeVisible()
      } finally {
        release()
      }
      await expect(cover).toBeHidden()
      await expect(root).toHaveJSProperty('inert', false)
      await expect(root).not.toHaveAttribute('aria-busy')
      await expect(page.locator('body')).toHaveAttribute('data-renderer', 'three')
      await position(page, 0)
      if (phone) await swipe(page, -180)
      else await page.keyboard.press('ArrowDown')
      await position(page, 1)
    })

    test('venue marker follows free scrolling and rail drags between stops', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await open(page, 'three', '#living-water')
      await expect(page.locator('#preview')).toHaveCSS('border-top-width', '0px')
      if (phone) await swipe(page, -160)
      else await page.mouse.wheel(0, 350)
      const rail = page.locator('#route')
      const marker = () =>
        rail.evaluate((el) => {
          const spacing = el.getBoundingClientRect().height / el.childElementCount
          return {
            p: Number(document.body.dataset.position),
            marker: parseFloat(getComputedStyle(el, '::after').top) / spacing + 0.5,
          }
        })
      await expect.poll(async () => (await marker()).p).toBeGreaterThan(4.2)
      const sample = await marker()
      expect(sample.p).toBeLessThan(4.8)
      expect(sample.marker).toBeCloseTo(sample.p, 2)
      const rect = (await rail.boundingBox())!
      const x = rect.x + rect.width / 2
      const y = rect.y + rect.height / 2
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(x, y - rect.height / 14, { steps: 4 })
      await page.mouse.up()
      await expect.poll(async () => (await marker()).p).toBeCloseTo(3.5, 1)
      expect((await marker()).marker).toBeCloseTo(3.5, 1)
      await rail.locator('button').nth(3).click()
      await position(page, 4)
    })
    test('animated entry and return for all five designs', async ({ page }) => {
      test.setTimeout(240000)
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await open(page, 'three')
      if (phone) await swipe(page, -200)
      else await page.mouse.wheel(0, 120)
      await expect(page.locator('body')).toHaveAttribute('data-position', /^0\.[1-9]/)
      await position(page, 1)
      await page.locator('#walk').click()
      for (const [i, [, id]] of designs.entries()) {
        if (i) {
          if (phone)
            await page
              .locator('#route button')
              .nth(i + 1)
              .tap()
          else await page.keyboard.press('ArrowDown')
        }
        await position(page, i + 2)
        if (phone) await page.touchscreen.tap(195, 422)
        else await page.mouse.click(525, 350)
        await visit(page, 'entering')
        await visit(page, 'open')
        await expect(page.locator('.cover #room')).toHaveCount(1)
        await expect(page).toHaveURL(new RegExp('#' + id + '$'))
        await page.locator('.details').click()
        await expect(page.locator('#story .smallcap').first()).toBeInViewport()
        await page.locator('#back').click()
        await visit(page, 'leaving')
        await visit(page, 'venue')
        await position(page, i + 2)
      }
      if (phone) await page.locator('#route button').last().tap()
      else await page.mouse.wheel(0, 1000)
      await position(page, 7)
      await page.locator('#inquiry .action').click()
      await expect(page.locator('.draft textarea')).toBeEditable()
      await page.locator('.draft textarea').fill('A personal baptism invitation')
      await page.locator('.draft button').last().click()
      await page.locator('#revisit').click()
      await position(page, 2)
    })

    test('motion, Back and Forward, exact restoration and GPU loss', async ({ page }) => {
      test.setTimeout(180000)
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await open(page, 'three', '#living-water')
      await page.mouse.wheel(0, 87)
      const body = page.locator('body')
      await expect(body).toHaveAttribute('data-position', /^4\.0[4-9]/)
      if (phone) await page.touchscreen.tap(195, 422)
      else await page.mouse.click(525, 350)
      const start = await body.getAttribute('data-position')
      await visit(page, 'entering')
      await page.goBack()
      await page.goForward()
      await visit(page, 'open')
      await expect(page.locator('.cover #room')).toHaveCount(1)
      await page.locator('#reply textarea').fill('Here')
      await page.keyboard.press('Escape')
      await visit(page, 'venue')
      await expect(body).toHaveAttribute('data-position', start!)
      await page.locator('#preview').click()
      await visit(page, 'open')
      const note = page.locator('#reply textarea')
      await note.fill('Still here')
      await page
        .locator('#room')
        .evaluate((c) =>
          (c as HTMLCanvasElement)
            .getContext('webgl2')!
            .getExtension('WEBGL_lose_context')!
            .loseContext(),
        )
      await expect(body).toHaveAttribute('data-renderer', 'still')
      await expect(note).toHaveValue('Still here')
      await page.keyboard.press('Escape')
      await visit(page, 'venue')
      await page.locator('#preview').click()
      await visit(page, 'open')
      await expect(note).toHaveValue('')
    })
  })
