import { expect, test } from '@playwright/test'
import { expectChecksFinished, replaceCode } from './helpers'

test('discover the combined path and complete a queue introduction', async ({ page }) => {
  await page.goto('/#/paths')
  await page.getByRole('button', { name: /^Problem solving/ }).click()
  await expect(page.locator('#path-title')).toHaveText('Problem solving')
  const stage = page.locator('.path-stage').filter({ hasText: 'Stack and queue operations' })
  await stage.locator('summary').click()
  await stage.getByRole('button', { name: /Enqueue, dequeue, and peek a queue/ }).click()
  await expect(page).toHaveURL(/practice\/ds-queue-operations/)
  await replaceCode(
    page,
    `function queueFront(numbers: number[], extra: number): number | null {
    const queue: number[] = [...numbers]
    queue.push(extra)
    queue.shift()
    return queue[0] ?? null
  }`,
    'ds-queue-operations',
  )
  await page.keyboard.press('ControlOrMeta+Enter')
  await expectChecksFinished(page.getByText('All checks passed', { exact: true }))
  await page.reload()
  await expect(page.getByRole('textbox', { name: /^TypeScript solution for/ })).toBeVisible()
  await page
    .locator('.workspace-toolbar')
    .getByRole('button', { name: /Run checks/ })
    .click()
  await expectChecksFinished(page.getByText('All checks passed', { exact: true }))
})

test('the track map supports keyboard selection and reload at 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 })
  await page.goto('/#/paths')
  const map = page.getByRole('list', { name: 'Learning tracks' })
  await map.getByRole('button', { name: /^Foundations/ }).focus()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  const chosen = map.getByRole('button', { name: /^Problem solving/ })
  await expect(chosen).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('#path-title')).toHaveText('Problem solving')
  // Focus stays on the map, so the next track is one key away.
  await expect(chosen).toBeFocused()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.reload()
  await expect(chosen).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('#path-title')).toHaveText('Problem solving')
})
