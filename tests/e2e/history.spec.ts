import { expect, test } from '@playwright/test'

test('Journal finds saved work and compares it with the previous attempt outside the results', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('/#/history')
  await page.evaluate(() => {
    const first = {
      id: 'first',
      repId: 'most-frequent-number',
      completedAt: '2026-01-20T12:00:00Z',
      plan: '',
      code: 'return first',
      explanation: '',
      hintCount: 2,
    }
    const next = {
      ...first,
      id: 'next',
      completedAt: '2026-01-20T13:00:00Z',
      plan: 'Count occurrences',
      code: 'return winner',
      explanation: 'Keep the earliest tie',
      hintCount: 0,
    }
    localStorage.setItem('code-reps:profile:default:history:v1', JSON.stringify([first, next]))
  })
  await page.reload()
  const search = page.getByRole('searchbox', { name: 'Find an attempt' })
  const rows = page.locator('[data-attempt-id]')
  await search.fill('  MAPS AND SETS ')
  await expect(rows).toHaveCount(2)
  for (const query of ['occurrences', 'earliest tie', 'return winner']) {
    await search.fill(query)
    await expect(rows).toHaveCount(1)
    await expect(rows).toHaveAttribute('data-attempt-id', 'next')
  }
  await rows.locator('summary').press('Enter')
  await expect(rows.locator('code')).toHaveText(['return first', 'return winner'])
  await expect(rows.locator('.attempt-comparison > div > p:first-of-type')).toHaveText(['2 hints used', '0 hints used'])
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  await search.fill('return first')
  await rows.locator('summary').press('Enter')
  await expect(rows.locator('code')).toHaveText(['return first'])
  await expect(rows.getByRole('heading')).toHaveText(['Code'])
})

test('Attempt work loads when opened, and Back restores the open attempt and the scroll position', async ({ page }) => {
  await page.goto('/#/history')
  await page.evaluate(() => {
    const history = Array.from({ length: 60 }, (_, index) => ({
      id: `attempt-${index}`,
      repId: 'most-frequent-number',
      completedAt: new Date(Date.UTC(2026, 0, 1) + (60 - index) * 86_400_000).toISOString(),
      plan: 'Count occurrences',
      code: 'const line = 1\n'.repeat(12),
      explanation: '',
      hintCount: 0,
    }))
    localStorage.setItem('code-reps:profile:default:history:v1', JSON.stringify(history))
  })
  await page.reload()
  const opened = page.locator('[data-attempt-id="attempt-1"]')
  const lower = page.locator('[data-attempt-id="attempt-30"]')
  await expect(opened).toBeVisible()
  await expect(page.locator('.history-list pre')).toHaveCount(0)
  // The opening motion reads the row's content when it toggles, so the work must already be there.
  await page.evaluate(() =>
    document.addEventListener(
      'toggle',
      event => document.body.setAttribute('data-work-at-toggle', String((event.target as Element).querySelectorAll('pre').length)),
      { capture: true, once: true },
    ),
  )
  await opened.locator('summary').press('Enter')
  await expect(page.locator('.history-list pre')).toHaveCount(2)
  await expect(page.locator('body')).toHaveAttribute('data-work-at-toggle', '2')
  await lower.scrollIntoViewIfNeeded()
  const before = (await lower.boundingBox())!.y
  await lower.getByRole('button', { name: 'Open rep' }).click()
  await expect(page).toHaveURL(/#\/practice\//)
  await page.goBack()
  await expect(opened.locator('details')).toHaveAttribute('open', '')
  await expect(page.locator('.history-list pre')).toHaveCount(2)
  await expect.poll(async () => Math.abs((await lower.boundingBox())!.y - before)).toBeLessThan(3)
})
