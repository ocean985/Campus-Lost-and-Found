import { expect, test, type Page } from '@playwright/test'

// Unique name per run so the test never collides with real data.
const ITEM = `E2E test backpack ${Date.now().toString(36)}`

test.beforeAll(async ({ request }) => {
  const res = await request.get('/api/reports').catch(() => null)
  expect(res?.ok(), 'Backend is not running. Start it with: cd backend && python app.py').toBeTruthy()
})

async function fillReport(page: Page, name: string) {
  await page.getByRole('radio', { name: /Found item/ }).check()
  await page.getByLabel('Item', { exact: true }).fill(name)
  await page.getByLabel('Category').selectOption('Bags')
  await page.getByLabel('Date found').fill('2026-11-20')
  await page.getByLabel('Found at').fill('Pickler Memorial Library')
  await page.getByLabel('Description').fill('Navy backpack with a calculus textbook inside.')
  await page.getByLabel('Contact email').fill('e2e@truman.edu')
}

const rows = (page: Page) => page.locator('tbody tr.row')

test('landing page shows live totals from the database', async ({ page, request }) => {
  const api: { status: string; type: string }[] = await (await request.get('/api/reports')).json()
  const open = api.filter((r) => r.status === 'open')
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Lost it?')
  const counts = page.getByLabel('Live desk totals').locator('dd')
  await expect(counts.nth(0)).toHaveText(String(api.length))
  await expect(counts.nth(1)).toHaveText(String(open.filter((r) => r.type === 'found').length))
  await expect(counts.nth(2)).toHaveText(String(open.filter((r) => r.type === 'lost').length))
  await expect(counts.nth(3)).toHaveText(String(api.length - open.length))
})

test('landing search opens the records with the query', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Search the records').fill('umbrella')
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  await expect(page).toHaveURL(/\/records\?q=umbrella/)
  await expect(page.getByLabel('Search reports')).toHaveValue('umbrella')
})

test('records table matches the database, newest first', async ({ page, request }) => {
  const api = await (await request.get('/api/reports')).json()
  await page.goto('/records')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Records')
  await expect(rows(page)).toHaveCount(api.length)
  if (api.length) await expect(rows(page).first().locator('.item-link')).toHaveText(api[0].item_name)
  await expect(page.getByRole('group', { name: 'Desk totals' }).getByRole('button').first()).toContainText(String(api.length))
  // counts double as filters
  await page.getByRole('button', { name: /Returned/ }).click()
  await expect(page).toHaveURL(/status=claimed/)
})

test('sorting by item name orders the rows A to Z', async ({ page, isMobile }) => {
  test.skip(isMobile, 'column headers are hidden on phones')
  await page.goto('/records')
  await expect(rows(page).first()).toBeVisible()
  await page.getByRole('button', { name: /^Item/ }).click()
  // wait for the re-sort to land before reading the rows
  await expect(page.locator('th.col-item')).toHaveAttribute('aria-sort', 'ascending')
  await expect
    .poll(async () => {
      const names = await page.locator('.item-link').allTextContents()
      return names.join('|') === [...names].sort((a, b) => a.localeCompare(b)).join('|')
    })
    .toBe(true)
})

