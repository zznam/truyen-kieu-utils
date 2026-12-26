import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { verses } from '../lib/kieu'

async function setRange(page: Page, start: number, end: number) {
  await page.getByLabel('Dòng đầu', { exact: true }).fill(String(start))
  const last = page.getByLabel('Dòng cuối', { exact: true })
  await last.fill(String(end))
  await last.press('Enter')
}

test('a mobile reader can correct a range and hand off its complete source despite a search filter', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 })
  await page.goto('/full?line=129')
  await page.getByLabel('Cỡ chữ').selectOption('30')
  await page.getByRole('button', { name: 'Chọn khoảng dòng' }).click()
  await expect(page.getByLabel('Dòng đầu', { exact: true })).toHaveValue('121')
  await expect(page.getByLabel('Dòng cuối', { exact: true })).toHaveValue('160')
  await setRange(page, 130, 128)
  await expect(page.locator('.reader-range-form').getByRole('alert')).toContainText('Dòng cuối')
  await expect(page).toHaveURL(/line=129$/)
  await expect(page.locator('.verse-row')).toHaveCount(40)
  await setRange(page, 128, 130)
  const search = page.getByLabel('Tìm trong Truyện Kiều')
  await expect(search).toBeFocused()
  await expect(page.locator('.verse-row')).toHaveCount(3)
  await search.fill('129')
  await expect(page.locator('.verse-row')).toHaveCount(1)
  await expect(page.locator('#line-129')).toContainText('Tạ lòng nàng')
  await expect(page.locator('.reading-quest')).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Trích dẫn đoạn đã chọn' })).toHaveAttribute(
    'href',
    '/citations?from=128&to=130'
  )
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải đoạn thơ có nguồn' }).click()
  const file = await download
  expect(file.suggestedFilename()).toBe('kieu-128-130.txt')
  expect(await readFile((await file.path())!, 'utf8')).toBe(
    verses
      .slice(127, 130)
      .map(line => line.text)
      .join('\n') + '\n— Nguyễn Du, Truyện Kiều (dòng 128–130, bản văn trong ứng dụng)'
  )
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  await page.getByRole('link', { name: 'Mở đoạn trong phòng đọc' }).click()
  await expect(page).toHaveURL(/reading-room\?from=128&to=130$/)
  await expect(page.locator('.room-line')).toHaveCount(3)
  await page.goBack()
  await expect(search).toHaveValue('129')
  await expect(page.locator('.verse-row')).toHaveCount(1)
  await page.getByRole('link', { name: 'Trích dẫn đoạn đã chọn' }).click()
  await expect(page.getByRole('link', { name: 'Mở dòng 128 trong toàn văn' })).toBeVisible()
})

