import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import { CITATION_KEY } from '../lib/citation-ledger'

test('takes a reader selection into the citation ledger, checks a copy and exports chosen source text', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await page.goto('/full?line=1')
  await page.locator('#line-1 .verse-text-button').click()
  await page.getByRole('link', { name: 'Lập trích dẫn từ đoạn này' }).click()
  await expect(page).toHaveURL(/\/citations\?from=1&to=2/)
  await expect(page.getByRole('link', { name: 'Mở dòng 1 trong toàn văn' })).toBeVisible()
  await page.getByLabel('Tên trong sổ').fill('Lời mở đầu')
  await page.getByLabel('Nhãn (cách bằng dấu phẩy)').fill('Đề từ')
  await page.getByLabel('Ghi chú riêng').fill('Ghi chú cần giữ riêng')
  await page.getByLabel('Từ dòng').fill('5')
  await page.getByLabel('Đến dòng').fill('6')
  await page.getByRole('button', { name: 'Thêm đoạn' }).click()
  await page.getByRole('button', { name: 'Đưa đoạn 2 lên' }).click()
  await expect(page.getByRole('link', { name: 'Mở dòng 5 trong toàn văn' })).toBeVisible()
  await page.getByText('So từng dòng với bản chép', { exact: true }).click()
  await page.getByLabel('Bản chép cần so').fill('Một bản chép khác')
  await page.getByRole('button', { name: 'So văn bản' }).click()
  await expect(page.getByText('5 dòng khác văn bản.')).toBeVisible()
  await page.getByLabel('Đã tự đối chiếu với nguyên văn').check()
  await page.getByRole('button', { name: 'Lưu trích dẫn' }).click()
  await page.reload()
  await page.getByRole('searchbox', { name: 'Tìm trích dẫn' }).fill('de tu')
  const entry = page.getByRole('checkbox', { name: 'Lời mở đầu' })
  await entry.check()
  await page.getByRole('combobox', { name: 'Định dạng xuất', exact: true }).selectOption('markdown')
  const downloaded = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải trích dẫn' }).click()
  const file = await downloaded
  expect(file.suggestedFilename()).toBe('trich-dan-kieu.md')
  const text = await readFile(await file.path(), 'utf8')
  expect(text).toContain('dòng 5–6; 1–2, bản văn trong ứng dụng')
  expect(text).not.toContain('Ghi chú cần giữ riêng')
  expect(await page.locator('body').evaluate(body => body.scrollWidth)).toBeLessThanOrEqual(320)
})

test('records uncertain speaker assignments, compares two readings, and downloads a role without notes', async ({
  page,
}) => {
  await page.goto('/dialogue?from=1&to=6')
  await page.getByLabel('Tên bản gán lời').fill('Lời đoạn mở')
  await page.getByRole('button', { name: 'Tạo bản gán lời' }).click()
  const cast = page.getByLabel('Tên vai mới')
  for (const name of ['Kiều', 'Vân']) {
    await cast.fill(name)
    await page.getByRole('button', { name: 'Thêm vai' }).click()
  }
  const editor = page
    .locator('section')
    .filter({ has: page.getByRole('heading', { name: 'Gán lượt lời' }) })
    .last()
  await editor.getByLabel('Đến dòng').fill('2')
  await editor
    .getByRole('combobox', { name: 'Vai nói', exact: true })
    .selectOption({ label: 'Kiều' })
  await editor
    .getByRole('combobox', { name: 'Vai nghe', exact: true })
    .selectOption({ label: 'Vân' })
  await editor
    .getByRole('combobox', { name: 'Vai nói theo cách đọc khác', exact: true })
    .selectOption({ label: 'Vân' })
  await editor
    .getByRole('combobox', { name: 'Mức chắc chắn', exact: true })
    .selectOption('Còn tranh luận')
  await editor.getByLabel('Lý do gán lời').fill('Không đưa lời bình riêng vào bản gửi')
  await editor.getByRole('button', { name: 'Lưu lượt lời' }).click()
  await expect(page.getByText('4 dòng chưa gán · 1 lượt cần soát', { exact: false })).toBeVisible()
  await page
    .getByRole('combobox', { name: 'Lọc theo vai nói hoặc nghe', exact: true })
    .selectOption({ label: 'Vân' })
  const downloaded = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải lời theo vai' }).click()
  const file = await downloaded
  const text = await readFile(await file.path(), 'utf8')
  expect(text).toContain('Kiều → Vân')
  expect(text).not.toContain('Không đưa lời bình riêng vào bản gửi')
  await page.getByRole('button', { name: 'Nhân bản cách đọc' }).click()
  await page.getByRole('button', { name: 'Sửa lượt', exact: true }).click()
  await page.getByRole('combobox', { name: 'Vai nói', exact: true }).selectOption({ label: 'Vân' })
  await page.getByRole('button', { name: 'Lưu lượt lời' }).click()
  await page
    .getByRole('combobox', { name: 'Bản dùng để so', exact: true })
    .selectOption({ label: 'Lời đoạn mở' })
  await expect(page.getByText('2 dòng khác nhau về vai nói trong 6 dòng.')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Dòng 2', exact: true })).toHaveAttribute(
    'href',
    '/full?line=2'
  )
})

