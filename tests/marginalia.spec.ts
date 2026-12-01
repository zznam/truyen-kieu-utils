import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'
test('a reader anchors overlapping readings and exports the filtered public evidence sheet', async ({
  page,
}) => {
  await page.goto('/marginalia?from=2&to=3')
  await expect(page.getByRole('heading', { name: 'Bản văn · dòng 2–3' })).toBeVisible()
  await page.getByRole('combobox', { name: 'Tiếng cuối' }).selectOption('1')
  await page.getByRole('textbox', { name: 'Lời chú giải' }).fill('Ý riêng của lớp A')
  await page.getByRole('button', { name: 'Ghi vào lớp A' }).click()
  await expect(page.getByRole('article')).toContainText('Chữ tài')
  await page.getByRole('combobox', { name: 'Lớp đang viết' }).selectOption('B')
  await expect(page.getByRole('article')).toHaveCount(0)
  await page.getByRole('combobox', { name: 'Tiếng cuối' }).selectOption('1')
  await page.getByRole('combobox', { name: 'Nhãn chú giải', exact: true }).selectOption('figure')
  await page.getByRole('button', { name: 'Ghi vào lớp B' }).click()
  await page.getByRole('checkbox', { name: 'So sánh hai lớp' }).check()
  await page.getByRole('combobox', { name: 'Quan hệ giữa hai lớp' }).selectOption('different')
  await expect(page.getByRole('article')).toHaveCount(2)
  await page
    .getByRole('article', { name: 'Chú giải dòng 2 lớp A' })
    .getByRole('button', { name: 'Đánh dấu đã đọc lại' })
    .click()
  await page.getByRole('combobox', { name: 'Tình trạng đọc lại' }).selectOption('reviewed')
  await expect(page.getByRole('article')).toHaveCount(1)
  await page.getByText('Phiếu dẫn chứng theo bộ lọc', { exact: true }).click()
  const file = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải phiếu dẫn chứng' }).click()
  const body = await readFile((await (await file).path())!, 'utf8')
  expect(body).toContain('«Chữ tài»')
  expect(body).not.toContain('Ý riêng')
  await page.reload()
  await expect(page.getByRole('article')).toContainText('Đã đọc lại')
  await page.getByRole('button', { name: 'Mở tại cụm thơ' }).click()
  await expect(page.getByRole('textbox', { name: 'Lời chú giải' })).toHaveValue('Ý riêng của lớp A')
})
test('a layer file can be previewed and merged into another reading', async ({ page }) => {
  await page.goto('/marginalia?from=0&to=99999')
  await expect(page.getByRole('heading', { name: 'Bản văn · dòng 1–8' })).toBeVisible()
  const mark = {
    line: 2,
    first: 2,
    last: 3,
    quote: 'chữ mệnh',
    layer: 'A',
    category: 'diction',
    note: 'Đối với chữ tài',
    reviewed: false,
  }
  const file = { format: 'kieu-margin-layer', version: 1, layer: 'A', marks: [mark] }
  await page.getByRole('combobox', { name: 'Lớp đang viết' }).selectOption('B')
  await page.getByLabel('Đọc tệp chú giải').setInputFiles({
    name: 'lop.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(file)),
  })
  await expect(page.getByRole('article')).toHaveCount(0)
  await page.getByRole('button', { name: 'Nhập vào lớp B' }).click()
  await page.getByRole('article').getByRole('button', { name: 'Mở tại cụm thơ' }).click()
  await expect(page.getByRole('combobox', { name: 'Tiếng đầu' })).toHaveValue('2')
  await page.getByText('Tìm lại cụm này trong truyện', { exact: true }).click()
  await page.getByRole('button', { name: 'Tìm những chỗ cùng dùng “chữ mệnh”' }).click()
  await expect(page.getByRole('button', { name: 'Dòng 2 · tiếng 3–4', exact: true })).toBeVisible()
})

test('selecting the same line and declining a move preserve an unsaved reading', async ({
  page,
}) => {
  await page.goto('/marginalia?from=1&to=2')
  const draft = page.getByRole('textbox', { name: 'Lời chú giải' })
  await draft.fill('Đang viết về thời gian')
  await page.getByRole('button', { name: /^1 Trăm năm/ }).click()
  await expect(draft).toHaveValue('Đang viết về thời gian')
  page.once('dialog', dialog => dialog.dismiss())
  await page.getByRole('button', { name: /^2 Chữ tài/ }).click()
  await expect(draft).toHaveValue('Đang viết về thời gian')
  await expect(page.getByRole('link', { name: 'Nguyên tác · dòng 1' })).toBeVisible()
})
