import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { expectChecksFinished, replaceCode, route, solution } from './helpers'

const card = (page: Page) => page.getByRole('region', { name: 'Predict the cost' })
const explain = (page: Page) =>
  page.getByRole('navigation', { name: 'Practice steps' }).getByRole('button', { name: 'Explain', exact: true })
const choose = (page: Page, label: 'Time' | 'Space', growth: string) =>
  card(page).getByRole('group', { name: label }).getByRole('radio', { name: growth, exact: true })

async function pass(page: Page, code: string, repId?: string) {
  await replaceCode(page, code, repId)
  await page.getByRole('button', { name: 'Run checks', exact: true }).click()
  await expectChecksFinished(page.getByText('All checks passed', { exact: true }))
  await explain(page).click()
}

test('after passing, a cost prediction comes before the answer and works from the keyboard', async ({ page }) => {
  await page.goto(route)
  await explain(page).click()
  await expect(page.getByRole('heading', { name: 'Explain your thinking' })).toBeVisible()
  await expect(card(page)).toHaveCount(0)
  await pass(page, solution)
  await expect(card(page)).toBeVisible()
  await expect(card(page).getByRole('table')).toHaveCount(0)
  await expect(card(page)).not.toContainText('Count with a Map')
  const check = card(page).getByRole('button', { name: 'Check prediction' })
  await expect(check).toBeDisabled()
  await choose(page, 'Time', 'O(1)').focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await expect(choose(page, 'Time', 'O(n)')).toBeChecked()
  await expect(check).toBeDisabled()
  await choose(page, 'Space', 'O(1)').check()
  await check.focus()
  await page.keyboard.press('Enter')
  await expect(card(page).getByRole('status')).toContainText('Time fits, space differs')
  const again = card(page).getByRole('button', { name: 'Predict again' })
  await expect(again).toBeFocused()
  await expect(choose(page, 'Time', 'O(n)')).toBeDisabled()
  const row = card(page).getByRole('row', { name: /^O\(n²\)/ })
  await expect(row.getByRole('cell')).toHaveText(['100', '10,000', '1,000,000'])
  await page.keyboard.press('Enter')
  await expect(card(page).getByRole('table')).toHaveCount(0)
  await expect(choose(page, 'Time', 'O(n)')).not.toBeChecked()
  await choose(page, 'Time', 'O(n)').check()
  await choose(page, 'Space', 'O(n)').check()
  await card(page).getByRole('button', { name: 'Check prediction' }).click()
  await expect(card(page).getByRole('status')).toContainText('Matches an approach')
  await expect(card(page).getByRole('listitem').filter({ hasText: 'Your prediction' })).toContainText('Count with a Map')
})

test('a prediction leaves saved work alone and fits a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#/practice/algo-climb-stairs')
  await page.getByRole('navigation', { name: 'Practice steps' }).getByRole('button', { name: 'Solve', exact: true }).click()
  await pass(
    page,
    'function climbStairs(n: number): number { let a = 1, b = 1; for (let i = 0; i < n; i++) [a, b] = [b, a + b]; return a }',
    'algo-climb-stairs',
  )
  const attempts = () =>
    page.evaluate(() =>
      JSON.stringify(
        Object.entries(localStorage)
          .filter(([key]) => key.includes('attempt'))
          .sort(),
      ),
    )
  const before = await attempts()
  await choose(page, 'Time', 'O(n log n)').check()
  await choose(page, 'Space', 'O(1)').check()
  await card(page).getByRole('button', { name: 'Check prediction' }).click()
  await expect(card(page).getByRole('status')).toContainText('Time differs')
  await expect(card(page).getByRole('table')).toContainText('about 10³⁰¹')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  expect(await attempts()).toBe(before)
})

test('a rep outside Problem solving shows no cost prediction', async ({ page }) => {
  await page.goto('/#/practice/declare-variables')
  await pass(
    page,
    'function makeGreeting(name: string): string { const greeting = "Hello, "; let message = greeting; message += name; return message }',
    'declare-variables',
  )
  await expect(page.getByRole('heading', { name: 'See it run' }).or(page.getByText('Compare with a model answer')).first()).toBeVisible()
  await expect(card(page)).toHaveCount(0)
})
