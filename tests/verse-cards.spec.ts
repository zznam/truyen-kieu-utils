import { test, expect } from '@playwright/test'
import { pathToFileURL } from 'node:url'

test('a teacher flips a cut sheet, downloads a replacement and prints both matched sides offline', async ({
  page,
  browser,
}) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await page.goto('/ebooks?from=1&to=14')
  await page.getByText('In thẻ thơ hai mặt', { exact: true }).click()
  await page.getByLabel('Số thẻ mỗi tờ').selectOption('4')
  await page.getByLabel('Khổ giấy').selectOption('Letter')
  await page.getByLabel('Cạnh lật giấy').selectOption('short')
  await page.getByLabel('Bài tập trên thẻ').selectOption('reflect')
  await page.getByLabel('Tờ xem thử').selectOption('2')
  const front = page.getByRole('group', { name: 'Xem thử mặt trước' })
  await expect(front.locator('small')).toHaveText(['Thẻ 5', 'Thẻ 6', 'Thẻ 7'])
  await page.getByRole('button', { name: 'Xem mặt sau' }).click()
  const back = page.getByRole('group', { name: 'Xem thử mặt sau' })
  await expect(back.locator('small')).toHaveText(['Thẻ 7', 'Thẻ 5', 'Thẻ 6'])
  await expect(back).toContainText('Lời bình của tôi')
  await page.getByLabel('Chỉ tải tờ đang xem').check()
  const next = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải bản in thẻ thơ' }).click()
  const file = await next
  expect(file.suggestedFilename()).toBe('the-kieu-to-2.html')
  const path = test.info().outputPath('replacement.html')
  await file.saveAs(path)
  const offline = await browser.newContext({ offline: true })
  try {
    const print = await offline.newPage()
    await print.goto(pathToFileURL(path).href)
    await expect(
      print.getByRole('region', { name: 'Tờ 2 · Mặt sau' }).locator('article').first()
    ).toContainText('Dòng 13–14')
    await print.emulateMedia({ media: 'print' })
    await expect(print.locator('aside')).toBeHidden()
    const output = await print.pdf({ preferCSSPageSize: true })
    const pdf = output.toString('latin1')
    expect(pdf.match(/\/Type \/Page\b/g)).toHaveLength(2)
    expect(pdf).toMatch(/\/MediaBox\s*\[0 0 612 792\]/)
  } finally {
    await offline.close()
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})
