import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test('a reader traces a relationship, checks its source and exchanges an anonymised path at 320px', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 780 })
  await page.goto('/character-web?from=1&to=4')
  await expect(page.getByLabel('Đến dòng', { exact: true })).toHaveValue('4')
  for (const name of ['Liên', 'Sơn', 'Mai']) {
    await page.getByLabel('Tên nhân vật mới').fill(name)
    if (name === 'Liên') {
      await page.getByLabel('Tên gọi khác, mỗi dòng một tên').fill('Trăm năm')
      await page.getByLabel('Ghi chú riêng về nhân vật').fill('Ghi kín hồ sơ')
    }
    await page.getByRole('button', { name: 'Thêm nhân vật', exact: true }).click()
  }
  await page.getByLabel('Tìm tên hoặc tên gọi').fill('tram nam')
  await page.getByRole('button', { name: 'Liên', exact: true }).click()
  await page.getByText(/Dò tên và tên gọi trong thơ/).click()
  await expect(
    page.getByRole('button', { name: 'Lập quan hệ từ dòng 1', exact: true })
  ).toBeVisible()
  async function add(a: string, b: string, line: string) {
    await page
      .getByRole('combobox', { name: 'Người tác động', exact: true })
      .selectOption({ label: a })
    await page
      .getByRole('combobox', { name: 'Người tiếp nhận', exact: true })
      .selectOption({ label: b })
    await page.getByRole('combobox', { name: 'Dòng thơ làm chứng', exact: true }).selectOption(line)
    await page.getByRole('button', { name: 'Đính dòng vào hồ sơ' }).click()
    const note = page.getByLabel('Diễn giải riêng về quan hệ')
    await note.fill('Nháp kín quan hệ')
    if (line === '1') {
      const source = page.getByRole('link', {
        name: 'Dòng 1 · Nguyễn Du, Truyện Kiều (thẻ mới)',
        exact: true,
      })
      await expect(source).toHaveAttribute('rel', 'noopener noreferrer')
      const [reader] = await Promise.all([page.waitForEvent('popup'), source.click()])
      try {
        await expect(reader).toHaveURL(/\/full\?line=1$/)
        expect(await reader.evaluate(() => window.opener === null)).toBe(true)
      } finally {
        await reader.close()
      }
      await expect(note).toHaveValue('Nháp kín quan hệ')
    }
    await page.getByRole('button', { name: 'Ghi quan hệ', exact: true }).click()
  }
  await add('Liên', 'Sơn', '1')
  await add('Sơn', 'Mai', '3')
  await page
    .getByRole('combobox', { name: 'Nhân vật trung tâm', exact: true })
    .selectOption({ label: 'Mai' })
  await page
    .getByRole('combobox', { name: 'Đối chiếu Mai với', exact: true })
    .selectOption({ label: 'Liên' })
  await expect(page.getByText(/Chưa có đường nối theo bộ lọc/)).toBeVisible()
  await page.getByRole('combobox', { name: 'Chiều tìm đường', exact: true }).selectOption('both')
  await expect(page.getByText('2 chặng từ Mai đến Liên.')).toBeVisible()
  const first = page.getByText('Dẫn chứng cho chặng này · 1', { exact: true }).first()
  await first.click()
  await expect(
    page.getByRole('link', { name: 'Dòng 3 · Nguyễn Du, Truyện Kiều' }).first()
  ).toBeVisible()
  const downloading = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải riêng đường nối và dẫn chứng' }).click()
  const output = await readFile((await (await downloading).path())!, 'utf8')
  expect(output).toContain('Hành trình: Nhân vật 3 → Nhân vật 2 → Nhân vật 1')
  expect(output).toContain('Nguyễn Du')
  expect(output).not.toMatch(/Liên|Ghi kín hồ sơ|Nháp kín quan hệ/)
  await page.getByRole('combobox', { name: 'Lọc loại quan hệ', exact: true }).selectOption('oppose')
  await expect(
    page.getByRole('button', { name: 'Tải riêng đường nối và dẫn chứng' })
  ).toBeDisabled()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Sổ quan hệ · 2' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})
test('the backup preview rejects storage committed after selection and keeps the newer record', async ({
  page,
}) => {
  await page.goto('/character-web')
  await page.getByLabel('Tên nhân vật mới').fill('Người đang đọc')
  await page.getByRole('button', { name: 'Thêm nhân vật', exact: true }).click()
  await page.getByText('Sao lưu mạng riêng', { exact: true }).click()
  const file = page.getByLabel('Đọc bản sao mạng nhân vật')
  await file.setInputFiles({
    name: 'invalid.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"format":"other"}'),
  })
  await expect(page.getByText('Tệp quá lớn hoặc dữ liệu mạng không hợp lệ.')).toBeVisible()
  const data = { format: 'kieu-character-web', web: { version: 1, figures: [], ties: [] } }
  async function selectBackup() {
    await file.setInputFiles({
      name: 'network.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(data)),
    })
  }
  await selectBackup()
  const replace = page.getByRole('button', { name: 'Thay toàn bộ mạng bằng bản sao này' })
  await expect(replace).toBeVisible()
  // Same-document writes do not dispatch a storage event, modeling a delayed tab notification.
  await page.evaluate(() => {
    const key = 'kieu-character-web-v1',
      latest = JSON.parse(localStorage.getItem(key)!)
    latest.figures[0].name = 'Bản mới đã lưu'
    localStorage.setItem(key, JSON.stringify(latest))
  })
  await replace.click()
  await expect(page.getByText(/Mạng đã thay đổi từ khi chọn tệp/)).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Hồ sơ · Bản mới đã lưu' })).toBeVisible()
  await selectBackup()
  await replace.click()
  await expect(page.getByText('Đã thay mạng bằng bản sao.')).toBeVisible()
  await expect(page.getByRole('heading', { name: /Hồ sơ · / })).toHaveCount(0)
})
