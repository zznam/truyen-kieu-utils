import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'

test('opens both explanation sources and keeps unaligned notes outside the source table', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 760 })
  await page.goto('/explanations?note=2')
  await page.getByRole('link', { name: 'Đối chiếu chú thích' }).click()
  await expect(page.getByRole('heading', { name: 'Đối chiếu lời giải' })).toBeVisible()
  const linked = page.getByRole('region', { name: 'Chú thích 1911 từ liên kết' })
  await expect(linked.getByText('Chưa có dòng trùng duy nhất', { exact: false })).toBeVisible()
  await page.getByRole('button', { name: 'Dòng 2', exact: true }).click()
  const line = page.getByRole('region', { name: 'Đọc đối chiếu dòng 2' })
  await expect(line.getByText('Chưa có chú thích 1911 khớp dòng này.')).toBeVisible()
  await page.getByLabel('Nguồn hiện có').selectOption('both')
  await expect(page.getByRole('button', { name: 'Dòng 2', exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Dòng 3', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Chú thích 3', exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Diễn nghĩa hiện đại' }).click()
  await page.getByRole('link', { name: 'Đối chiếu đoạn', exact: true }).first().click()
  await expect(page.getByRole('heading', { name: 'Nguồn theo dòng 1–4' })).toBeVisible()
  await page.getByLabel('Chọn đoạn đã có diễn nghĩa').selectOption('5')
  await page.getByRole('button', { name: 'Xem đoạn' }).click()
  await expect(page.getByRole('heading', { name: 'Nguồn theo dòng 5–8' })).toBeVisible()
  expect(await page.locator('body').evaluate(body => body.scrollWidth)).toBeLessThanOrEqual(320)
})

test('organizes evidence, audits a finding, and exchanges an independent dossier', async ({
  page,
}) => {
  await page.goto('/explanations?view=compare')
  await page.getByRole('button', { name: 'Tạo hồ sơ từ đoạn này' }).click()
  await page.getByLabel('Tên hồ sơ').fill('Dị bản đoạn mở đầu')
  await page.getByRole('button', { name: 'Dòng 2', exact: true }).click()
  const verse = page
    .locator('article')
    .filter({ has: page.getByRole('heading', { name: 'Dòng 2', exact: true }) })
  await verse.getByRole('button', { name: 'Ghim dẫn chứng' }).click()
  await page.getByText('Tra chú thích 1911 chưa khớp dòng', { exact: true }).click()
  await page.getByRole('searchbox', { name: 'Tìm chữ hoặc số chú thích chưa khớp' }).fill('#2')
  const note = page
    .locator('article')
    .filter({ has: page.getByRole('heading', { name: 'Chú thích 2', exact: true }) })
  await note.getByRole('button', { name: 'Ghim dẫn chứng' }).click()
  await page.getByRole('button', { name: 'Dẫn chứng', exact: true }).click()
  await page.getByText('Đối chiếu từ ngữ', { exact: true }).click()
  await expect(page.getByText('mệnh', { exact: true })).toBeVisible()
  await expect(page.getByText('mạng', { exact: true })).toBeVisible()

  const pin = page
    .getByRole('listitem')
    .filter({ has: page.getByRole('heading', { name: 'Chú thích 2', exact: true }) })
  await pin.getByLabel('Vai trò dẫn chứng').selectOption('question')
  await pin.getByLabel('Ghi chú riêng').fill('Nội dung chỉ có trong bản sao')
  await pin.getByRole('button', { name: 'Đưa Chú thích 2 lên' }).click()
  await page.getByRole('button', { name: 'Nhận định', exact: true }).click()
  await page.getByRole('button', { name: 'Thêm nhận định' }).click()
  await page.getByLabel('Nội dung nhận định').fill('Cách viết thay đổi giữa hai bản.')
  await page.getByLabel('Mức độ kiểm chứng').selectOption('contested')
  await expect(page.getByText('1 nhận định chưa dẫn nguồn')).toBeVisible()
  await page.getByRole('checkbox', { name: 'Chú thích 2 · Gợi nghi vấn' }).check()
  await expect(page.getByText('0 nhận định chưa dẫn nguồn')).toBeVisible()
  await expect(page.getByText('1 chú thích chưa khớp dòng', { exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'Xuất hồ sơ', exact: true }).click()
  await page.getByRole('checkbox', { name: 'Đưa nhận định của tôi vào báo cáo' }).check()
  const reportDownload = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải báo cáo văn bản' }).click()
  const report = await readFile(await (await reportDownload).path(), 'utf8')
  expect(report).toContain('Cách viết thay đổi giữa hai bản. [1]')
  expect(report).toContain('Trương Vĩnh Ký')
  expect(report).not.toContain('Nội dung chỉ có trong bản sao')

  const backupDownload = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải bản sao riêng JSON' }).click()
  const backup = await readFile(await (await backupDownload).path())
  expect(backup.toString()).toContain('Nội dung chỉ có trong bản sao')
  await page.getByRole('button', { name: 'Nhân bản hồ sơ' }).click()
  await expect(page.getByLabel('Tên hồ sơ')).toHaveValue('Dị bản đoạn mở đầu · bản sao')
  await page.getByLabel('Mở bản sao hồ sơ JSON').setInputFiles({
    name: 'ho-so.json',
    mimeType: 'application/json',
    buffer: backup,
  })
  await expect(
    page.getByText('Dị bản đoạn mở đầu · dòng 1–6 · 2 dẫn chứng · 1 nhận định')
  ).toBeVisible()
  await page.getByRole('button', { name: 'Nhập thành hồ sơ riêng' }).click()
  await expect(page.getByLabel('Mở hồ sơ').locator('option')).toHaveCount(4)
  await page.reload()
  await expect(page.getByLabel('Tên hồ sơ')).toHaveValue('Dị bản đoạn mở đầu')
  await page.getByRole('button', { name: 'Nhận định', exact: true }).click()
  await expect(page.getByRole('checkbox', { name: 'Chú thích 2 · Gợi nghi vấn' })).toBeChecked()
})

test('opens a shared range without selecting a private dossier and rejects corrupt imports', async ({
  page,
}) => {
  await page.goto('/explanations?view=compare')
  await page.getByRole('button', { name: 'Tạo hồ sơ từ đoạn này' }).click()
  await page.getByLabel('Tên hồ sơ').fill('Hồ sơ riêng')
  await page.goto('/explanations?view=compare&from=15&to=18')
  await expect(page.getByRole('heading', { name: 'Nguồn theo dòng 15–18' })).toBeVisible()
  await expect(page.getByLabel('Mở hồ sơ')).toHaveValue('')
  await expect(page.getByLabel('Tên hồ sơ')).toHaveCount(0)
  await page.getByLabel('Mở bản sao hồ sơ JSON').setInputFiles({
    name: 'hong.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"version": 1}'),
  })
  await expect(page.getByText('Tệp hồ sơ không hợp lệ.')).toBeVisible()
  await expect(page.getByLabel('Mở hồ sơ').locator('option')).toHaveCount(2)
})
