import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test('compare two phrases, inspect repeated occurrences, zoom and reopen the query', async ({
  page,
}) => {
  await page.goto('/research')
  await page.getByLabel('Cụm A', { exact: true }).fill('chữ')
  await page.getByLabel('Cụm B để đối chiếu').fill('tài')
  await page.getByLabel('Chọn dòng chứa').selectOption('both')
  await page.getByText('Điều kiện tìm', { exact: true }).click()
  await page.getByLabel('Từ dòng', { exact: true }).fill('1')
  await page.getByLabel('Đến dòng', { exact: true }).fill('4')
  await page.getByRole('button', { name: 'Tra trong bản văn' }).click()
  await expect(page.getByRole('heading', { name: '1 dòng tìm thấy' })).toBeVisible()
  const row = page.getByRole('article', { name: 'Dòng 2' })
  await expect(row).toContainText('A × 2 · B × 1')
  await row.getByText('Ngữ cảnh dòng 2').click()
  await expect(row.getByRole('link', { name: 'Đọc đoạn này trong phòng đọc' })).toHaveAttribute(
    'href',
    '/reading-room?from=1&to=4&at=2'
  )
  const csvDownload = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Xuất tất cả kết quả CSV' }).click()
  const csv = await csvDownload
  expect(await readFile((await csv.path())!, 'utf8')).toContain('Nguyễn Du, Truyện Kiều')
  await page.getByRole('tab', { name: 'Từng lượt' }).click()
  await expect(page.getByText('2 lượt khớp.', { exact: true })).toBeVisible()
  await page.getByLabel('Chọn thứ tự bảng').selectOption('right')
  await expect(page.locator('.research-kwic li').first()).toContainText('mệnh')
  await page.getByRole('tab', { name: 'Thống kê' }).click()
  await expect(page.getByRole('tabpanel', { name: 'Thống kê' })).toContainText(
    '1 dòng có cả hai cụm.'
  )
  await page.getByRole('button', { name: '2–2' }).click()
  await expect(page).toHaveURL(/from=2&to=2/)
  await page.reload()
  await expect(page.getByLabel('Cụm A', { exact: true })).toHaveValue('chữ')
  await expect(page.getByRole('heading', { name: '1 dòng tìm thấy' })).toBeVisible()
})

test('mobile evidence notes persist, filter and export with edition references', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 760 })
  await page.goto('/research?a=ng%C6%B0%E1%BB%9Di&from=1&to=1')
  await page.getByRole('button', { name: 'Ghim dòng', exact: true }).click()
  await page.getByRole('tab', { name: 'Sổ dẫn chứng' }).click()
  await page.getByLabel('Ghi chú dòng 1').fill('Suy ngẫm về đời người')
  await page.reload()
  await page.getByRole('tab', { name: 'Sổ dẫn chứng' }).click()
  await expect(page.getByLabel('Ghi chú dòng 1')).toHaveValue('Suy ngẫm về đời người')
  await page.getByLabel('Lọc theo dòng, lời thơ hoặc ghi chú').fill('suy ngam')
  await expect(page.getByRole('link', { name: 'Dòng 1', exact: true })).toBeVisible()
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Xuất toàn bộ sổ TXT' }).click()
  const download = await pending
  const text = await readFile((await download.path())!, 'utf8')
  expect(text).toContain('Nguyễn Du, Truyện Kiều (dòng 1')
  expect(text).toContain('Suy ngẫm về đời người')
  for (const name of ['Từng lượt', 'Thống kê', 'Kết quả']) {
    await page.getByRole('tab', { name, exact: true }).click()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  }
})

test('research shelf stays usable for a session when browser storage is blocked', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('blocked')
      },
    })
  })
  await page.goto('/research?a=ch%E1%BB%AF&from=2&to=2')
  await page.getByRole('button', { name: 'Ghim dòng', exact: true }).click()
  await page.getByRole('tab', { name: 'Sổ dẫn chứng' }).click()
  await expect(page.getByLabel('Ghi chú dòng 2')).toBeVisible()
  await expect(page.getByText(/Sổ dẫn chứng đang được giữ trong phiên này/)).toBeVisible()
})
