import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test('writer checks an exact excerpt, revises a supported argument and exports a cited manuscript', async ({
  page,
}) => {
  await page.goto('/essay?from=1&to=2')
  await expect(page.getByLabel('Dòng trích đầu', { exact: true })).toHaveValue('1')
  await expect(page.getByText('0/32 đoạn trong bài.', { exact: true })).toBeVisible()
  const fragment = page.getByRole('textbox', { name: 'Chỉ trích cụm nguyên văn' })
  await fragment.fill('Tram nam')
  await expect(page.getByRole('button', { name: 'Giữ dẫn chứng' })).toBeDisabled()
  await fragment.fill('Trăm năm')
  await page.getByRole('button', { name: 'Giữ dẫn chứng' }).click()
  await page.getByRole('button', { name: 'Gắn dòng 1–2 vào luận đoạn' }).click()
  await page
    .getByRole('textbox', { name: 'Luận đề của bài' })
    .fill('Một đời người được nhìn từ khoảng cách thời gian.')
  await page
    .getByRole('textbox', { name: 'Câu nêu luận điểm' })
    .fill('Cụm mở đầu đặt ra độ dài của đời người.')
  await page
    .getByRole('textbox', { name: 'Lý giải luận điểm' })
    .fill('Người kể nhìn lại cả một kiếp sống.')
  await page
    .getByRole('textbox', { name: 'Phân tích dòng 1–2' })
    .fill('Hai tiếng ước lệ mở rộng tầm nhìn.')
  await page.getByText('Biên tập luận đoạn', { exact: true }).click()
  await page.getByRole('textbox', { name: 'Việc cần sửa' }).fill('Ghi chú riêng của người viết')
  await page.getByLabel('Đã soát xong luận đoạn').check()
  await page.reload()
  await page.getByText('Biên tập luận đoạn', { exact: true }).click()
  await expect(page.getByLabel('Đã soát xong luận đoạn')).toBeChecked()
  await page.getByRole('textbox', { name: 'Lý giải luận điểm' }).fill('Bản lý giải đã sửa.')
  await expect(page.getByLabel('Đã soát xong luận đoạn')).not.toBeChecked()
  await page.getByText('Bản đọc và xuất bài', { exact: true }).click()
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải bài văn TXT' }).click()
  const file = await (await pending).path()
  const text = await readFile(file!, 'utf8')
  expect(text).toContain('“Trăm năm” [1]')
  expect(text).toContain('[1] dòng 1–2')
  expect(text).toContain('Nguyễn Du')
  expect(text).not.toContain('Ghi chú riêng')
})

test('a research bookmark can supply evidence with blocked essay storage and an editable file copy', async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      'kieu-research-v1',
      JSON.stringify({ version: 1, items: [{ id: 3, note: 'private shelf note' }] })
    )
    const get = Storage.prototype.getItem
    const set = Storage.prototype.setItem
    Storage.prototype.getItem = function (key) {
      if (key === 'kieu-literary-essays-v1') throw new DOMException('Unavailable', 'SecurityError')
      return get.call(this, key)
    }
    Storage.prototype.setItem = function (key, value) {
      if (key === 'kieu-literary-essays-v1') throw new DOMException('Unavailable', 'SecurityError')
      return set.call(this, key, value)
    }
  })
  await page.goto('/essay')
  await expect(page.getByRole('alert').filter({ hasText: 'Bộ nhớ trình duyệt' })).toBeVisible()
  await page.getByText('Chọn dẫn chứng từ bản Kiều', { exact: true }).click()
  await page.getByLabel('Lấy dòng đã ghim ở bàn tra cứu').selectOption('3')
  await expect(page.getByLabel('Dòng trích cuối')).toHaveValue('3')
  await page.getByRole('button', { name: 'Giữ dẫn chứng' }).click()
  await page.getByText('Tệp bài viết', { exact: true }).click()
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải bài JSON' }).click()
  const file = await (await pending).path()
  const data = await readFile(file!, 'utf8')
  expect(data).not.toContain('private shelf note')
  const invalid = JSON.parse(data)
  invalid.essay.quotes[0].fragment = 'Wrong source'
  await page.getByLabel('Nhập bài từ JSON').setInputFiles({
    name: 'invalid.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(invalid)),
  })
  await expect(page.getByText('Tệp bài viết không hợp lệ.', { exact: true })).toBeVisible()
  await page.getByLabel('Nhập bài từ JSON').setInputFiles(file!)
  await expect(page.getByLabel('Bài đang mở').locator('option')).toHaveCount(2)
  await page.getByRole('textbox', { name: 'Nhan đề bài viết' }).fill('Bài độc lập')
  await page.getByLabel('Bài đang mở').selectOption('first')
  await expect(page.getByRole('textbox', { name: 'Nhan đề bài viết' })).toHaveValue('Bài đọc gần')
})

