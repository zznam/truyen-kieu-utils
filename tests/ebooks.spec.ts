import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

test('a selected range becomes an EPUB and an offline HTML reader with working chapter and source anchors', async ({
  page,
  browser,
}) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await page.goto('/ebooks?from=129&to=130')
  const preview = page.getByRole('region', { name: 'Xem thử ấn bản' })
  await expect(preview).toContainText('1 phần · 2 dòng')
  await page.getByLabel('Đến dòng', { exact: true }).fill('169')
  await page.getByRole('combobox', { name: 'Số dòng mỗi phần' }).selectOption('20')
  const text = await preview.getByRole('combobox').locator('option').allTextContents()
  expect(text.length).toBeGreaterThan(1)
  await preview.getByRole('combobox').selectOption('1')
  await page.getByLabel('Nhan đề ấn bản').fill('Sách & Kiều')
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải sách EPUB' }).click()
  const epub = await readFile((await (await pending).path())!)
  expect(epub.subarray(30, 58).toString()).toBe('mimetypeapplication/epub+zip')
  const htmlDownload = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải trang HTML ngoại tuyến' }).click()
  const path = test.info().outputPath('doc-kieu.html')
  await (await htmlDownload).saveAs(path)
  const context = await browser.newContext({ offline: true })
  try {
    const reader = await context.newPage()
    await reader.goto(pathToFileURL(path).href)
    await expect(reader.getByRole('heading', { name: 'Sách & Kiều' })).toBeVisible()
    await reader.getByRole('link', { name: 'Mục tra số dòng' }).click()
    await reader.locator('#line-index').getByRole('link', { name: 'Dòng 129', exact: true }).click()
    expect(new URL(reader.url()).hash).toBe('#line-129')
    await expect(reader.locator('p.verse')).toHaveCount(41)
  } finally {
    await context.close()
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  await page.getByLabel('Đến dòng', { exact: true }).fill('10')
  await expect(page.getByRole('button', { name: 'Tải sách EPUB' })).toBeDisabled()
})
test('a linked anthology publishes only the expressly selected editorial fields', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const book = {
      id: 'explicit',
      title: 'Sổ riêng',
      preface: 'Lời tựa được phép',
      pinned: false,
      position: null,
      entries: [
        {
          source: 129,
          title: 'Chương đặc biệt',
          note: 'Bí mật nhà biên tập',
          tag: 'Nhãn riêng',
          starred: true,
        },
        { source: 1, title: '', note: '', tag: '', starred: false },
      ],
    }
    localStorage.setItem(
      'kieu-anthologies-v1',
      JSON.stringify({ version: 1, books: [{ ...book, id: 'first', title: 'Sổ đầu' }, book] })
    )
  })
  await page.goto('/ebooks?source=anthology#book=explicit')
  await expect(page.getByRole('combobox', { name: 'Tuyển tập nguồn' })).toHaveValue('explicit')
  const preview = page.getByRole('region', { name: 'Xem thử ấn bản' })
  await expect(preview).not.toContainText('Chương đặc biệt')
  await page.getByLabel('Chỉ lấy đoạn nổi bật').check()
  await page.getByLabel('Đưa lời tựa và nhan đề từng đoạn vào sách').check()
  await expect(preview).toContainText('1 phần · 1 dòng')
  const next = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải trang HTML ngoại tuyến' }).click()
  const html = await readFile((await (await next).path())!, 'utf8')
  expect(html).toContain('Chương đặc biệt')
  expect(html).toContain('Lời tựa được phép')
  expect(html).not.toMatch(/Bí mật nhà biên tập|Nhãn riêng|Sổ riêng/)
})

test('long and invalid source links stay in range mode', async ({ page }) => {
  await page.goto('/ebooks?from=1&to=80')
  await expect(page.getByRole('region', { name: 'Xem thử ấn bản' })).toContainText('80 dòng')
  for (const query of ['from=80&to=1', 'from=nonumber&to=60', 'to=3']) {
    await page.goto('/ebooks?' + query)
    await expect(page.getByRole('combobox', { name: 'Nguồn thơ' })).toHaveValue('range')
    await expect(page.getByRole('button', { name: 'Tải sách EPUB' })).toBeDisabled()
  }
})

test('a memory-only anthology exports its live passages without leaving the editor', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const write = Storage.prototype.setItem
    Storage.prototype.setItem = function (key, v) {
      if (key === 'kieu-anthologies-v1') throw new Error('unavailable')
      write.call(this, key, v)
    }
  })
  await page.goto('/anthologies')
  await page.getByLabel('Tên tuyển tập mới').fill('Tuyển tập trong phiên')
  await page.getByRole('button', { name: 'Tạo tuyển tập', exact: true }).click()
  await page.getByRole('button', { name: 'Thêm đoạn hôm nay' }).click()
  await page.getByText('Xuất tuyển tập', { exact: true }).click()
  await page.getByRole('button', { name: 'Đóng tuyển tập thành sách điện tử' }).click()
  const preview = page.getByRole('region', { name: 'Xem thử ấn bản' })
  await expect(preview).toContainText('1 phần')
  const line = await preview.locator('blockquote p').first().innerText()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải trang HTML ngoại tuyến' }).click()
  const html = await readFile((await (await download).path())!, 'utf8')
  expect(html).toContain(line.replace(/^\d+\s*/, ''))
  expect(new URL(page.url()).pathname).toBe('/anthologies')
})
