import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
async function create(page: Page) {
  await page.goto('/reading-plan?from=121&to=136')
  await expect(page.getByLabel('Từ dòng', { exact: true })).toHaveValue('121')
  await expect(page.getByLabel('Đến dòng', { exact: true })).toHaveValue('136')
  await page.getByLabel('Tên lịch đọc', { exact: true }).fill('Lịch thử')
  await page.getByLabel('Ngày bắt đầu').fill('2028-02-28')
  await page.getByRole('spinbutton', { name: 'Số dòng mỗi buổi', exact: true }).fill('4')
  await page.getByText('Ngày nghỉ riêng (0)', { exact: true }).click()
  await page.getByLabel('Ngày muốn nghỉ').fill('2028-02-29')
  await page.getByRole('button', { name: 'Thêm ngày nghỉ' }).click()
  await page.getByRole('button', { name: 'Tạo lịch đọc', exact: true }).click()
}
test('a dated plan preserves partial progress and opens the remaining source from both agendas', async ({
  page,
}) => {
  await create(page)
  await page.getByLabel('Tìm buổi chứa dòng').fill('130')
  await page.getByRole('button', { name: /2028-03-02 · Dòng 129–132/ }).click()
  await page.getByLabel('Dòng cuối đã đọc').selectOption('130')
  await page.getByRole('button', { name: 'Lưu vị trí dừng' }).click()
  await expect(page.getByRole('link', { name: 'Đọc từ dòng 131 ↗' })).toHaveAttribute(
    'href',
    '/full?line=131'
  )
  await expect(page.getByRole('link', { name: 'Mở đoạn trong phòng đọc ↗' })).toHaveAttribute(
    'href',
    '/reading-room?from=129&to=132&at=131'
  )
  await page.goto('/reading-plan')
  await page.getByLabel('Hiển thị buổi đọc').selectOption('partial')
  await expect(page.locator('.plan-list li')).toHaveCount(1)
  await page.getByRole('button', { name: 'Lịch theo tháng' }).click()
  await page.getByRole('button', { name: 'Tháng sau', exact: true }).click()
  await page.getByRole('button', { name: '2028-03-02 · Dòng 129–132', exact: true }).click()
  await expect(page.getByLabel('Dòng cuối đã đọc')).toHaveValue('130')
  await page.getByRole('button', { name: 'Hoàn thành buổi đọc' }).click()
  await expect(page.getByText(/Đã đọc xong ngày/)).toBeVisible()
})
test('source handoffs leave existing plans intact; notes stay out of exported calendar and agenda', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 760 })
  await create(page)
  await page.getByText('Ghi chú riêng cho buổi đọc', { exact: true }).click()
  await page.getByLabel('Ghi chú buổi đọc').fill('Lời riêng của bạn đọc')
  await page.getByRole('button', { name: 'Lưu ghi chú' }).click()
  await page.getByText('Xuất lịch đọc', { exact: true }).click()
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải lịch iCalendar' }).click()
  const path = await (await downloadPromise).path()
  const text = await readFile(path!, 'utf8')
  expect(text).toContain('DTSTART;VALUE=DATE:20280228')
  expect(text).not.toContain('Lời riêng')
  await page.goto('/reading-plan?from=3&to=4')
  await expect(page.getByLabel('Từ dòng', { exact: true })).toHaveValue('3')
  await expect(page.getByLabel('Lịch đang mở').locator('option')).toHaveCount(1)
  await page.getByRole('button', { name: 'Đóng biểu mẫu' }).click()
  await expect(page.getByRole('heading', { name: 'Lịch thử', exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})
test('manual changes and recovery previews update only pending calendar slots', async ({
  page,
}) => {
  await create(page)
  await page.getByRole('button', { name: /2028-02-28 · Dòng 121–124/ }).click()
  await page.getByRole('button', { name: 'Hoàn thành buổi đọc' }).click()
  await page.getByRole('button', { name: /2028-03-01 · Dòng 125–128/ }).click()
  await page.getByText('Chuyển buổi sang ngày khác', { exact: true }).click()
  await page.getByLabel('Ngày đọc thay thế').fill('2028-02-29')
  await page.getByRole('button', { name: 'Dời buổi đọc' }).click()
  await expect(page.getByText(/Chọn một ngày đọc khác/)).toBeVisible()
  await page.getByText('Xếp lại lịch chưa đọc xong', { exact: true }).click()
  await page.getByLabel('Xếp lại từ ngày').fill('2028-03-06')
  page.once('dialog', dialog => dialog.accept())
  await page.getByRole('button', { name: 'Áp dụng lịch mới' }).click()
  await expect(page.locator('.plan-list')).toContainText('2028-03-06 · Dòng 125–128')
  await expect(page.locator('.plan-list')).toContainText('2028-02-28 · Dòng 121–124')
})

test('calendar work remains usable in memory when storage is blocked', async ({ page }) => {
  await page.addInitScript(() => {
    const original = Storage.prototype.setItem
    Storage.prototype.setItem = function (key, value) {
      if (key === 'kieu-reading-plans-v1') throw new Error('unavailable')
      return original.call(this, key, value)
    }
  })
  await create(page)
  await expect(page.locator('.read-plan [role="alert"]')).toContainText('trong phiên này')
  await page.getByRole('button', { name: 'Hoàn thành buổi đọc' }).click()
  await expect(page.getByText(/Đã đọc xong ngày/)).toBeVisible()
  await page.getByRole('button', { name: 'Đánh dấu chưa đọc' }).click()
  await expect(page.getByRole('button', { name: 'Hoàn thành buổi đọc' })).toBeVisible()
})

test('different tabs protect an unsaved note while offering the latest saved version', async ({
  page,
  context,
}) => {
  await create(page)
  const other = await context.newPage()
  await other.goto('/reading-plan')
  for (const tab of [page, other])
    await tab.getByText('Ghi chú riêng cho buổi đọc', { exact: true }).click()
  await page.getByLabel('Ghi chú buổi đọc').fill('Bản nháp ở thẻ một')
  await other.getByRole('button', { name: 'Lập thêm lịch' }).click()
  await other.getByLabel('Tên lịch đọc', { exact: true }).fill('Lịch thứ hai')
  await other.getByRole('button', { name: 'Tạo lịch đọc', exact: true }).click()
  await expect(other.getByRole('heading', { name: 'Lịch thứ hai', exact: true })).toBeVisible()
  await expect(page.getByLabel('Lịch đang mở').locator('option')).toHaveCount(2)
  await expect(page.getByRole('heading', { name: 'Lịch thử', exact: true })).toBeVisible()
  await expect(page.getByLabel('Ghi chú buổi đọc')).toHaveValue('Bản nháp ở thẻ một')
  const revisit = await context.newPage()
  await revisit.goto('/reading-plan')
  await expect(revisit.getByRole('heading', { name: 'Lịch thứ hai', exact: true })).toBeVisible()
  await revisit.close()
  await other.getByLabel('Lịch đang mở').selectOption({ label: 'Lịch thử' })
  await other.getByText('Ghi chú riêng cho buổi đọc', { exact: true }).click()
  await other.getByLabel('Ghi chú buổi đọc').fill('Bản đã lưu ở thẻ hai')
  await other.getByRole('button', { name: 'Lưu ghi chú', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Dùng ghi chú mới nhất' })).toBeVisible()
  await expect(page.getByLabel('Ghi chú buổi đọc')).toHaveValue('Bản nháp ở thẻ một')
  await expect(page.getByRole('button', { name: 'Lưu ghi chú', exact: true })).toBeDisabled()
  await page.getByRole('button', { name: 'Dùng ghi chú mới nhất' }).click()
  await expect(page.getByLabel('Ghi chú buổi đọc')).toHaveValue('Bản đã lưu ở thẻ hai')
  await other.getByText('Quản lý lịch đọc', { exact: true }).click()
  other.once('dialog', dialog => dialog.accept())
  await other.getByRole('button', { name: 'Xóa lịch đọc', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Lịch thứ hai', exact: true })).toBeVisible()
  await expect(page.getByLabel('Lịch đang mở').locator('option')).toHaveCount(1)
})
