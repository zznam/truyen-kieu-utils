import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test('build, annotate and read an anthology with a persistent place and private exports', async ({
  page,
}) => {
  await page.goto('/anthologies')
  await page.getByLabel('Tên tuyển tập mới').fill('Bản tuyển mùa xuân')
  await page.getByRole('button', { name: 'Tạo tuyển tập', exact: true }).click()
  const find = page.getByLabel('Tìm câu thơ hoặc số dòng')
  for (const [query, source] of [
    ['2', '1'],
    ['129', '129'],
  ]) {
    await find.fill(query)
    await page.getByRole('button', { name: `Thêm đoạn dòng ${source}`, exact: true }).click()
  }
  const first = page.getByRole('article', { name: 'Đoạn dòng 1', exact: true })
  await first.getByRole('button', { name: 'Biên tập đoạn' }).click()
  await first.getByLabel('Nhan đề đoạn').fill('Khai từ')
  await first.getByLabel('Ghi chú riêng').fill('Ý nghĩ riêng của tôi')
  await first.getByLabel('Nhãn chủ đề').fill('Thời gian')
  await first.getByRole('button', { name: 'Lưu chú giải' }).click()
  await first.getByRole('button', { name: 'Đánh dấu nổi bật dòng 1', exact: true }).click()
  await page.getByLabel('Lọc đoạn').selectOption('starred')
  await expect(page.locator('.anth-entry')).toHaveCount(1)
  await page.getByRole('button', { name: 'Đọc tuyển tập', exact: true }).click()
  await expect(page.locator('.anth-page')).not.toContainText('Ý nghĩ riêng')
  await page.getByRole('button', { name: 'Hiện ghi chú riêng' }).click()
  await expect(page.locator('.anth-page')).toContainText('Ý nghĩ riêng')
  await page.getByRole('button', { name: 'Đoạn tiếp', exact: true }).click()
  await page.reload()
  await page.getByRole('button', { name: 'Đọc tuyển tập', exact: true }).click()
  await expect(page.getByLabel('Mở đoạn trong mục lục')).toHaveValue('129')
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('.anth-print article')).toHaveCount(2)
  await expect(page.locator('.anth-print')).toBeVisible()
  await expect(page.locator('.anth-print')).not.toContainText('Ý nghĩ riêng')
  await page.emulateMedia({ media: 'screen' })
  await page.getByRole('button', { name: 'Về bàn biên tập' }).click()
  await page.getByText('Xuất tuyển tập', { exact: true }).click()
  const downloadEvent = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải bản sao JSON có ghi chú' }).click()
  const download = await downloadEvent
  const path = await download.path()
  const buffer = await readFile(path!)
  await page
    .getByLabel('Tệp tuyển tập JSON')
    .setInputFiles({ name: 'sao-luu.json', mimeType: 'application/json', buffer })
  await expect(page.locator('.anth-spine')).toHaveCount(2)
  await expect(page.locator('.anth-entry').first()).toContainText('Ý nghĩ riêng')
})

test('rejected imports preserve books and blocked storage supports editing on a small screen', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 780 })
  await page.addInitScript(() => {
    const original = Storage.prototype.setItem
    Storage.prototype.setItem = function (key, value) {
      if (key === 'kieu-anthologies-v1') throw new Error('unavailable')
      return original.call(this, key, value)
    }
  })
  await page.goto('/anthologies')
  await page.getByLabel('Tên tuyển tập mới').fill('Một quyển')
  await page.getByRole('button', { name: 'Tạo tuyển tập', exact: true }).click()
  await expect(page.locator('.anthologies [role="alert"]')).toContainText('trong phiên này')
  await page.getByRole('button', { name: 'Thêm đoạn hôm nay' }).click()
  await expect(page.locator('.anth-entry')).toHaveCount(1)
  await page
    .getByLabel('Tệp tuyển tập JSON')
    .setInputFiles({ name: 'hu.json', mimeType: 'application/json', buffer: Buffer.from('{}') })
  await expect(page.locator('.anth-status')).toContainText('không phải bản sao tuyển tập hợp lệ')
  await expect(page.locator('.anth-spine')).toHaveCount(1)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true
  )
})

test('editing different annotation fields in two tabs merges the saved changes', async ({
  page,
  context,
}) => {
  await page.goto('/anthologies')
  await page.getByLabel('Tên tuyển tập mới').fill('Hai bàn biên tập')
  await page.getByRole('button', { name: 'Tạo tuyển tập', exact: true }).click()
  await page.getByRole('button', { name: 'Thêm đoạn hôm nay' }).click()
  await page.getByRole('button', { name: 'Biên tập đoạn' }).click()
  await page.getByLabel('Ghi chú riêng', { exact: true }).fill('Cảm nhận trong cửa sổ đầu')
  const second = await context.newPage()
  await second.goto('/anthologies')
  await second.getByRole('button', { name: 'Biên tập đoạn' }).click()
  await second.getByLabel('Nhãn chủ đề').fill('Chủ đề mới')
  await second.getByRole('button', { name: 'Lưu chú giải' }).click()
  await page.getByRole('button', { name: 'Lưu chú giải' }).click()
  await expect(page.locator('.anth-entry .anth-tag')).toHaveText('Chủ đề mới')
  await expect(second.locator('.anth-entry .anth-note')).toHaveText('Cảm nhận trong cửa sổ đầu')
})
