import { test, expect } from '@playwright/test'

test('prepare a handout, customize its order, and print or download its student and teacher editions', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('link', { name: /Phiếu học Kiều Soạn bài/ }).click()
  await page.getByLabel('Tiêu đề phiếu').fill('Lớp đọc tháng ba')
  await page.getByLabel('Số bài tối đa').fill('3')
  await page.getByRole('button', { name: 'Đọc gần', exact: true }).click()
  await page.getByRole('button', { name: 'Tạo phiếu từ lựa chọn' }).click()
  const paper = page.locator('.classroom-paper')
  await expect(paper.getByRole('heading', { name: 'Lớp đọc tháng ba' })).toBeVisible()
  await expect(paper.getByRole('listitem')).toHaveCount(3)
  await expect(paper.locator('.classroom-answer')).toHaveCount(0)
  await page.getByRole('button', { name: 'Biên tập phiếu' }).click()
  await paper.getByRole('button', { name: 'Đưa xuống' }).first().click()
  await expect(paper.getByRole('listitem').first()).toContainText('Ngắt nhịp')
  await page.getByLabel('Nội dung câu hỏi').fill('Đọc thành tiếng cặp câu.')
  await page.getByLabel('Tiêu chí chấm', { exact: true }).fill('Giữ rõ tiếng cuối mỗi dòng.')
  await page.getByRole('button', { name: 'Thêm vào phiếu' }).click()
  await expect(paper.getByRole('listitem')).toHaveCount(4)
  await expect(paper).not.toContainText('Giữ rõ tiếng')
  await page.getByRole('button', { name: 'Hướng dẫn chấm' }).click()
  await expect(paper).toContainText('Giữ rõ tiếng')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải văn bản' }).click()
  expect((await download).suggestedFilename()).toBe('huong-dan-cham-kieu.txt')
  await page.emulateMedia({ media: 'print' })
  await expect(page.getByRole('button', { name: 'Tạo phiếu từ lựa chọn' })).toBeHidden()
  await expect(paper).toBeVisible()
  await expect(paper.getByRole('link').first()).toBeVisible()
})

test('narrow classroom layout supports empty bookmark pools and a single eligible source', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await page.goto('/classroom')
  await page.getByLabel('Chỉ lấy từ dấu trang của tôi').check()
  await page.getByRole('button', { name: 'Tạo phiếu từ lựa chọn' }).click()
  await expect(page.getByRole('alert').filter({ hasText: 'Hãy chọn' })).toBeVisible()
  await page.getByLabel('Chỉ lấy từ dấu trang của tôi').uncheck()
  await page.getByLabel('Đến dòng').fill('2')
  await page.getByRole('button', { name: 'Tạo phiếu từ lựa chọn' }).click()
  await expect(page.locator('.classroom-paper li')).toHaveCount(1)
  await expect(page.locator('.classroom-paper li')).toContainText('Dòng 1–2')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})
