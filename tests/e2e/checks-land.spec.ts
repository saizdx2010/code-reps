import { expect, test } from '@playwright/test'
import { editor, expectChecksFinished, replaceCode, route, solution } from './helpers'

const tieBug = solution.replace(' || (count === counts.get(best)! && number < best)', '')

test('a failed check says how the values differ, and rows land failed first in one cascade', async ({ page }) => {
  await page.goto(route)
  await replaceCode(page, tieBug)
  await page.keyboard.press('ControlOrMeta+Enter')
  await expectChecksFinished(page.getByText('5 of 6 checks passed', { exact: true }))
  const checks = page.locator('#checks-section')
  await expect(checks.locator('.value-difference')).toHaveText('Expected 2, received 9: 7 more than expected.')
  // One running place across the failed and passed lists.
  const places = await checks
    .locator('.result-list > li')
    .evaluateAll(rows => rows.map(row => (row as HTMLElement).style.getPropertyValue('--row')))
  expect(places).toEqual(['0', '1', '2', '3', '4', '5'])
})

test('the first all-green run of a never-completed rep says so once', async ({ page }) => {
  await page.goto(route)
  await replaceCode(page, solution)
  await page.keyboard.press('ControlOrMeta+Enter')
  await expectChecksFinished(page.getByText('All checks passed', { exact: true }))
  const checks = page.locator('#checks-section')
  await expect(checks.getByText('First all-green run this session')).toBeVisible()
  // A second green run is not the first one.
  await page.keyboard.press('ControlOrMeta+Enter')
  await expectChecksFinished(page.getByText('All checks passed', { exact: true }))
  await expect(checks.getByText('First all-green run this session')).toHaveCount(0)
  // A reload keeps the session's memory, so the chip does not claim a first again.
  await page.reload()
  await editor(page).focus()
  await page.keyboard.press('ControlOrMeta+Enter')
  await expectChecksFinished(page.getByText('All checks passed', { exact: true }))
  await expect(checks.getByText('First all-green run this session')).toHaveCount(0)
})

test('debug help compares passing calls by keyboard and disappears when work changes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(route)
  await page.getByRole('button', { name: 'Solve', exact: true }).click()
  await replaceCode(page, tieBug)
  await page.keyboard.press('ControlOrMeta+Enter')
  await expectChecksFinished(page.getByText('5 of 6 checks passed', { exact: true }))
  const checks = page.locator('#checks-section')
  const help = checks.getByRole('button', { name: 'Help me debug' })
  await expect(help).toHaveAttribute('aria-expanded', 'false')
  await help.press('Enter')
  await expect(checks.getByText(/Follow the value 9/)).toBeVisible()
  const picker = checks.getByRole('combobox', { name: 'Compare with a passing check' })
  const example = checks.locator('.debug-help pre')
  await expect(example).toHaveText('mostFrequent([4,2,4,2,4,3]) Expected 4')
  await picker.press('Enter')
  await expect(checks.getByRole('option')).toHaveCount(5)
  await picker.press('ArrowDown')
  await picker.press('Enter')
  await expect(example).toHaveText('mostFrequent([]) Expected null')
  expect(await checks.evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true)
  await help.press('Space')
  await expect(picker).toHaveCount(0)
  await help.press('Enter')
  await checks.locator('.checks-toggle').click()
  await replaceCode(page, solution)
  await checks.locator('.checks-toggle').click()
  await expect(checks.locator('.stale-note')).toBeVisible()
  await expect(help).toHaveCount(0)
  await checks.locator('.checks-toggle').click()
  await editor(page).focus()
  await page.keyboard.press('ControlOrMeta+Enter')
  await expectChecksFinished(page.getByText('All checks passed', { exact: true }))
  await expect(help).toHaveCount(0)
})

test('debugging a throw with no passing checks leaves the draft and hints alone', async ({ page }) => {
  await page.goto(route)
  const code = 'function mostFrequent(numbers: number[]): number | null { throw new Error("unfinished") }'
  await replaceCode(page, code)
  await page.keyboard.press('ControlOrMeta+Enter')
  await expectChecksFinished(page.getByText('0 of 6 checks passed', { exact: true }))
  const failure = page.locator('#checks-section .result-list details[open]')
  await failure.getByRole('button', { name: 'Help me debug' }).click()
  await expect(failure.getByText(/last operation that worked/)).toBeInViewport()
  await expect(failure.getByRole('combobox')).toHaveCount(0)
  const attempt = await page.evaluate(() =>
    Object.entries(localStorage)
      .filter(([key]) => key.includes('most-frequent-number'))
      .map(([, value]) => JSON.parse(value))
      .find(record => record.code),
  )
  expect(attempt).toMatchObject({ code, hintCount: 0 })
})