test('paging over a custom range preserves the saved line and keeps reading rewards on full pages', async ({
  page,
}) => {
  await page.goto('/full')
  const jump = page.getByLabel('Đến dòng thơ')
  await jump.fill('3257')
  await jump.press('Enter')
  await expect(page.locator('#line-3257 .verse-text-button')).toBeFocused()
  await page.getByRole('button', { name: 'Chọn khoảng dòng' }).click()
  await setRange(page, 2, 42)
  await expect(page.locator('.verse-row')).toHaveCount(40)
  await expect(page.locator('#line-1')).toHaveCount(0)
  await expect(page.getByText(/chọn tối đa 40 dòng/)).toBeVisible()
  await expect(page.getByRole('link', { name: 'Mở đoạn trong phòng đọc' })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Trích dẫn đoạn đã chọn' })).toHaveCount(0)
  await expect(page.locator('.reading-quest')).toHaveCount(0)
  await page.getByRole('button', { name: 'Trang sau' }).click()
  await expect(page).toHaveURL(/full\?from=2&to=42&page=2$/)
  await page.reload()
  await expect(page.locator('.verse-row')).toHaveCount(1)
  await page.locator('#line-42 .verse-text-button').click()
  await expect(page.getByRole('button', { name: 'Lưu vị trí đọc tại dòng 42' })).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Đọc tiếp từ dòng 3257' }).click()
  await expect(page).toHaveURL(/full\?line=3257$/)
  await expect(page.locator('#line-3257 .verse-text-button')).toBeFocused()
  await expect(page.locator('.reading-quest')).toBeVisible()
  await page.goto('/full?from=2&to=2')
  await page.locator('#line-2 .verse-text-button').click()
  await page.getByRole('button', { name: 'Lưu vị trí đọc tại dòng 2' }).click()
  await page.keyboard.press('Escape')
  await page.goto('/full')
  await expect(page.locator('#line-2')).toHaveClass(/highlighted/)
})

test('shared searches retain range, exact tones and page without exposing quotation drafts', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 760 })
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true })
  })
  await page.goto('/full?from=10&to=1200&q=người&match=exact&page=2&unrelated=value')
  await expect(page.locator('.reader-meta')).toContainText('Trang 2')
  const expected = await page.locator('.verse-row').first().getAttribute('id')
  await page.getByText('Dò nguồn một đoạn trích').click()
  await page.getByLabel('Đoạn trích cần tìm').fill('câu thử riêng')
  await page.getByRole('button', { name: 'Sao chép liên kết trang này' }).click()
  const fallback = page.getByLabel('Sao chép liên kết thủ công')
  await expect(fallback).toBeVisible()
  const url = new URL(await fallback.inputValue())
  expect(Array.from(url.searchParams)).toEqual([
    ['from', '10'],
    ['to', '1200'],
    ['q', 'người'],
    ['match', 'exact'],
    ['page', '2'],
  ])
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  await page.goto(url.href)
  await expect(page.getByRole('combobox', { name: 'Cách tìm', exact: true })).toHaveValue('exact')
  await expect(page.locator('.verse-row').first()).toHaveAttribute('id', expected!)
  await page.getByRole('button', { name: 'Xóa tìm kiếm', exact: true }).click()
  await expect(page).toHaveURL(/from=10&to=1200&match=exact$/)
  await expect(page.locator('.verse-row').first()).toHaveAttribute('id', 'line-10')
  await page.getByLabel('Tìm trong Truyện Kiều').fill('1')
  await expect(page.getByRole('heading', { name: 'Chưa tìm thấy câu thơ' })).toBeVisible()
  await page.getByRole('button', { name: 'Đọc đoạn đã chọn' }).click()
  await expect(page.locator('.verse-row').first()).toHaveAttribute('id', 'line-10')
  await page.getByLabel('Tìm trong Truyện Kiều').fill('1')
  await page.getByRole('button', { name: 'Tìm trong toàn văn' }).click()
  await expect(page).toHaveURL(/full\?q=1&match=exact$/)
  await expect(page.locator('#line-1')).toBeVisible()
})

test('invalid ranges give a visible fallback and valid ranges clamp out-of-bounds pages', async ({
  page,
}) => {
  await page.goto('/full?from=100&to=99&q=1')
  await expect(page.getByText(/Khoảng dòng trong liên kết không hợp lệ/)).toBeVisible()
  await expect(page.locator('#line-1')).toBeVisible()
  await page.getByLabel('Tìm trong Truyện Kiều').fill('2')
  await expect(page.getByText(/Khoảng dòng trong liên kết không hợp lệ/)).toHaveCount(0)
  await expect(page).toHaveURL(/full\?q=2$/)
  await page.goto('/full?from=3217&to=3257&page=900')
  await expect(page.locator('.reader-meta')).toContainText('Trang 2 / 2')
  await expect(page.locator('.verse-row')).toHaveCount(1)
  await expect(page.locator('#line-3257')).toBeVisible()
  await page.getByRole('button', { name: 'Bỏ giới hạn' }).click()
  await expect(page.locator('#line-1')).toBeVisible()
  await expect(page.getByLabel('Tìm trong Truyện Kiều')).toBeFocused()
})
