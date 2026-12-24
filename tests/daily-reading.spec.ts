import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { dailyReadings, dailyReadingText } from '../lib/daily-reading'

test('the home passage follows midnight and older passages can be bookmarked and downloaded', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 760 })
  await page.clock.setFixedTime(new Date(2028, 1, 29, 12))
  await page.goto('/')
  const archive = page.getByLabel('Bảy ngày cùng Kiều')
  await expect(archive).toHaveValue('2028-02-29')
  await page.clock.setFixedTime(new Date(2028, 2, 1, 12))
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await expect(archive).toHaveValue('2028-03-01')
  await archive.selectOption('2028-02-29')
  const section = page.locator('.daily-section')
  const pair = dailyReadings('2028-03-01')[1].passage
  await expect(section.locator('blockquote')).toContainText(pair[0].text)
  await expect(section.getByRole('link', { name: /Đọc ngữ cảnh/ })).toHaveAttribute(
    'href',
    '/full?line=' + pair[0].id
  )
  await section.getByRole('button', { name: 'Lưu câu thơ', exact: true }).click()
  const file = page.waitForEvent('download')
  await section.getByRole('button', { name: 'Tải 7 đoạn thơ có nguồn' }).click()
  expect(await readFile(await (await file).path(), 'utf8')).toBe(dailyReadingText('2028-03-01'))
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
    true
  )
  await page.goto('/saved')
  await expect(page.locator('.passage-card')).toContainText(pair[0].text)
})