test('backs up one store, previews a conflict, rechecks a concurrent change and supports undo', async ({
  page,
  context,
}) => {
  await page.goto('/citations?from=1&to=2')
  await page.getByLabel('Tên trong sổ').fill('Trích dẫn để chuyển')
  await page.getByRole('button', { name: 'Lưu trích dẫn' }).click()
  await page.goto('/data-center')
  const backup = page.getByRole('region', { name: 'Sao lưu từ trình duyệt' })
  const restore = page.getByRole('region', { name: 'Khôi phục từ tệp' })
  await backup.getByRole('searchbox', { name: 'Tìm kho dữ liệu' }).fill('trich dan')
  await backup.getByRole('checkbox', { name: 'Sổ trích dẫn', exact: true }).check()
  const downloaded = page.waitForEvent('download')
  await backup.getByRole('button', { name: 'Tải bản sao (1)', exact: true }).click()
  const file = await readFile(await (await downloaded).path())
  const tab = await context.newPage()
  await tab.goto('/citations')
  const key = CITATION_KEY
  await tab.evaluate(
    key => localStorage.setItem(key, JSON.stringify({ version: 1, entries: [] })),
    key
  )
  await restore.getByLabel('Chọn bản sao Kiều').setInputFiles({
    name: 'kiem-tra.json',
    mimeType: 'application/json',
    buffer: file,
  })
  const choice = restore.getByRole('checkbox', { name: 'Sổ trích dẫn' })
  await expect(restore.getByText('Khác dữ liệu hiện có', { exact: false })).toBeVisible()
  await expect(choice).not.toBeChecked()
  await choice.check()
  await tab.evaluate(key => {
    localStorage.setItem(key, '{ "version": 1, "entries": [] }')
  }, key)
  await expect(choice).not.toBeChecked()
  await choice.check()
  await expect(restore.getByRole('button', { name: 'Tải bản trước khi thay' })).toBeVisible()
  page.once('dialog', dialog => dialog.accept())
  await restore.getByRole('button', { name: 'Khôi phục 1 mục đã chọn' }).click()
  await expect(
    page.getByRole('status').filter({ hasText: 'Đã khôi phục 1 mục dữ liệu.' })
  ).toBeVisible()
  await expect(tab.getByRole('checkbox', { name: 'Trích dẫn để chuyển' })).toBeVisible()
  await restore.getByRole('button', { name: 'Hoàn tác lượt khôi phục' }).click()
  await expect(tab.getByRole('checkbox', { name: 'Trích dẫn để chuyển' })).toHaveCount(0)
  expect(await page.evaluate(key => localStorage.getItem(key), key)).toBe(
    '{ "version": 1, "entries": [] }'
  )
  await tab.close()
})
