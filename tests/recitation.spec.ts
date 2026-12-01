import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test('role assignment, breath cues and performance notes survive reload and open on the prompter', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 760 })
  await page.goto('/recitation')
  await page.getByRole('button', { name: 'Chia vai xen kẽ A/B' }).click()
  await page.locator('summary').filter({ hasText: 'Dòng 2 · Giọng B' }).click()
  await page.getByLabel('Chỉ dẫn dòng 2').fill('Thả chậm chữ cuối')
  await page.getByLabel('Lấy hơi dòng 2').selectOption('4')
  await page.reload()
  await page.getByLabel('Phần biểu diễn').selectOption('b')
  await page.getByLabel('Đếm ngược trước khi đọc').selectOption('0')
  await page.getByRole('button', { name: 'Bắt đầu tập' }).click()
  await expect(page.getByText('Thả chậm chữ cuối')).toBeVisible()
  await expect(page.locator('.rec-breath')).toBeVisible()
  await page.getByLabel('Lật gương cho máy nhắc').check()
  await expect(page.locator('.rec-mirror')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  await page.getByRole('button', { name: 'Dòng khó trong lượt này' }).click()
  await page.getByRole('button', { name: 'Đọc lại từ đầu dòng' }).click()
  await page.getByRole('button', { name: 'Xong dòng cuối' }).click()
  await expect(page.getByRole('heading', { name: 'Báo cáo buổi tập' })).toBeVisible()
  await expect(page.locator('.rec-splits')).toContainText('1 lần đọc lại')
  await page.getByRole('button', { name: 'Tập lại dòng khó hoặc dở dang' }).click()
  await expect(page.locator('.rec-stage-info')).toContainText('Dòng 2')
})
test('the automatic schedule pauses during count-in, resumes and saves an attributed report once', async ({
  page,
}) => {
  await page.clock.install()
  await page.goto('/recitation')
  await page.getByRole('combobox', { name: 'Chuyển dòng', exact: true }).selectOption('auto')
  await page.getByLabel('Đếm ngược trước khi đọc').selectOption('10')
  await page.getByRole('button', { name: 'Bắt đầu tập' }).click()
  await expect(page.getByRole('heading', { name: 'Chuẩn bị' })).toBeVisible()
  await page.getByRole('button', { name: 'Tạm dừng', exact: true }).click()
  const countdown = await page.locator('.rec-count').textContent()
  await page.clock.runFor(12000)
  await expect(page.locator('.rec-count')).toHaveText(countdown!)
  await page.getByRole('button', { name: 'Tiếp tục tập' }).click()
  await page.clock.runFor(17200)
  await expect(page.getByRole('heading', { name: 'Báo cáo buổi tập' })).toBeVisible()
  await expect(page.locator('.rec-stats')).toContainText('2 / 2 lượt dòng')
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Xuất báo cáo TXT' }).click()
  const file = await pending
  expect(await readFile((await file.path())!, 'utf8')).toContain('Nguyễn Du, Truyện Kiều (dòng 2')
  await page.reload()
  const saved = page.locator('.rec-history li')
  await expect(saved).toHaveCount(1)
  await saved.getByRole('button').click()
  await expect(page.locator('.rec-report')).toContainText('2 / 2 lượt dòng')
})
test('oversize cue additions leave the existing script intact and missing roles cannot start a run', async ({
  page,
}) => {
  await page.goto('/recitation')
  await page.getByLabel('Từ dòng', { exact: true }).fill('3')
  await page.getByLabel('Đến dòng', { exact: true }).fill('25')
  await page.getByRole('button', { name: 'Thêm đoạn' }).click()
  await expect(page.locator('.rec-sheet [role="status"]')).toContainText('tối đa 24 dòng')
  await expect(page.locator('.rec-cues li')).toHaveCount(2)
  await page.getByLabel('Phần biểu diễn').selectOption('b')
  await expect(page.getByRole('button', { name: 'Bắt đầu tập' })).toBeDisabled()
})
