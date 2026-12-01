import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test('source range opens the scan; intersecting filters feed the statistics and rhyme exercise', async ({
  page,
}) => {
  await page.goto('/prosody?from=1&to=4')
  await expect(page.getByRole('heading', { name: 'Dòng 1', exact: true })).toBeVisible()
  await expect(
    page.getByRole('list', { name: 'Bảng thanh từng tiếng' }).getByRole('listitem')
  ).toHaveCount(6)
  await page.getByRole('tab', { name: 'Tra mẫu thanh' }).click()
  await expect(page.getByLabel('Đến dòng', { exact: true })).toHaveValue('4')
  await page.getByLabel('Mẫu bằng trắc').fill('bbbT??')
  await page.getByText('Điều kiện thanh và vần', { exact: true }).click()
  await page.getByLabel('Thanh ở vị trí đó').selectOption('huyền')
  await page.getByLabel('Vị trí cần tra').fill('5')
  await page.getByLabel('Vần cuối giống tiếng').fill('nhà')
  await page.getByRole('button', { name: 'Tra mẫu', exact: true }).click()
  await expect(page.getByRole('heading', { name: '1 dòng phù hợp' })).toBeVisible()
  await expect(page.getByText('6 tiếng trong 1 dòng đã lọc.')).toBeVisible()
  await page.getByLabel('Vị trí thống kê').selectOption('8')
  await expect(page.getByText('Không có dòng đủ tiếng ở vị trí này.')).toBeVisible()
  await page.getByRole('tab', { name: 'Tự kiểm tra' }).click()
  await page.getByLabel('Dạng bài').selectOption('rhyme')
  await page.getByRole('button', { name: 'Bắt đầu lượt mới' }).click()
  await page.getByRole('button', { name: 'là', exact: true }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Đúng.' })).toBeVisible()
  await page.getByRole('button', { name: 'Xem kết quả' }).click()
  await expect(page.getByRole('heading', { name: 'Kết quả · 1/1' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Dòng 2' })).toHaveAttribute('href', '/full?line=2')
})

test('compares a persistent pinned line, follows the internal rhyme and exports the source scan', async ({
  page,
}) => {
  await page.goto('/prosody')
  await page.getByRole('button', { name: 'Ghim để đối chiếu' }).click()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Bỏ ghim dòng' })).toBeVisible()
  await page.getByRole('button', { name: 'Soi dòng 2', exact: true }).click()
  await expect(page.getByText('Tiếng 6 và 8 · là / nhau · khác thanh bằng.')).toBeVisible()
  const waitDownload = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải phiếu thanh TXT' }).click()
  const path = await (await waitDownload).path()
  const report = await readFile(path!, 'utf8')
  expect(report).toContain('Nguyễn Du, Truyện Kiều (dòng 2')
  expect(report).toContain('nhau / dâu · khác đuôi chữ')
  await page.getByRole('tab', { name: 'Đặt cạnh nhau' }).click()
  await page.getByRole('button', { name: 'Đối chiếu với 1' }).click()
  await expect(page.getByRole('row').filter({ hasText: 'thiếu đối phần' })).toHaveCount(2)
  await expect(page.getByRole('cell', { name: 'khác nhóm', exact: true })).toHaveCount(3)
  await page.getByRole('button', { name: 'Mở dòng 1' }).click()
  await page.getByRole('button', { name: 'Bỏ ghim dòng' }).click()
  await page.getByRole('tab', { name: 'Đặt cạnh nhau' }).click()
  await expect(page.getByRole('heading', { name: 'Bộ ghim (0)' })).toBeVisible()
})

test('a narrow screen can investigate the unsplit line and validate unavailable sources with storage blocked', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 760 })
  await page.addInitScript(() => {
    const get = Storage.prototype.getItem
    const set = Storage.prototype.setItem
    Storage.prototype.getItem = function (key) {
      if (key === 'kieu-prosody-pins-v1') throw new DOMException('Blocked', 'SecurityError')
      return get.call(this, key)
    }
    Storage.prototype.setItem = function (key, value) {
      if (key === 'kieu-prosody-pins-v1') throw new DOMException('Blocked', 'SecurityError')
      return set.call(this, key, value)
    }
  })
  await page.goto('/prosody')
  await expect(page.getByText('Bộ ghim đang dùng bộ nhớ của phiên này.')).toBeVisible()
  await page.getByLabel('Số dòng bản nhập').fill('9999')
  await page.getByRole('button', { name: 'Chọn dòng' }).click()
  await expect(page.getByRole('tabpanel', { name: 'Soi dòng thơ' }).getByRole('alert')).toHaveText(
    'Số dòng này không có trong bản văn.'
  )
  await page.getByRole('tab', { name: 'Tra mẫu thanh' }).click()
  await page.getByRole('combobox', { name: 'Độ dài', exact: true }).selectOption('other')
  await page.getByRole('button', { name: 'Tra mẫu', exact: true }).click()
  await page.getByRole('button', { name: 'Soi dòng 129' }).click()
  await expect(
    page.getByRole('list', { name: 'Bảng thanh từng tiếng' }).getByRole('listitem')
  ).toHaveCount(14)
  await expect(
    page.getByText('Không có hai dòng 6–8 hoặc 8–6 liền kề để đối chiếu ở đây.')
  ).toBeVisible()
  await page.getByRole('button', { name: 'Ghim để đối chiếu' }).click()
  await expect(page.getByRole('button', { name: 'Bỏ ghim dòng' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  await page.getByRole('tab', { name: 'Tự kiểm tra' }).click()
  await page.getByLabel('Dạng bài').selectOption('rhyme')
  await page.getByRole('button', { name: 'Bắt đầu lượt mới' }).click()
  await expect(
    page.getByText('Không có dòng phù hợp cho dạng bài này. Hãy đổi điều kiện tra.')
  ).toBeVisible()
})
