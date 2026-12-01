import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test('authored positions, clues and public key separation survive sharing and targeted retries', async ({
  page,
  browser,
}) => {
  await page.goto('/cloze?from=1&to=2')
  await expect(page.getByLabel('Dòng kết thúc')).toHaveValue('2')
  await page.getByRole('button', { name: 'Thêm đoạn vào bài' }).click()
  await page.getByRole('button', { name: 'Chữ, tiếng 1, dòng 2', exact: true }).click()
  await page.getByRole('button', { name: 'chữ, tiếng 3, dòng 2', exact: true }).click()
  await page.getByLabel('Gợi ý khi làm bài').selectOption('clue')
  await page.getByLabel('Gợi ý ô 1 · Chữ', { exact: true }).fill('Một tiếng chỉ văn tự')
  await page.getByLabel('Ghi chú riêng của người soạn').fill('Bản ghi riêng')
  await page.reload()
  await expect(page.getByLabel('Ghi chú riêng của người soạn')).toHaveValue('Bản ghi riêng')
  await page.getByLabel('Phiên bản để in').selectOption('key')
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('.cz-print')).toContainText('1. Chữ · dòng 2')
  await expect(page.getByLabel('Ghi chú riêng của người soạn')).toBeHidden()
  await expect(page.locator('.cz-print')).not.toContainText('Bản ghi riêng')
  await page.emulateMedia({ media: 'screen' })
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải bài giao cho người học' }).click()
  const path = (await (await pending).path())!
  expect(await readFile(path, 'utf8')).not.toContain('Bản ghi riêng')
  const recipient = await browser.newPage()
  try {
    await recipient.goto(new URL('/cloze', page.url()).href)
    await recipient.getByLabel('Mở bài tập được giao (.json)').setInputFiles(path)
    await expect(recipient.getByLabel('Đáp án ô 1', { exact: true })).toBeVisible()
    await recipient.getByRole('button', { name: 'Gợi ý ô 1', exact: true }).click()
    await expect(recipient.getByText('Ô 1 · Một tiếng chỉ văn tự')).toBeVisible()
    await recipient.getByLabel('Đáp án ô 1', { exact: true }).fill('chữ')
    await recipient.getByRole('button', { name: 'Chấm bài đã điền' }).click()
    await expect(recipient.getByText('1/2 ô đúng · 1 ô bỏ trống · đã mở 1 gợi ý')).toBeVisible()
    await expect(
      recipient.getByRole('link', { name: 'Đọc dòng 2 trong bản Kiều' })
    ).toHaveAttribute('href', '/full?line=2')
    await recipient.getByRole('button', { name: 'Luyện lại các ô chưa đúng' }).click()
    await expect(recipient.getByLabel('Đáp án ô 1', { exact: true })).toHaveCount(0)
    await expect(recipient.getByLabel('Đáp án ô 2', { exact: true })).toBeVisible()
    await recipient.emulateMedia({ media: 'print' })
    await expect(recipient.locator('.cz-print')).not.toContainText('Đáp án')
    await recipient.emulateMedia({ media: 'screen' })
    recipient.once('dialog', d => d.accept())
    await recipient.getByRole('button', { name: 'Trở về bản soạn' }).click()
    await expect(recipient.getByText('0/6 đoạn · 0/48 ô khuyết')).toBeVisible()
  } finally {
    await recipient.close()
  }
})

test('blocked storage permits private draft backup and invalid import preserves the draft', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const set = Storage.prototype.setItem
    Storage.prototype.setItem = function (key, value) {
      if (key === 'kieu-cloze-author-v1') throw new Error('blocked')
      set.call(this, key, value)
    }
  })
  await page.goto('/cloze')
  await page.getByLabel('Nhan đề bài tập').fill('Bản soạn chưa chọn ô')
  await page.getByText('Bản soạn riêng', { exact: true }).click()
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải bản sao riêng' }).click()
  const path = (await (await pending).path())!
  await page.reload()
  await page.getByLabel('Mở bài tập được giao (.json)').setInputFiles(path)
  await expect(page.getByText('Tệp không hợp lệ cho bản Kiều này.')).toBeVisible()
  await page.getByText('Bản soạn riêng', { exact: true }).click()
  page.once('dialog', d => d.accept())
  await page.getByLabel('Khôi phục bản soạn riêng').setInputFiles(path)
  await expect(page.getByLabel('Nhan đề bài tập')).toHaveValue('Bản soạn chưa chọn ô')
  await expect(page.getByRole('alert').filter({ hasText: 'Bộ nhớ trình duyệt' })).toBeVisible()
})

test('a delayed storage event cannot overwrite a newer clue or teacher note', async ({ page }) => {
  await page.goto('/cloze')
  await page.getByRole('button', { name: 'Thêm đoạn vào bài' }).click()
  await page.getByRole('button', { name: 'Trăm, tiếng 1, dòng 1', exact: true }).click()
  await page.getByLabel('Gợi ý khi làm bài').selectOption('clue')
  const clue = page.getByLabel('Gợi ý ô 1 · Trăm')
  const note = page.getByLabel('Ghi chú riêng của người soạn')
  // Simulate persisted changes before this tab receives their storage event.
  await page.evaluate(() => {
    const k = 'kieu-cloze-author-v1'
    const d = JSON.parse(localStorage.getItem(k)!)
    d.activity.blanks[0].clue = 'Gợi ý đã sửa'
    localStorage.setItem(k, JSON.stringify(d))
  })
  await clue.fill('Ghi đè cũ')
  await expect(clue).toHaveValue('Gợi ý đã sửa')
  await expect(page.getByRole('status').filter({ hasText: 'Nội dung này đã đổi' })).toBeVisible()
  await page.evaluate(() => {
    const k = 'kieu-cloze-author-v1'
    const d = JSON.parse(localStorage.getItem(k)!)
    d.teacherNote = 'Bản ghi mới'
    localStorage.setItem(k, JSON.stringify(d))
  })
  await note.fill('Bản ghi cũ')
  await expect(note).toHaveValue('Bản ghi mới')
  await note.fill('Ghi sau khi đọc')
  await expect(clue).toHaveValue('Gợi ý đã sửa')
  await expect(page.getByText('Nội dung này đã đổi ở thẻ khác.', { exact: false })).toHaveCount(0)
})
