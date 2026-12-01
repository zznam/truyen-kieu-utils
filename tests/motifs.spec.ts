import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'
test('a reader grounds two distinct occurrences, relates them, and shares an attributed public trail', async ({
  page,
  browser,
}) => {
  await page.goto('/motifs?from=1&to=2')
  await page.getByRole('textbox', { name: 'Tên mô-típ mới' }).fill('Câu chuyện riêng')
  await page.getByRole('button', { name: 'Lập hồ sơ mô-típ' }).click()
  await expect(page.getByRole('textbox', { name: 'Cuối đoạn' })).toHaveValue('2')
  await page.getByRole('combobox', { name: 'Dòng có dấu' }).selectOption('2')
  await page.getByRole('button', { name: 'Giữ dấu vào hồ sơ' }).click()
  await page.getByRole('textbox', { name: 'Dạng xuất hiện' }).fill('Dạng riêng tư')
  await page.getByRole('textbox', { name: 'Cách hiểu riêng' }).fill('Nhận xét chưa công bố')
  await page.getByRole('combobox', { name: 'Chức năng tự sự' }).selectOption('signal')
  await page.getByRole('combobox', { name: 'Từ tiếng', exact: true }).selectOption('2')
  await page.getByRole('button', { name: 'Giữ dấu vào hồ sơ' }).click()
  await page.getByRole('combobox', { name: 'Kiểu liên hệ' }).selectOption('contrast')
  await page.getByRole('button', { name: 'Nối hai dấu' }).click()
  await page.getByRole('textbox', { name: 'Lý giải riêng cho liên hệ' }).fill('Bút ký riêng')
  await page.reload()
  await expect(page.getByRole('textbox', { name: 'Lý giải riêng cho liên hệ' })).toHaveValue(
    'Bút ký riêng'
  )
  await page.getByRole('combobox', { name: 'Lọc chức năng' }).selectOption('signal')
  await expect(page.getByText('1/2 dấu · 1 dòng có dấu · 2 dòng văn cảnh phân biệt')).toBeVisible()
  await page.getByRole('combobox', { name: 'Lọc chức năng' }).selectOption('')
  await page.getByText('Chia sẻ đường mô-típ', { exact: true }).click()
  const route = await page.getByRole('link', { name: 'Mở bản chia sẻ' }).getAttribute('href')
  expect(route).toContain('arcs=0.1.c')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải đường dẫn chứng' }).click()
  const body = await readFile((await (await download).path())!, 'utf8')
  expect(body).toContain('Nguyễn Du')
  expect(body).toContain('Tương phản → dấu 2')
  const context = await browser.newContext()
  try {
    const reader = await context.newPage()
    await reader.goto(new URL(route!, page.url()).href)
    await expect(reader.getByRole('heading', { name: 'Đường mô-típ được chia sẻ' })).toBeVisible()
    await expect(reader.getByRole('link', { name: 'Dòng 2, tiếng 3–3' })).toBeVisible()
    for (const text of [
      'Câu chuyện riêng',
      'Dạng riêng tư',
      'Nhận xét chưa công bố',
      'Bút ký riêng',
    ]) {
      expect(body).not.toContain(text)
      await expect(reader.locator('main')).not.toContainText(text)
    }
    await reader.getByRole('link', { name: 'Tương phản → dấu 2' }).click()
    await expect(reader).toHaveURL(/#stop-2$/)
    await reader.goto(new URL('/motifs?trail=1.2.2.0.999', page.url()).href)
    await expect(
      reader.getByRole('status').filter({ hasText: 'Đường dẫn không hợp lệ' })
    ).toBeVisible()
  } finally {
    await context.close()
  }
})
test('a mobile session with storage blocked imports a valid private dossier without overwriting the current one', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('unavailable')
      },
    })
  )
  await page.goto('/motifs')
  await expect(page.getByText(/Chưa lưu được vào thiết bị/)).toBeVisible()
  await page.getByRole('textbox', { name: 'Tên mô-típ mới' }).fill('Hồ sơ cũ')
  await page.getByRole('button', { name: 'Lập hồ sơ mô-típ' }).click()
  await page.getByText('Bản sao hồ sơ riêng', { exact: true }).click()
  const upload = page.getByLabel('Đọc bản sao mô-típ')
  const m = { id: 'm', name: 'Dấu nước', question: 'Câu hỏi cũ', sightings: [], links: [] }
  async function load(data: unknown) {
    await upload.setInputFiles({
      name: 'dau.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(data)),
    })
  }
  await load({ format: 'bad' })
  await expect(page.getByText('Bản sao quá lớn hoặc không hợp lệ.')).toBeVisible()
  await load({ format: 'kieu-motif-notebook', version: 1, motif: m })
  await expect(page.getByRole('combobox', { name: 'Hồ sơ đang mở' }).locator('option')).toHaveCount(
    1
  )
  await page.getByRole('button', { name: 'Nhập thành hồ sơ mới' }).click()
  await expect(page.getByRole('combobox', { name: 'Hồ sơ đang mở' }).locator('option')).toHaveCount(
    2
  )
  await expect(page.getByRole('textbox', { name: 'Câu hỏi theo dõi' })).toHaveValue('Câu hỏi cũ')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
})
