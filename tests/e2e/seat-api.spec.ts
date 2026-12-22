import { expect, test } from '@playwright/test'
import { decodeFiles } from '../../src/project-files'
import { seatApiSolution } from '../fixtures/sqlite-solution.mjs'
import { expectChecksFinished, pasteIntoOpenFile } from './helpers'

test('the reservation project runs both TypeScript files against fresh SQLite after reload', async ({ page }) => {
  await page.goto('/#/projects')
  const project = page.locator('.project-overview').filter({ hasText: 'A retry-safe seat reservation API' })
  await project.locator('summary').first().press('Enter')
  await project.getByRole('listitem').filter({ hasText: 'Build the reservation API' }).getByRole('button').click()
  await expect(page).toHaveURL(/#\/practice\/project-seat-api$/)
  const run = page.getByRole('button', { name: 'Run checks', exact: true })
  const files = decodeFiles(seatApiSolution)!.files
  const tabs = page.getByRole('group', { name: 'Project files' })
  await expect(tabs.getByRole('button', { name: 'handler.ts · entry' })).toBeVisible()
  await run.click()
  await expectChecksFinished(page.getByText('1 of 17 checks passed', { exact: true }))
  for (const [file, code] of Object.entries(files)) {
    await tabs.getByRole('button', { name: file }).click()
    await pasteIntoOpenFile(page, code)
  }
  await expect
    .poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('code-reps:profile:default:attempt:project-seat-api:v1')!).code))
    .toBe(seatApiSolution)
  await page.reload()
  await run.click()
  await expectChecksFinished(page.getByText('All checks passed', { exact: true }))
  await expect(page.locator('#checks-section').getByRole('button', { name: 'Trace your code' })).toHaveCount(0)
})