test('form blocks bad input and explains each problem', async ({ page }) => {
  await page.goto('/reports/new')
  await page.getByRole('button', { name: 'Create ticket' }).click()
  await expect(page.locator('.field-error')).toHaveCount(6)
  await expect(page.getByLabel('Item', { exact: true })).toBeFocused()

  await page.getByLabel('Contact email').fill('not-an-email')
  await page.getByRole('button', { name: 'Create ticket' }).click()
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
  const title = page.locator('#ticket-title')

  // Create
  await page.goto('/reports/new')
  await fillReport(page, ITEM)
  await page.getByRole('button', { name: 'Create ticket' }).click()
  await expect(title).toHaveText(ITEM)
  await expect(page.getByRole('status')).toContainText('created')
  const detailUrl = page.url()

  // Read: search and filters find it
  await page.goto('/records')
  await page.getByLabel('Search reports').fill(ITEM)
  await expect(rows(page)).toHaveCount(1)
  await page.getByRole('group', { name: 'Type' }).getByRole('button', { name: 'Lost' }).click()
  await expect(rows(page)).toHaveCount(0)
  await page.getByRole('group', { name: 'Type' }).getByRole('button', { name: 'Found' }).click()
  await expect(rows(page)).toHaveCount(1)
  await page.locator('.item-link').click()
  await expect(title).toHaveText(ITEM)

  // Update, and the change survives a reload (it's in the database)
  await page.getByRole('link', { name: 'Edit' }).click()
  await page.getByLabel('Item', { exact: true }).fill(`${ITEM} (edited)`)
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(title).toHaveText(`${ITEM} (edited)`)
  await page.reload()
  await expect(title).toHaveText(`${ITEM} (edited)`)

  // Claim: stamped, and the status sticks after a reload
  await page.getByRole('button', { name: 'Mark as claimed' }).click()
  await expect(page.locator('.stamp-claimed')).toBeVisible()
  await page.reload()
  await expect(page.locator('.ticket .status-claimed')).toBeVisible()

  // Delete
  await page.locator('.ticket').getByRole('button', { name: 'Delete' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete' }).click()
  await expect(page.locator('.stamp-void')).toBeVisible()
  await expect(page).toHaveURL('/records')
  await expect(page.getByRole('status')).toContainText('was deleted')
  await page.goto(detailUrl)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('No ticket on file')
})

test('unknown tickets and pages show the not-found page', async ({ page }) => {
  await page.goto('/reports/999999')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('No ticket on file')
  await page.goto('/nope')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found')
})

test('no horizontal scrolling on any page', async ({ page }) => {
  for (const path of ['/', '/records', '/reports/new', '/reports/1', '/slides', '/team']) {
    await page.goto(path)
    await page.waitForLoadState('networkidle')
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow, `page ${path} scrolls sideways`).toBeLessThanOrEqual(0)
  }
})

test('slides page: next, previous and arrow keys move through the deck', async ({ page }) => {
  await page.goto('/slides')
  await expect(page.getByText('1 / 17')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Previous' })).toBeDisabled()
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByText('2 / 17')).toBeVisible()
  await expect(page).toHaveURL('/slides?s=2')
  await page.keyboard.press('ArrowRight')
  await expect(page.getByText('3 / 17')).toBeVisible()
  await page.keyboard.press('ArrowLeft')
  await expect(page.getByText('2 / 17')).toBeVisible()
  await page.keyboard.press('End')
  await expect(page.getByText('17 / 17')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Next' })).toBeDisabled()
})

test('slides page: Present opens a full-screen slideshow, Esc closes it', async ({ page }) => {
  await page.goto('/slides')
  await page.getByRole('button', { name: 'Present', exact: true }).click()
  const show = page.getByRole('dialog', { name: /Slideshow/ })
  await expect(show).toBeVisible()
  await page.getByRole('button', { name: 'Next slide' }).click()
  await expect(show.getByText('2 / 17')).toBeVisible()
  await page.keyboard.press('ArrowRight')
  await expect(show.getByText('3 / 17')).toBeVisible()
  await page.getByRole('button', { name: 'Exit' }).click()
  await expect(show).toBeHidden()
  await page.getByRole('button', { name: 'Slide 10: Validation: checked in the browser and again in Flask' }).click()
  await expect(page.getByText('10 / 17')).toBeVisible()
})

test('team page lists all five members with GitHub and LinkedIn links', async ({ page }) => {
  await page.goto('/team')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('The team')
  await expect(page.locator('.team-card')).toHaveCount(5)
  await expect(page.getByRole('link', { name: 'Tutu Mtetwa on GitHub' })).toHaveAttribute('href', 'https://github.com/tutumtetwa')
  await expect(page.getByRole('link', { name: 'Saron Gebremichael on LinkedIn' })).toHaveAttribute('href', 'https://www.linkedin.com/in/saron-gebremichael/')
})

test('top bar links to the slides and team pages on wide screens', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Slides and Team live in the footer on phones')
  await page.goto('/records')
  const nav = page.getByRole('navigation', { name: 'Main' })
  await nav.getByRole('link', { name: 'Team' }).click()
  await expect(page).toHaveURL('/team')
  await nav.getByRole('link', { name: 'Slides' }).click()
  await expect(page).toHaveURL('/slides')
})
