import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'

async function startMeeting(page: Page) {
  await page.goto('/reading-circle')
  for (const name of ['An', 'Bình']) {
    await page.getByLabel('Tên gọi trong nhóm').fill(name)
    await page.getByRole('button', { name: 'Thêm thành viên' }).click()
  }
  await page.getByLabel('Vai của An').selectOption('reader')
  await page.getByLabel('Từ dòng').fill('129')
  await page.getByLabel('Đến dòng').fill('129')
  await page.getByRole('button', { name: 'Thêm chặng' }).click()
  await page.getByRole('button', { name: 'Bắt đầu buổi đọc' }).click()
}
async function exported(page: Page, name: string) {
  const event = page.waitForEvent('download')
  await page.getByRole('button', { name, exact: true }).click()
  const file = await event
  return readFile((await file.path())!, 'utf8')
}

test('a facilitator can run fair rounds, pause across reload and download distinct meeting records', async ({
  page,
}) => {
  await startMeeting(page)
  await page.getByRole('button', { name: 'Tạm dừng đồng hồ' }).click()
  const paused = await page.getByLabel('Thời gian còn lại').innerText()
  await page.getByRole('button', { name: 'Đã phát biểu' }).click()
  await page.getByRole('button', { name: 'Nhường lượt' }).click()
  await page.getByRole('button', { name: 'Mở vòng tiếp' }).click()
  await expect(page.getByText('Đến lượt Bình', { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('Thời gian còn lại')).toHaveText(paused)
  await expect(page.getByText('Đến lượt Bình', { exact: true })).toBeVisible()
  await page.getByLabel('Ý chung của nhóm').fill('Hẹn đọc lại ở buổi sau')
  await page.getByRole('button', { name: 'Lưu ý chung' }).click()
  await page.getByLabel('Ghi chú riêng của người điều phối').fill('Phần giữ kín của điều phối')
  await page.getByRole('button', { name: 'Lưu ghi chú riêng' }).click()
  await page.getByLabel('Câu hỏi của chặng hiện tại').fill('Đổi cách ngắt nhịp?')
  await page.getByRole('button', { name: 'Hẹn bàn sau' }).click()
  await page.getByRole('checkbox', { name: 'Đã bàn' }).check()
  page.once('dialog', dialog => dialog.accept())
  await page.getByRole('button', { name: 'Kết thúc buổi đọc' }).click()
  const publicText = await exported(page, 'Tải biên bản chung')
  expect(publicText).toContain('Hẹn đọc lại ở buổi sau')
  expect(publicText).toContain('[Đã bàn] Dòng 129')
  expect(publicText).not.toContain('giữ kín')
  expect(publicText).not.toContain('lượt nhường')
  const privateText = await exported(page, 'Tải sổ điều phối riêng')
  expect(privateText).toContain('Phần giữ kín')
  expect(privateText).toContain('Bình · Thành viên')
})

test('the second-screen view follows the host across tabs and exposes only the shared passage', async ({
  page,
  context,
}) => {
  const screen = await context.newPage()
  await screen.goto('/reading-circle/projector')
  await expect(screen.getByText(/Đang chờ người điều phối/)).toBeVisible()
  await page.setViewportSize({ width: 320, height: 780 })
  await startMeeting(page)
  await expect(screen.getByText('Chặng 1/1 · Vòng 1')).toBeVisible()
  await page.getByLabel('Ghi chú riêng của người điều phối').fill('Nội dung kín')
  await page.getByRole('button', { name: 'Lưu ghi chú riêng' }).click()
  await expect(screen.locator('main')).not.toContainText('Nội dung kín')
  await expect(screen.locator('main')).not.toContainText('Bình')
  await page.getByRole('button', { name: 'Trình chiếu cho nhóm' }).click()
  await expect(page.getByRole('heading', { name: 'Sổ điều phối' })).toBeHidden()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Sổ điều phối' })).toBeHidden()
  await page.getByRole('button', { name: 'Rời màn hình chung' }).click()
  await expect(page.getByLabel('Ghi chú riêng của người điều phối')).toHaveValue('Nội dung kín')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  page.once('dialog', dialog => dialog.accept())
  await page.getByRole('button', { name: 'Kết thúc buổi đọc' }).click()
  await expect(screen.getByText('Buổi đọc đã kết thúc.')).toBeVisible()
})

test('a meeting can run and export on the facilitator device when saving is blocked', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const save = Storage.prototype.setItem
    Storage.prototype.setItem = function (key, value) {
      if (key === 'kieu-reading-circle-v1') throw new Error('unavailable')
      return save.call(this, key, value)
    }
  })
  await startMeeting(page)
  await expect(page.locator('.circle-desk [role="alert"]')).toContainText('bộ nhớ')
  await page.getByRole('button', { name: 'Nhường lượt' }).click()
  expect(await exported(page, 'Tải sổ điều phối riêng')).toContain(
    'An · Người đọc thơ · 0 lượt nói, 1 lượt nhường'
  )
})
