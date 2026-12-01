import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'

const books = 'TY  - BOOK\nTI  - Bản khảo chú\nAU  - Nguyễn An\nET  - Bản in 2\nER  -\n'
const articles = 'TY  - JOUR\nTI  - Đọc thơ Kiều\nAU  - Lê Bình\nN1  - Bút tích riêng\nER  -\n'

test('review a RIS file, select a reference, fix a rejected entry and reopen the imported catalog', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await page.goto('/sources')
  await page.getByText('Nhập thư mục RIS', { exact: true }).click()
  const text = page.getByLabel('Văn bản RIS')
  await page.getByLabel('Đọc tệp RIS').setInputFiles({
    name: 'sach.ris',
    mimeType: 'text/plain',
    buffer: Buffer.from(books + books + articles + 'TY  - BOOK\nTI  - Chưa đóng\n'),
  })
  await expect(page.getByText('Thiếu dòng kết ER.')).toBeVisible()
  await expect(page.getByText('Trùng mục trước trong tệp')).toBeVisible()
  await expect(page.getByText('Trường không đưa vào tủ: N1')).toBeVisible()
  await page.getByRole('button', { name: 'Bỏ chọn hết' }).click()
  await page.getByRole('checkbox', { name: /Đọc thơ Kiều/ }).check()
  await page.getByRole('button', { name: 'Thêm nguồn đã chọn (1)' }).click()
  await expect(page.getByText('1 trong 1 nguồn')).toBeVisible()
  await text.fill(books + articles + 'TY  - BOOK\nTI  - Đã sửa\nER  -')
  await page.getByRole('button', { name: 'Xem trước thư mục' }).click()
  await expect(page.getByRole('checkbox', { name: /Đọc thơ Kiều/ })).toBeDisabled()
  await page.getByRole('button', { name: 'Thêm nguồn đã chọn (2)' }).click()
  await page.reload()
  await expect(page.getByText('3 trong 3 nguồn')).toBeVisible()
  const next = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải thư mục RIS' }).click()
  const exported = await readFile((await (await next).path())!, 'utf8')
  expect(exported.match(/^TY  - /gm)).toHaveLength(3)
  expect(exported).toContain('Bản in 2')
  expect(exported).not.toContain('Bút tích riêng')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})

test('latest pasted bibliography wins over a slow file and imports during memory-only use', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = File.prototype.arrayBuffer
    File.prototype.arrayBuffer = async function () {
      if (this.name === 'slow.ris')
        await new Promise<void>(resolve => {
          window.addEventListener('finish-reading-ris', () => resolve(), { once: true })
        })
      return original.call(this)
    }
    const set = Storage.prototype.setItem
    Storage.prototype.setItem = function (k, v) {
      if (k === 'kieu-bibliography-v1') throw new Error('blocked')
      return set.call(this, k, v)
    }
  })
  await page.goto('/sources')
  await page.getByText('Nhập thư mục RIS', { exact: true }).click()
  await page
    .getByLabel('Đọc tệp RIS')
    .setInputFiles({ name: 'slow.ris', mimeType: 'text/plain', buffer: Buffer.from(books) })
  await page.getByLabel('Văn bản RIS').fill(articles)
  await page.getByRole('button', { name: 'Xem trước thư mục' }).click()
  await page.evaluate(() => window.dispatchEvent(new Event('finish-reading-ris')))
  await page.getByRole('button', { name: 'Thêm nguồn đã chọn (1)' }).click()
  await expect(page.getByRole('heading', { name: 'Đọc thơ Kiều' })).toBeVisible()
  await expect(page.getByRole('alert').filter({ hasText: 'không khả dụng' })).toBeVisible()
  await expect(page.getByLabel('Văn bản RIS')).toHaveValue(articles)
})

test('a rejected replacement preserves pasted corrections, preview and exact checkbox choices', async ({
  page,
}) => {
  await page.goto('/sources')
  await page.getByText('Nhập thư mục RIS', { exact: true }).click()
  const text = page.getByLabel('Văn bản RIS')
  const pasted = books.replace('Bản khảo chú', 'Sách vừa hiệu đính') + articles
  await text.fill(pasted)
  await page.getByRole('button', { name: 'Xem trước thư mục' }).click()
  const book = page.getByRole('checkbox', { name: /Sách vừa hiệu đính/ })
  const article = page.getByRole('checkbox', { name: /Đọc thơ Kiều/ })
  await article.uncheck()
  for (const [file, notice] of [
    [Buffer.alloc(262145), 'Tệp RIS vượt quá 256 KiB.'],
    [Buffer.from([0xff, 0xfe, 0xff]), 'Không đọc được tệp văn bản UTF-8.'],
    [Buffer.from('TY  - BOOK\nTI  - Chưa kết thúc'), 'Đã giữ văn bản và lựa chọn hiện tại.'],
  ] as const) {
    await page
      .getByLabel('Đọc tệp RIS')
      .setInputFiles({ name: 'replacement.ris', mimeType: 'text/plain', buffer: file })
    await expect(page.getByRole('status').filter({ hasText: notice })).toBeVisible()
    await expect(text).toHaveValue(pasted)
    await expect(book).toBeChecked()
    await expect(article).not.toBeChecked()
  }
  await page.getByRole('button', { name: 'Thêm nguồn đã chọn (1)' }).click()
  await expect(page.getByRole('heading', { name: 'Sách vừa hiệu đính' })).toBeVisible()
})
