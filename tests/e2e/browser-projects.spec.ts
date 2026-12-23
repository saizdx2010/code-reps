import { expect, test } from '@playwright/test'

test('all project levels are freely accessible and self-review preserves an existing notebook draft', async ({ page }) => {
  await page.goto('/#/notebook')
  await page.getByRole('button', { name: 'New entry', exact: true }).click()
  await page.getByLabel('Title', { exact: true }).fill('Existing draft')
  await page.getByRole('textbox', { name: 'What you learned', exact: true }).fill('Keep this unfinished reflection.')
  await page.goto('/#/projects')
  await expect(page.getByRole('heading', { name: 'Build on your own machine' })).toBeVisible()
  await page.screenshot({ path: 'test-results/browser-projects-desktop.png' })
  const level = page
    .locator('.project-overview')
    .filter({ has: page.getByRole('heading', { name: 'Level 3: Build an asynchronous local catalog' }) })
  await level.locator(':scope > summary').focus()
  await page.keyboard.press('Enter')
  await expect(level.getByRole('heading', { name: 'Detailed requirements' })).toBeVisible()
  await level.getByText('Final self-review', { exact: true }).click()
  await level.getByRole('button', { name: 'Create level 3 self-review note' }).click()
  await expect(page).toHaveURL(/#\/notebook$/)
  await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Existing draft')
  await expect(page.getByRole('textbox', { name: 'What you learned', exact: true })).toHaveValue('Keep this unfinished reflection.')
  await expect(page.getByText('Level 3: Build an asynchronous local catalog', { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByText('Level 3: Build an asynchronous local catalog', { exact: true })).toBeVisible()
})

test('project requirements and preparation work at narrow widths', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 740 })
  await page.goto('/#/projects')
  for (const level of [1, 2, 3]) {
    const project = page.locator('.project-overview').filter({ has: page.getByRole('heading', { name: new RegExp(`^Level ${level}:`) }) })
    await project.locator(':scope > summary').click()
    await expect(project.getByRole('heading', { name: 'Detailed requirements' })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    if (level === 1) {
      await project.locator(':scope > summary').scrollIntoViewIfNeeded()
      await page.screenshot({ path: 'test-results/browser-projects-narrow.png' })
    }
  }
  const first = page.locator('.project-overview').filter({ has: page.getByRole('heading', { name: /^Level 1:/ }) })
  await first.getByText('Preparation reps', { exact: true }).click()
  await first.getByRole('button', { name: 'Describe a task state' }).click()
  await expect(page.getByRole('heading', { name: 'Describe a task state', exact: true })).toBeVisible()
})

test('the DevOps hero project opens, links its preparation, and records a learner-reported note', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 740 })
  await page.goto('/#/projects')
  await expect(page.getByRole('heading', { name: 'Build on your own machine' })).toBeVisible()
  const project = page
    .locator('.project-overview')
    .filter({ has: page.getByRole('heading', { name: 'DevOps hero project: Containerize an app and add CI on your own machine' }) })
  await project.locator(':scope > summary').click()
  await expect(project.getByRole('heading', { name: 'Detailed requirements' })).toBeVisible()
  await expect(project.locator('ol li')).toHaveCount(7)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await project.getByText('Final self-review', { exact: true }).click()
  await project.getByRole('button', { name: 'Create DevOps hero project self-review note' }).click()
  await expect(page).toHaveURL(/#\/notebook$/)
  await expect(page.getByText('DevOps hero project: Containerize an app and add CI on your own machine', { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByText('DevOps hero project: Containerize an app and add CI on your own machine', { exact: true })).toBeVisible()
  await page.goto('/#/projects')
  await project.locator(':scope > summary').click()
  await project.getByText('Preparation reps', { exact: true }).click()
  await project.getByRole('button', { name: 'Name the step that failed a job' }).click()
  await expect(page.getByRole('heading', { name: 'Name the step that failed a job', exact: true })).toBeVisible()
})

test('a project shows its milestones beside it, marks the finished ones, and opens the next', async ({ page }) => {
  await page.goto('/#/projects')
  await page.evaluate(() =>
    localStorage.setItem(
      'code-reps:profile:default:history:v1',
      JSON.stringify([
        {
          id: 'new',
          repId: 'frontend-visible-items',
          completedAt: '2026-02-02T12:00:00Z',
          plan: '',
          code: 'c',
          explanation: '',
          hintCount: 0,
        },
        {
          id: 'old',
          repId: 'frontend-visible-items',
          completedAt: '2026-01-02T12:00:00Z',
          plan: '',
          code: 'c',
          explanation: '',
          hintCount: 2,
        },
      ]),
    ),
  )
  await page.reload()
  const project = page.getByRole('article', { name: 'A reliable team directory' })
  await expect(project).toContainText('1 of 4 milestones completed')
  const steps = project.getByRole('list', { name: /^Milestones for/ }).getByRole('listitem')
  await expect(steps).toHaveCount(4)
  // The latest attempt speaks for the milestone.
  await expect(steps.first()).toContainText(/Completed Feb 2, 2026 · No hints/)
  await expect(project.getByText('Next', { exact: true })).toHaveCount(1)
  const about = (await project.getByRole('heading', { level: 3 }).boundingBox())!
  expect((await steps.first().boundingBox())!.x).toBeGreaterThan(about.x + 400)
  await page.setViewportSize({ width: 390, height: 844 })
  expect((await steps.first().boundingBox())!.x).toBeLessThan(40)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await steps.filter({ hasText: 'Next' }).getByRole('button').click()
  await expect(page).toHaveURL(/#\/practice\/frontend-view-state$/)
})
