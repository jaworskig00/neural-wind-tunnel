import { type Page, devices, expect, test } from '@playwright/test'

/**
 * Phones get a notice instead of the app; tablets and desktops never see it.
 *
 * The device descriptors carry `defaultBrowserType`, which cannot be switched inside a file, so it
 * is dropped: the point is the phone's screen, touch and user agent, not its engine.
 */
function emulate(name: string) {
  const device = devices[name]
  if (!device) throw new Error(`Playwright has no device called ${name}`)
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { defaultBrowserType, ...descriptor } = device
  return descriptor
}

const notice = (page: Page) => page.getByRole('dialog', { name: /built for a bigger screen/ })
const appControl = (page: Page) => page.getByRole('slider', { name: 'Incidence' })

test.describe('on a phone', () => {
  test.use(emulate('iPhone 15'))

  test('shows the notice and fetches none of the model', async ({ page }) => {
    const modelRequests: string[] = []
    page.on('request', (request) => {
      if (request.url().includes('/models/')) modelRequests.push(request.url())
    })

    await page.goto('/')
    await expect(notice(page)).toBeVisible()
    await expect(page.getByRole('link', { name: 'View the code on GitHub' })).toHaveAttribute(
      'href',
      'https://github.com/jaworskig00/neural-wind-tunnel',
    )
    await page.waitForLoadState('networkidle')

    expect(modelRequests).toEqual([])
    await expect(page.locator('canvas')).toHaveCount(0)
  })

  test('copies a link to open later', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await page.goto('/')

    await page.getByRole('button', { name: 'Copy link for later' }).click()

    await expect(page.getByRole('button', { name: 'Link copied' })).toBeVisible()
    const copied = await page.evaluate(() => navigator.clipboard.readText())
    expect(new URL(copied).pathname).toBe('/')
  })

  test('lets the visitor continue, and remembers it for the session', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Continue on this phone anyway' }).click()

    await expect(notice(page)).toHaveCount(0)
    await expect(appControl(page)).toBeVisible()

    await page.reload()
    await expect(appControl(page)).toBeVisible()
    await expect(notice(page)).toHaveCount(0)
  })

  test('skips the notice with ?desktop=1', async ({ page }) => {
    await page.goto('/?desktop=1')
    await expect(appControl(page)).toBeVisible()
    await expect(notice(page)).toHaveCount(0)
  })
})

test.describe('on a tablet', () => {
  test.use(emulate('iPad Mini'))

  test('goes straight to the app', async ({ page }) => {
    await page.goto('/')
    await expect(appControl(page)).toBeVisible()
    await expect(notice(page)).toHaveCount(0)
  })
})
