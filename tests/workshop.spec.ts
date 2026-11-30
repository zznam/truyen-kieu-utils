import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test('writer checks meter, revises a saved version and keeps both poems across reloads', async ({
  page,
}) => {
  await page.goto('/workshop')
  await page.getByLabel('Tên bài', { exact: true }).fill('Trăng xưa')
  await page
    .getByRole('textbox', { name: 'Lời thơ', exact: true })
    .fill('Trăng non soi bóng bên nhà\nGió ru')
  await expect(page.getByRole('heading', { name: 'Dòng 2 · 2/8 · thiếu 6 tiếng' })).toBeVisible()
  await page.getByLabel('Chỉ xem dòng lệch số tiếng').check()
  await expect(page.getByRole('heading', { name: 'Dòng 1 · 6/6 · đủ tiếng' })).toHaveCount(0)
  await page.getByText('Các lần sửa (0/5)', { exact: true }).click()
  await page.getByLabel('Tên lần sửa').fill('Bên nhà')
  await page.getByRole('button', { name: 'Ghi lại lời thơ' }).click()
  await page
    .getByRole('textbox', { name: 'Lời thơ', exact: true })
    .fill('Trăng non soi bóng bên nhà\nGió ru con nước hiên nhà đêm nay')
  await expect(page.getByText('1 dòng khác theo vị trí.')).toBeVisible()
  await page.getByRole('button', { name: 'Viết tiếp từ lần sửa này' }).click()
  await expect(page.getByLabel('Tên bài', { exact: true })).toHaveValue('Trăng xưa · Bên nhà')
  await expect(page.getByRole('textbox', { name: 'Lời thơ', exact: true })).toHaveValue(
    'Trăng non soi bóng bên nhà\nGió ru'
  )
  await page.reload()
  await expect(page.getByLabel('Tên bài', { exact: true })).toHaveValue('Trăng xưa · Bên nhà')
  await page.getByLabel('Tìm trong sổ').fill('trang')
  await expect(page.locator('.workshop-drafts > li')).toHaveCount(2)
  await page.getByRole('button', { name: 'Viết tập trung' }).click()
  await expect(page.getByRole('heading', { name: 'Tủ bản thảo' })).toBeHidden()
  await expect(page.getByRole('textbox', { name: 'Lời thơ', exact: true })).toBeVisible()
})

test('exports a clean poem, validates backups and restores local notes', async ({ page }) => {
  await page.goto('/workshop')
  await page.getByLabel('Tên bài', { exact: true }).fill('Mưa về')
  await page
    .getByRole('textbox', { name: 'Lời thơ', exact: true })
    .fill('Mưa rơi trên nhánh hoa vàng')
  await page.getByText('Ý viết và ghi chú', { exact: true }).click()
  await page.getByLabel('Ghi chú riêng').fill('ghi chú bí mật')
  await page.getByText('Đọc bản sạch và xuất bài', { exact: true }).click()
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải bài TXT' }).click()
  const file = await (await downloadPromise).path()
  expect(await readFile(file!, 'utf8')).toBe('Mưa về\n\nMưa rơi trên nhánh hoa vàng')
  await page.getByText('Sao lưu cả sổ', { exact: true }).click()
  const backupPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải sổ JSON' }).click()
  const backup = await (await backupPromise).path()
  await page.getByLabel('Tệp sao lưu sổ viết').setInputFiles({
    name: 'bad.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"version":2}'),
  })
  await expect(page.getByRole('status').filter({ hasText: 'không đúng định dạng' })).toBeVisible()
  await page.getByRole('button', { name: 'Viết bài mới' }).click()
  page.once('dialog', dialog => dialog.accept())
  await page.getByLabel('Tệp sao lưu sổ viết').setInputFiles(backup!)
  await expect(page.getByLabel('Tên bài', { exact: true })).toHaveValue('Mưa về')
  await expect(page.getByLabel('Ghi chú riêng')).toHaveValue('ghi chú bí mật')
})

test('workshop remains editable with blocked storage and links rhyme examples to the edition', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const get = Storage.prototype.getItem
    const set = Storage.prototype.setItem
    Storage.prototype.getItem = function (key: string) {
      if (key === 'kieu-original-verse-v1') throw new DOMException('Unavailable', 'SecurityError')
      return get.call(this, key)
    }
    Storage.prototype.setItem = function (key: string, value: string) {
      if (key === 'kieu-original-verse-v1') throw new DOMException('Unavailable', 'SecurityError')
      set.call(this, key, value)
    }
  })
  await page.goto('/workshop')
  await expect(page.getByRole('alert').filter({ hasText: 'Bộ nhớ trình duyệt' })).toBeVisible()
  await page
    .getByRole('textbox', { name: 'Lời thơ', exact: true })
    .fill('Trăng non soi bóng bên nhà')
  await expect(page.getByText('Dòng 1 · 6/6 · đủ tiếng', { exact: true })).toBeVisible()
  await page.getByText('Tìm tiếng cùng vần trong Kiều', { exact: true }).click()
  await page.getByLabel('Tiếng cần tìm vần').fill('hoa')
  await expect(page.locator('.workshop-lookup li a').first()).toHaveAttribute(
    'href',
    /^\/full\?line=\d+$/
  )
  await page.getByLabel('Vị trí trong câu gốc').selectOption('6')
  await expect(page.locator('.workshop-lookup li a').first()).toHaveAttribute(
    'href',
    /^\/full\?line=\d+$/
  )
  await page.getByRole('button', { name: 'Viết bài mới' }).click()
  await expect(page.locator('.workshop-drafts > li')).toHaveCount(2)
})
