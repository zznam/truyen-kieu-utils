import { expect, test } from '@playwright/test'
import { ADVENTURE_STORAGE_KEY, emptyAdventure } from '../lib/gamification'

test('mastery offers only due lines when a restored notebook contains later practice dates', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-01-10T12:00:00Z') })
  const state = emptyAdventure()
  state.readIds = [1, 2]
  state.mastery[1] = { count: 1, lastDate: '2026-01-15' }
  await page.addInitScript(({ key, saved }) => localStorage.setItem(key, saved), {
    key: ADVENTURE_STORAGE_KEY,
    saved: JSON.stringify(state),
  })
  await page.goto('/play/mastery')
  await expect(page.getByRole('heading', { name: '1 dòng đến hẹn ôn' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Ôn 1 dòng đến hẹn' })).toBeEnabled()
})
