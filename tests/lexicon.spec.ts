import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test('a reader distinguishes attested forms, assigns precise citations, and exports a reviewed glossary', async ({
  page,
}) => {
  await page.goto('/lexicon?from=1&to=2')
  await expect(page.getByText('Đoạn từ phòng đọc · dòng 1–2')).toBeVisible()
  await page.getByLabel('Dòng để chọn tiếng').selectOption('2')
  await page.getByRole('button', { name: 'tài', exact: true }).click()
  await page.getByRole('button', { name: 'Lập mục “tài”', exact: true }).click()
  await page.getByLabel('Lời giải cho nghĩa mới').fill('Khả năng riêng')
  await page.getByRole('button', { name: 'Thêm nghĩa', exact: true }).click()
  const sense = page.getByRole('article', { name: 'Nghĩa 1', exact: true })
  await expect(sense.getByRole('button', { name: 'Xác nhận đã đối chứng' })).toBeDisabled()
  await page.getByRole('button', { name: 'Giữ ví dụ dòng 2, tiếng 2', exact: true }).click()
  const quote = page.getByRole('article', { name: 'Dẫn chứng dòng 2, tiếng 2', exact: true })
  await quote.getByLabel('Xếp vào nghĩa').selectOption({ index: 1 })
  await quote.getByLabel('Cách hiểu trong câu').fill('Đọc cùng chữ mệnh')
  await sense.getByRole('button', { name: 'Xác nhận đã đối chứng' }).click()
  await page.reload()
  await expect(sense).toContainText('Đã đối chứng')
  await expect(quote.getByLabel('Cách hiểu trong câu')).toHaveValue('Đọc cùng chữ mệnh')
  await page.getByText('Ấn bản theo mục lục', { exact: true }).click()
  await page.getByRole('checkbox', { name: 'Chỉ lấy nghĩa đã đối chứng' }).check()
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải bảng từ' }).click()
  const content = await readFile((await (await pending).path())!, 'utf8')
  expect(content).toContain('Nguyễn Du')
  expect(content).toContain('Khả năng riêng')
  expect(content).not.toContain('Đọc cùng chữ mệnh')
  expect(content).toContain('dòng 2, tiếng 2')
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('.lex-print')).toBeVisible()
  await expect(sense).toBeHidden()
})

test('backup import previews new terms and skips duplicates in a mobile memory-only session', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 780 })
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('blocked')
      },
    })
  )
  await page.goto('/lexicon')
  await expect(page.getByText(/Chưa lưu được trên thiết bị/)).toBeVisible()
  await page.getByRole('button', { name: 'Lập mục “tài” từ dòng 2' }).click()
  await page.getByText('Sao lưu sổ tay', { exact: true }).click()
  const entry = (term: string) => ({ term, senses: [], citations: [], links: [] })
  const file = {
    format: 'kieu-personal-lexicon',
    book: { version: 1, entries: [entry('tài'), entry('mệnh')] },
  }
  await page.getByLabel('Chọn bản sao để nhập').setInputFiles({
    name: 'tu.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(file)),
  })
  await expect(page.getByText(/1 mục mới · 1 mục đã có/)).toBeVisible()
  await page.getByRole('button', { name: 'Nhập các mục mới' }).click()
  await expect(page.getByText('Đã nhập các mục mới.')).toBeVisible()
  await page.getByText('Dẫn sang mục từ khác', { exact: true }).click()
  await page.getByLabel('Thêm tham chiếu').selectOption('mệnh')
  await page.getByRole('button', { name: 'Xem mục “mệnh”' }).click()
  await expect(page.locator('#lex-active')).toHaveText('mệnh')
  await page.getByText('Dẫn sang mục từ khác', { exact: true }).click()
  await expect(page.getByRole('button', { name: 'tài', exact: true })).toBeVisible()
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
  ).toBeTruthy()
})

test('verification preserves a definition edited by a second tab before storage notification arrives', async ({
  page,
  context,
}) => {
  // Register before hydration. Window storage events target the window itself,
  // so an already-installed store listener could otherwise observe the edit first.
  await page.addInitScript(() => {
    window.addEventListener('storage', event => {
      if (event.key === 'kieu-personal-lexicon-v1') event.stopImmediatePropagation()
    })
  })
  await page.goto('/lexicon')
  await page.getByRole('button', { name: 'Lập mục “tài” từ dòng 2' }).click()
  await page.getByLabel('Lời giải cho nghĩa mới').fill('Cách đọc ở thẻ đầu')
  await page.getByRole('button', { name: 'Thêm nghĩa', exact: true }).click()
  await page.getByLabel('Xếp vào nghĩa').selectOption({ index: 1 })
  const other = await context.newPage()
  try {
    await other.goto('/lexicon')
    await expect(other.getByRole('textbox', { name: 'Lời giải nghĩa', exact: true })).toHaveValue(
      'Cách đọc ở thẻ đầu'
    )
    await other
      .getByRole('textbox', { name: 'Lời giải nghĩa', exact: true })
      .fill('Cách đọc đã sửa ở thẻ hai')
    await expect(page.getByRole('textbox', { name: 'Lời giải nghĩa', exact: true })).toHaveValue(
      'Cách đọc ở thẻ đầu'
    )
    await page.getByRole('button', { name: 'Xác nhận đã đối chứng' }).click()
    await expect(
      page.getByText('Nghĩa hoặc dẫn chứng đã thay đổi ở thẻ khác. Hãy đọc lại trước khi xác nhận.')
    ).toBeVisible()
    await expect(page.getByRole('textbox', { name: 'Lời giải nghĩa', exact: true })).toHaveValue(
      'Cách đọc đã sửa ở thẻ hai'
    )
    await expect(page.getByRole('article', { name: 'Nghĩa 1', exact: true })).toContainText(
      'Tạm giải'
    )
    await page.reload()
    await expect(page.getByRole('textbox', { name: 'Lời giải nghĩa', exact: true })).toHaveValue(
      'Cách đọc đã sửa ở thẻ hai'
    )
    await expect(page.getByRole('button', { name: 'Xác nhận đã đối chứng' })).toBeEnabled()
  } finally {
    await other.close()
  }
})
