import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test('locate and export a remembered multiline quote using its original spelling and source IDs', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 780 })
  await page.goto('/full?line=129')
  const panel = page.locator('.reader-quote-finder')
  await panel.getByText('Dò nguồn một đoạn trích').click()
  await panel.getByLabel('Đoạn trích cần tìm').fill('coi nguoi ta\nchu tai')
  await panel.getByRole('combobox', { name: 'Cách so dấu' }).selectOption('folded')
  await panel.getByRole('button', { name: 'Dò trong bản Kiều' }).click()
  const match = panel.getByRole('article', { name: 'Dòng 1–2', exact: true })
  await expect(match.locator('mark')).toHaveText(['cõi người ta,', 'Chữ tài'])
  await expect(match.getByRole('link')).toHaveAttribute('href', '/reading-room?from=1&to=2')
  const pending = page.waitForEvent('download')
  await match.getByRole('button', { name: 'Tải trích dẫn nguyên tác' }).click()
  expect(await readFile((await (await pending).path())!, 'utf8')).toContain(
    'cõi người ta,\nChữ tài\n— Nguyễn Du, Truyện Kiều (dòng 1–2, bản văn trong ứng dụng)'
  )
  expect(new URL(page.url()).search).toBe('?line=129')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})

test('the quotation finder distinguishes a substituted word, a deliberate omission and repeated locations', async ({
  page,
}) => {
  await page.goto('/full')
  const panel = page.locator('.reader-quote-finder')
  await panel.getByText('Dò nguồn một đoạn trích').click()
  const input = panel.getByLabel('Đoạn trích cần tìm')
  const submit = panel.getByRole('button', { name: 'Dò trong bản Kiều' })
  const approximate = panel.getByRole('checkbox', { name: 'Cho phép một tiếng chép khác' })
  await input.fill('Trăm xuân trong cõi người ta')
  await approximate.check()
  await submit.click()
  await expect(panel.getByText('Bản nhập “xuân” · Nguyên tác “năm”.')).toBeVisible()
  await approximate.uncheck()
  await input.fill('Trăm năm … người ta')
  await submit.click()
  await expect(panel.getByText('Giữa hai cụm có 2 tiếng lược.').first()).toBeVisible()
  await input.fill('trăm năm')
  await submit.click()
  const next = panel.getByRole('button', { name: 'Vị trí sau' })
  await next.click()
  await expect(panel.getByRole('button', { name: 'Vị trí trước' })).toBeEnabled()
})
