import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'
test('a reader builds a sourced chronology, diagnoses a cycle and exports a redacted timeline', async ({
  page,
}) => {
  await page.goto('/narrative-time?from=1&to=3')
  await expect(page.getByRole('textbox', { name: 'Đến dòng' })).toHaveValue('3')
  for (const [i, name] of ['Riêng A', 'Riêng B', 'Riêng C'].entries()) {
    await page.getByRole('textbox', { name: 'Tên sự kiện mới' }).fill(name)
    await page.getByRole('combobox', { name: 'Dòng chứa tín hiệu' }).selectOption(String(i + 1))
    await page.getByRole('button', { name: 'Ghi sự kiện vào trục' }).click()
  }
  await page.getByRole('combobox', { name: 'Thủ pháp thời gian' }).selectOption('memory')
  await page.getByRole('textbox', { name: 'Lý giải riêng về tín hiệu' }).fill('Nháp chưa công bố')
  async function claim(a: number, b: number, order: string) {
    await page
      .getByRole('combobox', { name: 'Sự kiện A', exact: true })
      .selectOption({ index: a - 1 })
    const label = 'Riêng ' + ['A', 'B', 'C'][b - 1] + ' · dòng ' + b
    await page.getByRole('combobox', { name: 'Sự kiện B', exact: true }).selectOption({ label })
    await page
      .getByRole('combobox', { name: 'Sự kiện A so với B trong chuyện' })
      .selectOption(order)
    await page.getByRole('button', { name: 'Ghi nhận định', exact: true }).click()
  }
  await claim(1, 2, 'after')
  await expect(page.getByText(/Thứ tự kể đảo so với thứ tự suy ra/)).toBeVisible()
  await claim(2, 3, 'after')
  await claim(1, 3, 'before')
  await expect(
    page.getByRole('status').filter({ hasText: 'Các nhận định tạo vòng thời gian ở 3 sự kiện' })
  ).toBeVisible()
  await claim(1, 3, 'unknown')
  await expect(page.getByText('Tầng 3', { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByText('Tầng 3', { exact: true })).toBeVisible()
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải trục công khai' }).click()
  const out = await readFile((await (await pending).path())!, 'utf8')
  expect(out).toContain('Nguyễn Du')
  expect(out).toContain('Hồi cố')
  expect(out).not.toContain('Riêng A')
  expect(out).not.toContain('Nháp chưa công bố')
  await page.getByRole('checkbox', { name: 'Kèm tên sự kiện do tôi viết' }).check()
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('.ntime-print')).toBeVisible()
  await expect(page.locator('.ntime-print')).toContainText('Riêng C')
  await expect(page.locator('.ntime-print')).not.toContainText('Nháp chưa công bố')
})
test('private restore previews valid files and rejects stale replacements in a narrow memory-only session', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 })
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('blocked')
      },
    })
  )
  await page.goto('/narrative-time')
  await expect(page.getByText(/Chưa lưu được trên thiết bị/)).toBeVisible()
  await page.getByText('Bản sao trục riêng', { exact: true }).click()
  const file = page.getByLabel('Đọc bản sao trục thời gian')
  async function load(data: unknown) {
    await file.setInputFiles({
      name: 'thoi-gian.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(data)),
    })
  }
  await load({ version: 1 })
  await expect(page.getByText('Tệp quá lớn hoặc dữ liệu trục không hợp lệ.')).toBeVisible()
  const copy = {
    format: 'kieu-narrative-time',
    timeline: { version: 1, title: 'Trục từ bản sao', events: [], claims: [] },
  }
  await load(copy)
  const replace = page.getByRole('button', { name: 'Thay trục hiện tại bằng bản sao này' })
  await expect(replace).toBeEnabled()
  await page.getByRole('textbox', { name: 'Tên trục riêng' }).fill('Thay đổi sau khi xem trước')
  await replace.click()
  await expect(page.getByRole('textbox', { name: 'Tên trục riêng' })).toHaveValue(
    'Thay đổi sau khi xem trước'
  )
  await load(copy)
  await replace.click()
  await expect(page.getByRole('textbox', { name: 'Tên trục riêng' })).toHaveValue('Trục từ bản sao')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
})
