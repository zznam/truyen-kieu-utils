import { expect, test } from '@playwright/test'

test('opens a footnote from the reader and returns to its actual edition line', async ({
  page,
}) => {
  await page.goto('/full?line=3')
  await page.locator('#line-3 .verse-text-button').click()
  const dialog = page.getByRole('dialog')
  await dialog.getByText('Chú giải bản 1911').click()
  await dialog.getByRole('link', { name: 'Dòng 3 · chú thích 3' }).click()
  await expect(page.getByRole('heading', { name: 'Chú thích 3', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Xem chú thích gốc' })).toHaveAttribute(
    'href',
    /oldid=206466#cite_note-3$/
  )
  await page.getByRole('link', { name: 'Đọc dòng 3' }).click()
  await expect(page.locator('#line-3')).toHaveClass(/highlighted/)
})

test('searches the historical words and handles unaligned and empty matches', async ({ page }) => {
  await page.goto('/explanations?view=archive')
  const search = page.getByRole('searchbox', { name: 'Từ, cụm từ hoặc số chú thích' })
  await search.fill('be dau')
  await page.getByLabel('Tìm trong').selectOption('verse')
  await expect(page.getByRole('heading', { name: 'Chú thích 3', exact: true })).toBeVisible()
  await search.fill('#2')
  await expect(page.getByText('Chưa có dòng trùng duy nhất', { exact: false }).last()).toBeVisible()
  await page.getByLabel('Đối chiếu bản văn').selectOption('linked')
  await expect(page.getByText('Chưa tìm thấy chú thích phù hợp.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Tải kết quả dạng văn bản' })).toBeDisabled()
  await page.getByRole('button', { name: 'Xóa bộ lọc' }).click()
  await expect(page.getByText('698 chú thích', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Trang sau' }).click()
  await expect(page.getByText('Trang 2 / 59')).toBeVisible()
})

test('downloads the archive and keeps original attribution at mobile width', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/explanations?view=archive&line=15')
  await expect(page.getByRole('heading', { name: 'Dòng 15 · bản trong ứng dụng' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Chú thích 7', exact: true })).toBeVisible()
  await expect(page.getByText('Trương Vĩnh Ký', { exact: false }).last()).toBeVisible()
  expect(await page.locator('body').evaluate(body => body.scrollWidth)).toBeLessThanOrEqual(375)
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải toàn bộ chú giải JSON' }).click()
  expect((await download).suggestedFilename()).toBe('chu-giai-kieu-1911.json')
})

test('reads a curated verse, opens its context and switches to the same historical line', async ({
  page,
}) => {
  await page.goto('/explanations?line=3')
  const passage = page
    .locator('article')
    .filter({ has: page.getByRole('heading', { name: 'Lời mở đầu: tài và mệnh' }) })
  await expect(passage.getByText('Trong đời người', { exact: false })).toBeVisible()
  await expect(passage.getByText('Cách nói gợi hình ảnh biển xanh', { exact: false })).toBeVisible()
  await expect(passage.getByText('Lạ gì bỉ sắc tư phong', { exact: false })).toHaveCount(0)
  await passage.getByRole('button', { name: 'Mở rộng ngữ cảnh' }).click()
  await expect(passage.getByText('Lạ gì bỉ sắc tư phong', { exact: false })).toBeVisible()
  await page.getByRole('checkbox', { name: 'Chỉ hiện đoạn kết thúc ở hoặc trước dòng 3' }).check()
  await expect(passage).toHaveCount(0)
  await page.getByRole('link', { name: 'Chú giải bản 1911' }).click()
  await expect(page.getByRole('heading', { name: 'Chú thích 3', exact: true })).toBeVisible()
})

test('finds a classical allusion and exports its original passage and prose explanation', async ({
  page,
}) => {
  await page.goto('/explanations')
  await page.getByRole('searchbox', { name: 'Tìm từ, điển tích hoặc câu' }).fill('trang chu')
  await page.getByLabel('Xem nội dung').selectOption('allusion')
  await expect(page.getByRole('link', { name: 'hồ điệp · đọc dòng 3203' })).toBeVisible()
  await page.getByRole('link', { name: 'Mở diễn nghĩa đoạn 3203–3215' }).click()
  await expect(page.getByRole('link', { name: 'Đọc kỹ trong Phòng đọc' })).toHaveAttribute(
    'href',
    '/reading-room?from=3203&to=3215'
  )
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải đoạn và diễn nghĩa' }).click()
  expect((await download).suggestedFilename()).toBe('dien-nghia-kieu-3203.txt')
})

test('expanding context respects the chosen line limit', async ({ page }) => {
  await page.goto('/explanations')
  await page.getByRole('textbox', { name: 'Chỉ xem đến dòng' }).fill('4')
  await expect(page.getByText('1 đoạn có diễn nghĩa')).toBeVisible()
  await page.getByRole('button', { name: 'Mở rộng ngữ cảnh' }).click()
  await expect(page.getByText('Lạ gì bỉ sắc tư phong', { exact: false })).toHaveCount(0)
})
