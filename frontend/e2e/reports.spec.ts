import { expect, test, type Page } from '@playwright/test'

// Unique name per run so the test never collides with real data.
const ITEM = `E2E test backpack ${Date.now().toString(36)}`

test.beforeAll(async ({ request }) => {
  const res = await request.get('/api/reports').catch(() => null)
  expect(res?.ok(), 'Backend is not running. Start it with: cd backend && python app.py').toBeTruthy()
})

async function fillReport(page: Page, name: string) {
  await page.getByRole('radio', { name: /I found something/ }).check()
  await page.getByLabel('Item').fill(name)
  await page.getByLabel('Category').selectOption('Bags')
  await page.getByLabel('Date found').fill('2026-11-20')
  await page.getByLabel('Where you found it').fill('Pickler Memorial Library')
  await page.getByLabel('Description').fill('Navy backpack with a calculus textbook inside.')
  await page.getByLabel('Your email').fill('e2e@truman.edu')
}

test('home page lists reports from the database, newest first', async ({ page, request }) => {
  const api = await (await request.get('/api/reports')).json()
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Lost it?')
  await expect(page.locator('.card')).toHaveCount(api.length)
  if (api.length) await expect(page.locator('.card-title').first()).toHaveText(api[0].item_name)
})

test('form blocks bad input and explains each problem', async ({ page }) => {
  await page.goto('/reports/new')
  await page.getByRole('button', { name: 'Post report' }).click()
  await expect(page.locator('.field-error')).toHaveCount(6)
  await expect(page.getByLabel('Item')).toBeFocused()

  await page.getByLabel('Your email').fill('not-an-email')
  await page.getByRole('button', { name: 'Post report' }).click()
  await expect(page.locator('#error-contact_email')).toContainText('doesn’t look right')
})

test('backend rejects bad data even if the form is bypassed (400)', async ({ request }) => {
  const res = await request.post('/api/reports', {
    data: { type: 'stolen', item_name: '', contact_email: 'nope', date: '2099-01-01' },
  })
  expect(res.status()).toBe(400)
  const body = await res.json()
  expect(Object.keys(body.details)).toEqual(expect.arrayContaining(['type', 'item_name', 'contact_email']))
})

test('full CRUD: create → search → edit → claim → delete', async ({ page }) => {
  // Create
  await page.goto('/reports/new')
  await fillReport(page, ITEM)
  await page.getByRole('button', { name: 'Post report' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(ITEM)
  await expect(page.getByRole('status')).toContainText('Your report is posted')
  const detailUrl = page.url()

  // Read: search and filters find it
  await page.goto('/')
  await page.getByLabel('Search reports').fill(ITEM)
  await expect(page.locator('.card')).toHaveCount(1)
  await page.getByRole('button', { name: 'Lost', exact: true }).click()
  await expect(page.locator('.card')).toHaveCount(0)
  await page.getByRole('button', { name: 'Found', exact: true }).click()
  await expect(page.locator('.card')).toHaveCount(1)
  await page.locator('.card-title a').click()

  // Update, and the change survives a reload (it's in the database)
  await page.getByRole('link', { name: 'Edit' }).click()
  await page.getByLabel('Item').fill(`${ITEM} (edited)`)
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(`${ITEM} (edited)`)
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(`${ITEM} (edited)`)

  // Claim
  await page.getByRole('button', { name: 'Mark as claimed' }).click()
  await expect(page.getByText('Back with its owner')).toBeVisible()
  await page.reload()
  await expect(page.locator('.pill-claimed')).toBeVisible()

  // Delete
  await page.getByRole('button', { name: 'Delete' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click()
  await expect(page).toHaveURL('/')
  await expect(page.getByRole('status')).toContainText('was deleted')
  await page.goto(detailUrl)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('lost too')
})

test('unknown pages and reports show the 404 page', async ({ page }) => {
  await page.goto('/reports/999999')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('report is lost too')
  await page.goto('/nope')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('page is lost too')
})

test('no horizontal scrolling on any page', async ({ page }) => {
  for (const path of ['/', '/reports/new', '/reports/1']) {
    await page.goto(path)
    await page.waitForLoadState('networkidle')
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow, `page ${path} scrolls sideways`).toBeLessThanOrEqual(0)
  }
})