test('two tabs keep their essay and argument targets while sharing edits and handling deletion', async ({
  page,
  context,
}) => {
  await page.goto('/essay?from=1&to=2')
  const claim = page.getByRole('textbox', { name: 'Câu nêu luận điểm' })
  await claim.fill('Luận điểm ở thẻ A')
  const other = await context.newPage()
  await other.goto('/essay')
  await other.getByRole('button', { name: '2. Giọng điệu và ý nghĩa' }).click()
  await other.getByRole('textbox', { name: 'Nhãn trong dàn ý' }).fill('Đoạn hai đã sửa')
  await other.getByRole('textbox', { name: 'Câu nêu luận điểm' }).fill('Luận điểm ở thẻ B')
  await expect(page.getByRole('button', { name: '2. Đoạn hai đã sửa' })).toBeVisible()
  await expect(claim).toHaveValue('Luận điểm ở thẻ A')
  await claim.fill('Sửa đúng luận đoạn thứ nhất')
  await page.getByRole('button', { name: 'Giữ dẫn chứng' }).click()
  await page.getByRole('button', { name: 'Gắn dòng 1–2 vào luận đoạn' }).click()
  await expect(other.getByRole('textbox', { name: 'Phân tích dòng 1–2' })).toHaveCount(0)

  await other.getByText('Lập dàn ý mới', { exact: true }).click()
  await other.getByLabel('Tên bài mới').fill('Bài thứ hai')
  await other.getByRole('button', { name: 'Tạo bài theo dàn ý' }).click()
  await expect(page.getByLabel('Bài đang mở').locator('option')).toHaveCount(2)
  await expect(page.getByLabel('Bài đang mở')).toHaveValue('first')
  await page.getByRole('textbox', { name: 'Luận đề của bài' }).fill('Chỉ thuộc bài thứ nhất')
  await expect(other.getByRole('textbox', { name: 'Luận đề của bài' })).toHaveValue('')
  await other.getByLabel('Bài đang mở').selectOption('first')
  await expect(other.getByRole('textbox', { name: 'Câu nêu luận điểm' })).toHaveValue(
    'Luận điểm ở thẻ B'
  )
  await other.getByRole('button', { name: '1. Hình ảnh và ngôn từ' }).click()
  await expect(other.getByRole('textbox', { name: 'Câu nêu luận điểm' })).toHaveValue(
    'Sửa đúng luận đoạn thứ nhất'
  )
  await expect(other.getByRole('textbox', { name: 'Phân tích dòng 1–2' })).toBeVisible()

  await claim.focus()
  await other.getByText('Biên tập luận đoạn', { exact: true }).click()
  other.once('dialog', dialog => dialog.accept())
  await other.getByRole('button', { name: 'Xóa luận đoạn' }).click()
  await expect(claim).toHaveValue('Luận điểm ở thẻ B')
  await expect(claim).not.toBeFocused()
  await other.getByText('Tệp bài viết', { exact: true }).click()
  other.once('dialog', dialog => dialog.accept())
  await other.getByRole('button', { name: 'Xóa bài đang mở' }).click()
  await expect(page.getByLabel('Bài đang mở').locator('option')).toHaveCount(1)
  await expect(page.getByRole('textbox', { name: 'Nhan đề bài viết' })).toHaveValue('Bài thứ hai')
})
