import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test('the author can edit repeated words, change lineation, compare variants and send a private-note-free reader file', async ({
  page,
  browser,
}) => {
  await page.goto('/erasure?from=1&to=2')
  await expect(page.getByRole('heading', { name: 'Xưởng thơ lược chữ Kiều' })).toBeVisible()
  await page.getByLabel('Phương án đang sửa').selectOption('B')
  await page.getByRole('button', { name: 'chữ, tiếng 3, dòng 2', exact: true }).click()
  await page.getByRole('button', { name: 'Chữ, tiếng 1, dòng 2', exact: true }).click()
  await page.getByLabel('Cách xuống dòng').selectOption('manual')
  await page.getByLabel('Thao tác trên tiếng').selectOption('breaks')
  await page.getByRole('button', { name: 'Chữ, tiếng 1, dòng 2', exact: true }).click()
  await expect(
    page.getByRole('button', { name: 'Trăm, tiếng 1, dòng 1', exact: true })
  ).toBeDisabled()
  await expect(page.locator('.er-poem')).toContainText('Chữ\nchữ', { useInnerText: true })
  await page.getByRole('button', { name: 'Hoàn tác bản B' }).click()
  await expect(page.locator('.er-poem')).toContainText('Chữ chữ')
  await page.getByRole('button', { name: 'Làm lại bản B' }).click()
  await page.getByLabel('Chế độ đọc').selectOption('compare')
  await expect(page.getByText('Cả hai bản (2)', { exact: true })).toBeVisible()
  await page.getByText('Chỉ bản A (12)', { exact: true }).click()
  await expect(page.getByText('Trăm · dòng 1, tiếng 1', { exact: true })).toBeVisible()
  await page.getByLabel('Nhan đề', { exact: true }).fill('Hai tiếng')
  await page.getByLabel('Người lược chữ').fill('Người chọn')
  await page.getByLabel('Ghi chú riêng').fill('Lời bàn cá nhân')
  await page.getByRole('button', { name: 'Lưu vào sổ' }).click()
  await expect(page.getByText('Đã lưu bài vào sổ riêng.')).toBeVisible()
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('.er-print')).toBeVisible()
  await expect(page.locator('.er-print')).toContainText('Hai tiếng')
  await expect(page.locator('.er-print')).not.toContainText('Lời bàn cá nhân')
  await expect(page.getByLabel('Ghi chú riêng')).toBeHidden()
  await page.emulateMedia({ media: 'screen' })
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải bản đọc JSON' }).click()
  const path = (await (await pending).path())!
  const json = JSON.parse(await readFile(path, 'utf8'))
  expect(json.variant.kept).toEqual(['2:0', '2:2'])
  expect(json).not.toHaveProperty('note')
  expect(json).not.toHaveProperty('A')
  const recipient = await browser.newPage({ viewport: { width: 375, height: 700 } })
  try {
    await recipient.goto(new URL('/erasure', page.url()).href)
    await recipient.getByLabel('Nhan đề', { exact: true }).fill('Bản nháp của người đọc')
    await recipient.getByText('Trao đổi tệp', { exact: true }).click()
    await recipient.getByLabel('Mở tệp bản đọc').setInputFiles(path)
    await expect(recipient.getByRole('heading', { name: 'Bản đọc nhận được' })).toBeVisible()
    await expect(recipient.locator('.er-poem')).toContainText('Lược chữ từ Nguyễn Du')
    await expect(recipient.locator('.er-poem')).not.toContainText('Lời bàn cá nhân')
    await recipient.emulateMedia({ media: 'print' })
    await expect(recipient.locator('.er-print')).toContainText('Người lược chữ: Người chọn')
    await expect(recipient.locator('.er-print')).not.toContainText('Bản nháp của người đọc')
    await recipient.emulateMedia({ media: 'screen' })
    await recipient.getByRole('button', { name: 'Trở về bàn lược chữ' }).click()
    await expect(recipient.getByLabel('Nhan đề', { exact: true })).toHaveValue(
      'Bản nháp của người đọc'
    )
    expect(await recipient.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true
    )
  } finally {
    await recipient.close()
  }
  await page.reload()
  await page.getByRole('button', { name: 'Mở bản đã lưu' }).click()
  await expect(page.getByLabel('Ghi chú riêng')).toHaveValue('Lời bàn cá nhân')
  await page.getByLabel('Phương án đang sửa').selectOption('B')
  await expect(
    page.getByRole('button', { name: 'chữ, tiếng 3, dòng 2', exact: true })
  ).toHaveAttribute('aria-pressed', 'true')
})

