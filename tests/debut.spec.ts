import { expect, test, type Page } from '@playwright/test'
import { createServer, preview, type PreviewServer, type ViteDevServer } from 'vite'

import { siteConfig } from '../vite.config.mjs'
import { resolveSite } from '../scripts/sites.mjs'

let server: PreviewServer | ViteDevServer
test.beforeAll(async () => {
  const config = siteConfig(resolveSite(['showroom', 'debut']))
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
      .some((entry) => entry.name.endsWith('/assets/carving.glb')),
  )
  expect(loadedModel).toBe(renderer === 'three')
  await page.evaluate(() => document.fonts.ready)
}

const ids = ['blush', 'petal-pearl', 'scarlet', 'moonlit-bloom', 'midnight-rose']
const names = ['Isabella Reyes', 'Mia Villanueva', 'Sofia de Leon', 'Tala Mendoza', 'Amara Santos']
const titles = ['Blush', 'Petal & Pearl', 'Scarlet', 'Moonlit Bloom', 'Midnight Rose']
const phone = { width: 390, height: 844 }
async function at(page: Page, p: number) {
  await expect(page.locator('body')).toHaveAttribute('data-position', p.toFixed(5))
}
async function visit(page: Page, i: number, three: boolean) {
  await expect(page.locator('body')).toHaveAttribute('data-visit', 'open')
  await expect(page.locator('#site h1')).toHaveText(names[i])
  await expect(page.locator('#demo .cover #room')).toHaveCount(three ? 1 : 0)
  expect(new URL(page.url()).hash).toBe('#' + ids[i])
  await expect(page.locator('.eighteen button')).toHaveCount(18)
  await page.getByRole('button', { name: '18 Candles' }).click()
  await page.locator('.eighteen button').last().click()
  await expect(page.locator('.dedication')).toContainText('Wish 18')
  await page.getByText('What to wear', { exact: true }).click()
  await expect(page.locator('.wardrobe button')).toHaveCount(5)
  await page.locator('#goRSVP').click()
  await page.locator('#guest').fill('Lina')
  await page.getByLabel('Attendance').selectOption('yes')
  await page.getByLabel(/Birthday wish/).fill('Maligayang kaarawan!')
  await page.locator('#form button').click()
  await expect(page.locator('#response')).toContainText('Lina')
  await page.locator('#change').click()
  await expect(page.locator('#guest')).toHaveValue('Lina')
  await page.keyboard.press('Escape')
  await expect(page.locator('body')).toHaveAttribute('data-visit', 'venue')
  await expect(page.locator('#venue > #room')).toHaveCount(1)
  await at(page, i + 2)
}
for (const renderer of ['three', 'still'] as const) {
  for (const mobile of [false, true]) {
    test.describe(renderer + (mobile ? ' phone' : ' desktop'), () => {
      test.use({ viewport: mobile ? phone : { width: 1080, height: 675 }, hasTouch: mobile })
      test('five displays, menu, paper picking and replies', async ({ page }) => {
        test.setTimeout(180000)
        await open(page, renderer)
        expect(new Set(ids).size).toBe(5)
        await page.locator('#break').click()
        await at(page, 1)
        await expect(page.locator('#route button')).toHaveCount(7)
        await expect(page.locator('#list button')).toHaveText(titles)
        for (const [i, title] of titles.entries()) {
          await page.locator('#jump').click()
          await page.locator('#list button').nth(i).click()
          await at(page, i + 2)
          await expect(page.locator('#design')).toHaveText(title)
          if (mobile) await page.touchscreen.tap(195, 420)
          else await page.mouse.click(540, 338)
          await visit(page, i, renderer === 'three')
        }
        await page.locator('#preview').click()
        await expect(page.locator('#guest')).toHaveValue('')
        await page.locator('#back').click()
        await page.keyboard.press('End')
        await at(page, 7)
        await expect(page.locator('#inquiry')).toBeVisible()
        await page.locator('#revisit').click()
        await at(page, 2)
        expect(await page.evaluate(() => [localStorage.length, sessionStorage.length])).toEqual([
          0, 0,
        ])
      })
    })
  }
  test(renderer + ' deep links and keyboard', async ({ page }) => {
    test.setTimeout(160000)
    await open(page, renderer, '#blush')
    for (const [i, id] of ids.entries()) {
      if (i) await page.goto(server.resolvedUrls!.local[0] + '#' + id)
      await at(page, i + 2)
      await page.locator('#preview').press('Enter')
      await expect(page.locator('#site h1')).toHaveText(names[i])
      await page.goBack()
      await expect(page.locator('#preview')).toBeFocused()
    }
  })
}
test('context loss keeps the reply until exit', async ({ page }) => {
  await open(page, 'three', '#moonlit-bloom')
  await page.locator('#preview').click()
  await page.locator('#goRSVP').click()
  await page.locator('#guest').fill('Clara')
  await page
    .locator('#room')
    .evaluate((canvas) =>
      (canvas as HTMLCanvasElement)
        .getContext('webgl2')!
        .getExtension('WEBGL_lose_context')!
        .loseContext(),
    )
  await expect(page.locator('body')).toHaveAttribute('data-renderer', 'still')
  await expect(page.locator('#guest')).toHaveValue('Clara')
  await page.keyboard.press('Escape')
  await page.locator('#preview').click()
  await expect(page.locator('#guest')).toHaveValue('')
})
test('live fractional return, history reversal and last forward scroll', async ({ page }) => {
  test.setTimeout(150000)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 720, height: 480 })
  await open(page, 'three', '#scarlet')
  await page.mouse.wheel(0, 58)
  const body = page.locator('body')
  await expect(body).toHaveAttribute('data-position', /^4\.06/)
  await page.waitForTimeout(750)
  await page.locator('#preview').press('Enter')
  const before = await body.getAttribute('data-position')
  await expect(body).toHaveAttribute('data-visit', 'entering')
  await page.goBack()
  await page.goForward()
  await expect(body).toHaveAttribute('data-visit', 'open', { timeout: 40000 })
  await page.locator('#goRSVP').click()
  await page.locator('#guest').fill('Lina')
  await page.keyboard.press('Escape')
  await expect(body).toHaveAttribute('data-visit', 'venue', { timeout: 40000 })
  await expect(body).toHaveAttribute('data-position', before!)
  await expect(page.locator('#venue #room')).toHaveCount(1)
  await page.goto(server.resolvedUrls!.local[0] + '?last#midnight-rose')
  await expect(page.locator('#loader')).toBeHidden()
  await page.mouse.wheel(0, 24)
  await page.mouse.wheel(0, 9)
  await page.mouse.wheel(0, 3)
  await expect(body).toHaveAttribute('data-position', '7.00000', { timeout: 40000 })
})
test.describe('touch navigation', () => {
  test.use({ hasTouch: true, viewport: phone })
  test('five guest lists, galleries and form state through phone rotation', async ({ page }) => {
    test.setTimeout(150000)
    await page.setViewportSize({ width: 320, height: 600 })
    await open(page, 'three', '#blush')
    for (const [index, id] of ids.entries()) {
      if (index) await page.keyboard.press('ArrowDown')
      await at(page, index + 2)
      await page.locator('#preview').tap()
      const dialog = page.locator('#demo')
      await expect(dialog).toBeVisible()
      await expect(page.locator('#plan a')).toHaveAttribute(
        'href',
        /^https:\/\/www.google.com\/maps\/dir\//,
      )
      const groups = page.locator('.traditionTabs button')
      const bills = id === 'scarlet' || id === 'midnight-rose'
      await expect(groups).toHaveCount(bills ? 4 : 3)
      for (const group of await groups.all()) {
        await group.click()
        const participants = await page
          .locator('.eighteen button')
          .evaluateAll((items) => items.map((el) => el.getAttribute('title')))
        expect(new Set(participants).size).toBe(18)
      }
      if (id === 'midnight-rose') {
        await page.locator('.gala').tap()
        await expect(page.locator('.gala span')).toContainText('02 / 03')
      } else {
        await page.locator('.filmnav button').last().click()
        await expect(page.locator('.filmnav span')).toContainText('03 / 03')
      }
      await page.locator('#goRSVP').tap()
      await page.locator('#guest').fill('Ana Rivera')
      for (const [width, height] of [
        [844, 390],
        [320, 600],
      ]) {
        await page.setViewportSize({ width, height })
        await expect(page.locator('#guest')).toHaveValue('Ana Rivera')
        await expect(dialog.locator('#room')).toHaveCount(1)
        expect(await dialog.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThan(3)
      }
      await page.locator('#back').tap()
      await expect(dialog).not.toBeVisible()
    }
  })
  test('one stop per swipe through the pavilion and back', async ({ page }) => {
    await open(page, 'three', '#scarlet')
    const cdp = await page.context().newCDPSession(page)
    async function swipe(d: number) {
      const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', y: number) =>
        cdp.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: type === 'touchEnd' ? [] : [{ x: 165, y }],
        })
      await touch('touchStart', 425)
      await touch('touchMove', 425 - d * 140)
      await touch('touchEnd', 425 - d * 140)
    }
    for (const p of [5, 6, 7, 6]) {
      await swipe(
        p === 6 && (await page.locator('body').getAttribute('data-stop')) === '7' ? -1 : 1,
      )
      await at(page, p)
    }
  })
})

