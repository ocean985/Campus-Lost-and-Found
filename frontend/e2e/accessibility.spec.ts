import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

// Scans each screen with axe-core for WCAG 2.1 A/AA problems
// (contrast, labels, landmarks, ARIA misuse, keyboard traps, ...).
const pages = [
  { name: 'landing', path: '/', ready: '.mini' },
  { name: 'records', path: '/records', ready: 'tbody tr.row' },
  { name: 'ticket', path: '/reports/1', ready: '#ticket-title' },
  { name: 'log item form', path: '/reports/new', ready: 'form' },
  { name: 'not found', path: '/reports/999999', ready: 'h1' },
  { name: 'slides', path: '/slides', ready: '.deck-stage img' },
  { name: 'team', path: '/team', ready: '.team-card' },
]

for (const p of pages) {
  test(`no accessibility violations: ${p.name}`, async ({ page }) => {
    await page.goto(p.path)
    await page.waitForSelector(p.ready)
    await page.waitForLoadState('networkidle')
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
    const summary = results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)
    expect(summary).toEqual([])
  })
}

test('form errors are announced and linked to their fields', async ({ page }) => {
  await page.goto('/reports/new')
  await page.getByRole('button', { name: 'Create ticket' }).click()
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
  expect(results.violations.map((v) => v.id)).toEqual([])
  await expect(page.getByLabel('Item', { exact: true })).toHaveAttribute('aria-describedby', 'error-item_name')
})
