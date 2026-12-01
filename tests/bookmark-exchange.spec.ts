import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test('build a selection across searches, share the list and import only missing passages', async ({
  page,
  browser,
}) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('kieu-library-v1'))
      localStorage.setItem(
        'kieu-library-v1',
        JSON.stringify({ saved: [1, 129, 3256], progress: 45, fontSize: 26 })
      )
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined })
  })
  await page.goto('/saved')
  await page.getByRole('button', { name: 'Chọn đoạn để chia sẻ' }).click()
  const search = page.getByRole('textbox', { name: 'Tìm trong câu thơ đã lưu' })
  await search.fill('2')
  await page.getByRole('button', { name: 'Chọn tất cả kết quả' }).click()
  await search.fill('129')
  await page.getByRole('checkbox', { name: 'Chọn đoạn dòng 129' }).check()
  await page.getByRole('button', { name: 'Sao chép liên kết danh sách' }).click()
  const url = await page.getByRole('textbox', { name: 'Liên kết để sao chép' }).inputValue()
  expect(new URL(url).hash).toBe('#cau=1,129')
  expect(new URL(url).search).toBe('')
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải thơ đã chọn (.txt)' }).click()
  const text = await readFile((await (await pending).path())!, 'utf8')
  expect(text).toContain('Nguyễn Du, Truyện Kiều (dòng 129,')
  expect(text).not.toContain('3256')
  const recipient = await browser.newPage()
  try {
    await recipient.addInitScript(() => {
      if (!localStorage.getItem('kieu-library-v1'))
        localStorage.setItem(
          'kieu-library-v1',
          JSON.stringify({ saved: [1], progress: 34, fontSize: 30 })
        )
    })
    await recipient.goto(url)
    await expect(recipient.getByRole('heading', { name: 'Đoạn thơ nhận được' })).toBeVisible()
    await expect(recipient.getByText('1 đoạn mới · 1 đoạn đã lưu')).toBeVisible()
    await expect(recipient.locator('.passage-card')).toHaveCount(1)
    await recipient.getByRole('button', { name: 'Thêm các đoạn mới' }).click()
    await expect(recipient.locator('.passage-card')).toHaveCount(2)
    await recipient.reload()
    await expect(recipient.getByRole('button', { name: 'Thêm các đoạn mới' })).toBeDisabled()
    expect(
      await recipient.evaluate(() => JSON.parse(localStorage.getItem('kieu-library-v1')!))
    ).toEqual({ saved: [1, 129], progress: 34, fontSize: 30 })
  } finally {
    await recipient.close()
  }
})
test('a bookmark backup restores on an empty shelf; invalid editions leave existing bookmarks intact', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await page.goto('/saved#cau=3257')
  await page.getByRole('button', { name: 'Thêm các đoạn mới' }).click()
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Sao lưu toàn bộ dấu trang' }).click()
  const file = (await (await pending).path())!
  const json = JSON.parse(await readFile(file, 'utf8'))
  expect(json.lines).toEqual([3256])
  await page.getByRole('button', { name: 'Đã lưu', exact: true }).click()
  await expect(page.locator('.passage-card')).toHaveCount(0)
  const input = page.getByLabel('Mở bản sao dấu trang (.json)')
  await input.setInputFiles({
    name: 'bad.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ ...json, edition: 'unknown' })),
  })
  await expect(page.getByText(/Không đọc được bản sao/)).toBeVisible()
  await expect(page.locator('.passage-card')).toHaveCount(0)
  await input.setInputFiles(file)
  await page.getByRole('button', { name: 'Thêm các đoạn mới' }).click()
  await expect(page.locator('.passage-card')).toContainText('3256–3257')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true
  )
})
