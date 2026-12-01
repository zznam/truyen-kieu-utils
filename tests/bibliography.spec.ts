import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test('source cataloging, passage slips, editions and filtered RIS survive a reload', async ({
  page,
}) => {
  await page.goto('/sources?from=1&to=2')
  await page.getByRole('button', { name: 'Thêm nguồn tham khảo' }).click()
  await page.getByLabel('Nhan đề', { exact: true }).fill('Bài đọc Kiều')
  await page.getByLabel('Tác giả hoặc cơ quan').fill('Đỗ An')
  await page.getByLabel('Năm xuất bản').fill('1999')
  await page.getByLabel('Ấn bản', { exact: true }).fill('Bản đầu')
  await page.getByRole('button', { name: 'Lưu thông tin nguồn' }).click()
  await expect(page.getByLabel('Từ dòng', { exact: true })).toHaveValue('1')
  await expect(page.getByText('0/12 phiếu đã lưu')).toBeVisible()
  await page.getByLabel('Trang, mục hoặc đoạn trong nguồn').fill('tr. 21')
  await page.getByLabel('Lời trích từ tài liệu').fill('Bàn về chữ tài')
  await page.getByRole('button', { name: 'Lưu phiếu trích' }).click()
  await page.getByLabel('Căn cứ đánh giá').fill('Nhận xét chưa công bố')
  await page.reload()
  await expect(page.getByLabel('Căn cứ đánh giá')).toHaveValue('Nhận xét chưa công bố')
  await expect(page.getByRole('link', { name: 'Dùng đoạn Kiều trong bài văn' })).toHaveAttribute(
    'href',
    '/essay?from=1&to=2'
  )
  const pendingSlip = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải phiếu có dẫn nguồn' }).click()
  const slip = await readFile((await (await pendingSlip).path())!, 'utf8')
  expect(slip).toContain('(Đỗ An, 1999, tr. 21)')
  expect(slip).toContain('Nguyễn Du')
  expect(slip).not.toContain('Nhận xét chưa công bố')
  await page.getByRole('button', { name: 'Lập ấn bản khác' }).click()
  await page.getByLabel('Năm xuất bản').fill('2001')
  await page.getByLabel('Ấn bản', { exact: true }).fill('Tái bản')
  await page.getByRole('button', { name: 'Lưu thông tin nguồn' }).click()
  await page.getByLabel('Nguồn để so sánh').selectOption({ index: 1 })
  await page.getByLabel('Chỉ xem điểm khác nhau').check()
  await expect(page.getByRole('cell', { name: '1999' })).toBeVisible()
  await expect(page.getByRole('rowheader', { name: 'Nhan đề' })).toHaveCount(0)
  await page.getByLabel('Tìm trong tủ sách').fill('ban dau')
  const pendingRis = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải thư mục RIS' }).click()
  const ris = await readFile((await (await pendingRis).path())!, 'utf8')
  expect(ris).toContain('ET  - Bản đầu')
  expect(ris).not.toContain('Tái bản')
})

test('blocked storage still permits validated bibliography backup and recovery', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const set = Storage.prototype.setItem
    Storage.prototype.setItem = function (key, value) {
      if (key === 'kieu-bibliography-v1') throw new DOMException('Blocked', 'SecurityError')
      set.call(this, key, value)
    }
  })
  await page.goto('/sources')
  await page.getByRole('button', { name: 'Thêm nguồn tham khảo' }).click()
  await page.getByLabel('Nhan đề', { exact: true }).fill('Nguồn ngoại tuyến')
  await page.getByRole('button', { name: 'Lưu thông tin nguồn' }).click()
  await expect(page.getByText('Bộ nhớ trình duyệt không khả dụng.', { exact: false })).toBeVisible()
  await page.getByText('Sao lưu và khôi phục', { exact: true }).click()
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải bản sao JSON' }).click()
  const path = (await (await pending).path())!
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Chưa có nguồn tham khảo' })).toBeVisible()
  await page.getByText('Sao lưu và khôi phục', { exact: true }).click()
  await page.getByLabel('Ghép bản sao JSON').setInputFiles({
    name: 'bad.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"version":1,"sources":[{}]}'),
  })
  await expect(page.getByText('Tệp sao lưu không hợp lệ.')).toBeVisible()
  await page.getByLabel('Ghép bản sao JSON').setInputFiles(path)
  await expect(page.getByRole('heading', { name: 'Nguồn ngoại tuyến' })).toBeVisible()
  await page.getByLabel('Ghép bản sao JSON').setInputFiles(path)
  await expect(page.getByText('1 trong 1 nguồn')).toBeVisible()
})

test('opening the catalog editor preserves slip drafts and concurrent edits to different fields', async ({
  page,
  context,
}) => {
  await page.goto('/sources')
  await page.getByRole('button', { name: 'Thêm nguồn tham khảo' }).click()
  await page.getByLabel('Nhan đề', { exact: true }).fill('Tài liệu')
  await page.getByRole('button', { name: 'Lưu thông tin nguồn' }).click()
  await page.getByLabel('Lời trích từ tài liệu').fill('Trích dẫn đang ghi')
  await page.getByRole('button', { name: 'Sửa thông tin nguồn' }).click()
  await page.getByLabel('Tác giả hoặc cơ quan').fill('Tác giả thứ nhất')
  const other = await context.newPage()
  await other.goto('/sources')
  await other.getByRole('button', { name: 'Sửa thông tin nguồn' }).click()
  await other.getByLabel('Năm xuất bản').fill('2003')
  await other.getByRole('button', { name: 'Lưu thông tin nguồn' }).click()
  await page.getByRole('button', { name: 'Lưu thông tin nguồn' }).click()
  await expect(page.getByLabel('Lời trích từ tài liệu')).toHaveValue('Trích dẫn đang ghi')
  await expect(page.getByText('Tác giả thứ nhất. (2003). Tài liệu', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Sửa thông tin nguồn' }).click()
  await page.getByLabel('Nhan đề', { exact: true }).fill('Bản nháp ở thẻ một')
  await other.getByRole('button', { name: 'Sửa thông tin nguồn' }).click()
  await other.getByLabel('Nhan đề', { exact: true }).fill('Nhan đề đã sửa')
  await other.getByRole('button', { name: 'Lưu thông tin nguồn' }).click()
  await page.getByRole('button', { name: 'Lưu thông tin nguồn' }).click()
  await expect(page.getByText('Chưa lưu được.', { exact: false })).toBeVisible()
  await expect(page.getByLabel('Nhan đề', { exact: true })).toHaveValue('Bản nháp ở thẻ một')
  await page.getByRole('button', { name: 'Hủy', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Nhan đề đã sửa' })).toBeVisible()
})