test('blocked storage still permits local editing and a validated private project round trip', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const normal = Storage.prototype.setItem
    Storage.prototype.setItem = function (key, value) {
      if (key === 'kieu-erasure-shelf-v1') throw new Error('blocked')
      normal.call(this, key, value)
    }
  })
  await page.goto('/erasure?from=129&to=129')
  await expect(page.getByRole('heading', { name: 'Dòng 129', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Lược cả dòng 129', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Tải bài thơ TXT' })).toBeDisabled()
  await page.getByLabel('Ghi chú riêng').fill('Để dành dòng dài')
  await page.getByRole('button', { name: 'Lưu vào sổ' }).click()
  await expect(
    page.getByRole('alert').filter({ hasText: 'Bộ nhớ trình duyệt không khả dụng' })
  ).toBeVisible()
  await page.getByText('Trao đổi tệp', { exact: true }).click()
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải dự án riêng (cả ghi chú)', exact: true }).click()
  const path = (await (await pending).path())!
  await page.getByLabel('Mở tệp bản đọc').setInputFiles(path)
  await expect(page.getByRole('status').filter({ hasText: 'Không đọc được tệp' })).toBeVisible()
  await expect(page.getByLabel('Ghi chú riêng')).toHaveValue('Để dành dòng dài')
  await page.reload()
  await page.getByText('Trao đổi tệp', { exact: true }).click()
  await page.getByLabel('Khôi phục dự án riêng').setInputFiles(path)
  await expect(page.getByLabel('Ghi chú riêng')).toHaveValue('Để dành dòng dài')
  await expect(page.getByText('Bản này chưa giữ tiếng nào.', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Giữ cả dòng 129', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Tải bài thơ TXT' })).toBeEnabled()
})

test('a delayed shelf update preserves the newer record and permits forking the current draft', async ({
  page,
}) => {
  await page.goto('/erasure')
  await page.getByLabel('Nhan đề', { exact: true }).fill('Bài thứ nhất')
  await page.getByRole('button', { name: 'Lưu vào sổ' }).click()
  await expect(page.getByText('Đã lưu bài vào sổ riêng.')).toBeVisible()
  // Another tab wrote this entry, but its storage event has not reached the editor.
  await page.evaluate(() => {
    const key = 'kieu-erasure-shelf-v1'
    const shelf = JSON.parse(localStorage.getItem(key)!)
    shelf.entries[0].project.note = 'Ghi chú từ thẻ kia'
    localStorage.setItem(key, JSON.stringify(shelf))
  })
  await page.getByLabel('Ghi chú riêng').fill('Bản đang biên tập')
  await page.getByRole('button', { name: 'Lưu vào sổ' }).click()
  await expect(page.getByText('Bản trong sổ đã đổi ở thẻ khác.', { exact: false })).toBeVisible()
  await page.getByRole('button', { name: 'Lưu thành bản khác' }).click()
  await expect(page.getByRole('button', { name: 'Mở bản đã lưu' })).toHaveCount(2)
  const notes = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('kieu-erasure-shelf-v1')!).entries.map(
      (item: { project: { note: string } }) => item.project.note
    )
  )
  expect(notes).toEqual(['Ghi chú từ thẻ kia', 'Bản đang biên tập'])
  await page.getByRole('button', { name: 'Mở bản đã lưu' }).first().click()
  await expect(page.getByLabel('Ghi chú riêng')).toHaveValue('Ghi chú từ thẻ kia')
})