// Exercise the moving handoff independently of Playwright's usual motion setting.
for (const mobile of [false, true])
  test.describe('motion ' + (mobile ? 'phone' : 'desktop'), () => {
    test.use({
      reducedMotion: 'no-preference',
      viewport: mobile ? phone : { width: 960, height: 640 },
      hasTouch: mobile,
    })
    test('full opening and every animated approach and exit', async ({ page }) => {
      test.setTimeout(220000)
      await open(page, 'three')
      const body = page.locator('body')
      if (mobile) await page.locator('#break').tap()
      else await page.mouse.wheel(0, 96)
      await expect(body).toHaveAttribute('data-position', '1.00000', { timeout: 50000 })
      await expect(page.locator('#lights')).toContainText('04 / 18')
      for (const [i, title] of titles.entries()) {
        await page.keyboard.press('ArrowDown')
        await at(page, i + 2)
        await expect(page.locator('#design')).toHaveText(title)
        if (i % 2 === 0)
          await expect(page.locator('#lights')).toContainText(
            String((i / 2 + 1) * 6).padStart(2, '0') + ' / 18',
          )
        if (mobile) await page.touchscreen.tap(195, 420)
        else await page.mouse.click(480, 320)
        await expect(body).toHaveAttribute('data-visit', 'entering')
        await expect(body).toHaveAttribute('data-visit', 'open')
        await expect(page.locator('#demo .cover #room')).toHaveCount(1)
        await expect(page.locator('#site h1')).toHaveText(names[i])
        await page.locator('#back').click()
        await expect(body).toHaveAttribute('data-visit', 'leaving')
        await expect(body).toHaveAttribute('data-visit', 'venue')
        await at(page, i + 2)
      }
      await page.keyboard.press('End')
      await at(page, 7)
      await expect(page.locator('#inquiryHeading')).toContainText('One unforgettable evening.')
    })
  })
test('still navigation with ordinary motion and responsive orientation changes', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await open(page, 'still', '#garden')
  for (const [width, height, name] of [
    [390, 844, 'garden-phone'],
    [844, 390, 'garden-wide'],
    [960, 640, 'garden'],
  ] as const) {
    await page.setViewportSize({ width, height })
    await expect(page.locator('#still')).toHaveCSS(
      'background-image',
      new RegExp('/assets/' + name + '\\.jpg'),
    )
  }
  await page.keyboard.press('End')
  await page.getByText('Personalize an inquiry').click()
  await page.getByLabel('Your name').fill('Dani')
  await page.getByLabel('Favorite invitation').selectOption('Scarlet')
  await expect(page.getByLabel('Your inquiry')).toHaveValue(/Dani.*Scarlet/)
})
