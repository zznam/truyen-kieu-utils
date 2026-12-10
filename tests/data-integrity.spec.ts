import { expect, test } from '@playwright/test'
import { CITATION_KEY } from '../lib/citation-ledger'
import { DIALOGUE_KEY } from '../lib/dialogue-annotation'

for (const [scenario, existing] of [
  ['invalid JSON', '{damaged'],
  ['a newer ledger version', '{"version":2,"unrecognized":"private notes"}'],
  ['a ledger that cannot be read', '{"version":1,"entries":[]}'],
]) {
  test(`a reader can keep working without overwriting ${scenario}`, async ({ page }) => {
    await page.addInitScript(
      ({ key, raw, blocked }) => {
        localStorage.setItem(key, raw)
        if (blocked) {
          const getItem = Storage.prototype.getItem
          Storage.prototype.getItem = function (requested) {
            if (requested === key) throw new Error('Unable to read stored data')
            return getItem.call(this, requested)
          }
        }
      },
      { key: CITATION_KEY, raw: existing, blocked: scenario === 'a ledger that cannot be read' }
    )
    await page.goto('/citations?from=1&to=2')
    for (const title of ['Lần một', 'Lần hai']) {
      await page.getByLabel('Tên trong sổ').fill(title)
      await page.getByRole('button', { name: 'Lưu trích dẫn' }).click()
    }
    for (const title of ['Lần một', 'Lần hai'])
      await expect(page.getByRole('checkbox', { name: title })).toBeVisible()
    expect(await page.evaluate(key => localStorage[key], CITATION_KEY)).toBe(existing)
    await expect(
      page.getByRole('alert').filter({ hasText: 'Bộ nhớ trình duyệt đang gặp lỗi' })
    ).toBeVisible()
  })
}

test('a backup whose selected store disappears refuses a partial download and refreshes the selection', async ({
  page,
}) => {
  await page.addInitScript(
    ([first, second]) => {
      localStorage.setItem(first, JSON.stringify({ version: 1, entries: [] }))
      localStorage.setItem(second, JSON.stringify({ version: 1, projects: [] }))
    },
    [CITATION_KEY, DIALOGUE_KEY]
  )
  await page.goto('/data-center')
  const backup = page.getByRole('region', { name: 'Sao lưu từ trình duyệt' })
  await backup.getByRole('checkbox', { name: 'Sổ trích dẫn', exact: true }).check()
  await backup.getByRole('checkbox', { name: 'Sổ lời thoại', exact: true }).check()
  const downloads: string[] = []
  page.on('download', file => downloads.push(file.suggestedFilename()))
  await page.evaluate(key => localStorage.removeItem(key), DIALOGUE_KEY)
  await backup.getByRole('button', { name: 'Tải bản sao (2)' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Chưa tạo bản sao' })).toContainText(
    'Sổ lời thoại'
  )
  expect(downloads).toEqual([])
  const downloaded = page.waitForEvent('download')
  await backup.getByRole('button', { name: 'Tải bản sao (1)' }).click()
  expect((await downloaded).suggestedFilename()).toContain('sao-luu-kieu-')
})
