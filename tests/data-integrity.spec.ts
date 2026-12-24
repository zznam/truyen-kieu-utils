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

test('a valid replacement between selection and download must be reviewed before export', async ({
  page,
}) => {
  const key = 'kieu-library-v1'
  await page.addInitScript(
    key => localStorage.setItem(key, JSON.stringify({ saved: [1], progress: 1, fontSize: 22 })),
    key
  )
  await page.goto('/data-center')
  const backup = page.getByRole('region', { name: 'Sao lưu từ trình duyệt' })
  const check = backup.getByRole('checkbox', { name: 'Dấu trang và cỡ chữ' })
  await check.check()
  await page.evaluate(
    key => localStorage.setItem(key, JSON.stringify({ saved: [129], progress: 321, fontSize: 30 })),
    key
  )
  const files: string[] = []
  page.on('download', file => files.push(file.suggestedFilename()))
  await backup.getByRole('button', { name: 'Tải bản sao (1)' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Chưa tạo bản sao' })).toContainText(
    'Dấu trang và cỡ chữ'
  )
  await expect(check).not.toBeChecked()
  expect(files).toEqual([])
})

test('a refreshed restore discards the full stale selection even if the changed store disappears again', async ({
  page,
}) => {
  await page.goto('/data-center')
  const restore = page.getByRole('region', { name: 'Khôi phục từ tệp' })
  await restore.getByLabel('Chọn bản sao Kiều').setInputFiles({
    name: 'restore.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({
        format: 'kieu-browser-archive',
        version: 1,
        createdAt: new Date().toISOString(),
        entries: [
          { key: CITATION_KEY, value: { version: 1, entries: [] } },
          { key: DIALOGUE_KEY, value: { version: 1, projects: [] } },
        ],
      })
    ),
  })
  await expect(restore.getByRole('button', { name: 'Khôi phục 2 mục đã chọn' })).toBeEnabled()
  await page.evaluate(
    key => localStorage.setItem(key, JSON.stringify({ version: 1, entries: [] })),
    CITATION_KEY
  )
  const refresh = page.getByRole('button', { name: 'Kiểm tra lại', exact: true })
  await refresh.click()
  await expect(restore.getByRole('button', { name: 'Khôi phục 0 mục đã chọn' })).toBeDisabled()
  await page.evaluate(key => localStorage.removeItem(key), CITATION_KEY)
  await refresh.click()
  await expect(restore.getByRole('checkbox', { name: 'Sổ trích dẫn' })).toBeEnabled()
  await expect(restore.getByRole('checkbox', { checked: true })).toHaveCount(0)
  await expect(page.getByRole('status').filter({ hasText: 'Dữ liệu đã đổi' })).toContainText(
    'Sổ trích dẫn'
  )
})
