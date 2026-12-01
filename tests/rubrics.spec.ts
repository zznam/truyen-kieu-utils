import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test('an educator scores a frozen rubric, moderates and prints learner-only feedback', async ({
  page,
}) => {
  await page.goto('/rubrics?from=1&to=2')
  await page.getByText('2. Dẫn chứng · trọng số 1', { exact: true }).click()
  await page.getByRole('combobox', { name: /^Trọng số 2(?:\s|$)/ }).selectOption('2')
  await page.getByLabel('Mã mẫu mới').fill('M03')
  await page.getByRole('button', { name: 'Tạo mẫu ẩn danh' }).click()
  await page.getByRole('combobox', { name: /^Trọng số 2(?:\s|$)/ }).selectOption('5')
  await page.getByLabel('Trích bài làm ẩn danh').fill('Một nhận định đang chấm.')
  await page.getByLabel('Chọn mức cho Lượt A · Diễn giải').selectOption('0')
  await expect(page.getByLabel('Trích bài làm ẩn danh')).toHaveAttribute('readonly', '')
  await page.getByLabel('Chọn mức cho Lượt A · Dẫn chứng').selectOption('3')
  await expect(page.getByText('2/2 tiêu chí đã chấm · 6/9 điểm có trọng số (67%)')).toBeVisible()
  await page.getByLabel('Nhận xét cho người học · Dẫn chứng').fill('Đã chọn được từ khóa.')
  await page.getByText('Đối chiếu bản Kiều', { exact: true }).last().click()
  await expect(page.getByLabel('Dòng đầu dẫn chứng').last()).toHaveValue('1')
  await page.getByRole('button', { name: 'Gắn dẫn chứng' }).last().click()
  await expect(page.getByRole('link', { name: 'Dòng 1–2' })).toHaveAttribute(
    'href',
    '/reading-room?from=1&to=2'
  )
  await page.getByLabel('Ghi chú riêng của giáo viên').fill('Điều cần họp riêng')
  await page.getByLabel('Phiên đánh giá').selectOption('b')
  await page.getByLabel('Chọn mức cho Lượt B · Diễn giải').selectOption('2')
  await page.getByLabel('Chọn mức cho Lượt B · Dẫn chứng').selectOption('3')
  await page.getByLabel('Phiên đánh giá').selectOption('agreed')
  await page.getByLabel('Chỉ hiện tiêu chí lệch mức').check()
  await page.getByLabel('Mức thống nhất · Diễn giải').selectOption('1')
  await expect(page.getByText('2/2 tiêu chí đã chấm · 7/9 điểm có trọng số (78%)')).toBeVisible()
  await page.getByLabel('Nội dung xuất').selectOption('report')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải bản đang xem' }).click()
  const report = await readFile((await (await download).path())!, 'utf8')
  expect(report).toContain('Đã chọn được từ khóa.')
  expect(report).toContain('Nguyễn Du')
  expect(report).not.toContain('Điều cần họp riêng')
  await page.emulateMedia({ media: 'print' })
  await expect(page.getByLabel('Ghi chú riêng của giáo viên')).toBeHidden()
  await expect(page.getByLabel('Bản xem trước')).toContainText('7/9')
  await page.emulateMedia({ media: 'screen' })
  await page.reload()
  await page.getByLabel('Phiên đánh giá').selectOption('agreed')
  await expect(page.getByLabel('Mức thống nhất · Diễn giải')).toHaveValue('1')
})

test('blocked storage supports creating a private backup and recovering a second copy', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const set = Storage.prototype.setItem
    Storage.prototype.setItem = function (key, v) {
      if (key === 'kieu-reading-rubrics-v1') throw new Error('blocked')
      set.call(this, key, v)
    }
  })
  await page.goto('/rubrics')
  await page.getByLabel('Mã mẫu mới').fill('M08')
  await page.getByRole('button', { name: 'Tạo mẫu ẩn danh' }).click()
  await expect(page.getByText('Bộ nhớ trình duyệt không khả dụng.', { exact: false })).toBeVisible()
  await page.getByLabel('Ghi chú riêng của giáo viên').fill('Cần xem lại')
  await page.getByText('Quản lý bảng và bản sao', { exact: true }).click()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải bảng riêng JSON' }).click()
  const path = (await (await download).path())!
  await page.reload()
  await page.getByText('Quản lý bảng và bản sao', { exact: true }).click()
  await page.getByLabel('Nhập bảng riêng JSON').setInputFiles({
    name: 'bad.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"format":"bad"}'),
  })
  await expect(page.getByText('Tệp bảng tiêu chí không hợp lệ.')).toBeVisible()
  await page.getByLabel('Nhập bảng riêng JSON').setInputFiles(path)
  await expect(page.getByLabel('Ghi chú riêng của giáo viên')).toHaveValue('Cần xem lại')
  await expect(page.getByLabel('Bảng đang mở').locator('option')).toHaveCount(2)
})
