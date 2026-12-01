import { test, expect } from '@playwright/test'

test('compose a classroom sequence from the room, share public IDs and resume private progress', async ({
  page,
  context,
  browser,
}) => {
  await page.goto('/reading-room?from=129&to=130')
  await page.getByText('Dùng đoạn dòng 129–130 cho hoạt động khác').click()
  const [sheet] = await Promise.all([
    context.waitForEvent('page'),
    page.getByRole('link', { name: 'Soạn lộ trình cho đoạn' }).click(),
  ])
  await expect(sheet.getByRole('heading', { name: 'Dòng 129–130' })).toBeVisible()
  await sheet.getByText('Soạn lộ trình', { exact: true }).click()
  await sheet.getByRole('button', { name: 'Nghị luận', exact: true }).click()
  await sheet.getByRole('button', { name: 'Đưa lên: Tra tài liệu tham khảo' }).click()
  await sheet.getByRole('button', { name: 'Bỏ bước: Chú giải cụm thơ' }).click()
  await sheet.getByLabel('Hoạt động bổ sung').selectOption('lexicon')
  await sheet.getByRole('button', { name: 'Thêm bước' }).click()
  await sheet.getByRole('link', { name: 'Mở lộ trình đã soạn' }).click()
  await expect(sheet.getByRole('link', { name: /Tra tài liệu tham khảo/ }).first()).toHaveAttribute(
    'href',
    '/sources?from=129&to=130'
  )
  const completed = sheet.getByRole('checkbox', { name: /Đã xong · Tra tài liệu tham khảo/ })
  await completed.check()
  await sheet.reload()
  await expect(completed).toBeChecked()
  await expect(sheet.getByRole('status').filter({ hasText: 'Đã xong 1 / 3 bước.' })).toBeVisible()
  await expect(sheet.getByRole('heading', { level: 3 })).toHaveText([
    /Tra tài liệu tham khảo/,
    /Viết lời lập luận/,
    /Lập mục từ/,
  ])
  await sheet.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true })
  })
  await sheet.getByRole('button', { name: 'Sao chép liên kết lộ trình' }).click()
  const url = new URL(await sheet.getByLabel('Liên kết để sao chép').inputValue())
  expect(url.href).toBe(sheet.url())
  expect([...url.searchParams.keys()]).toEqual(['from', 'to', 'steps'])
  const recipient = await browser.newPage()
  try {
    await recipient.goto(url.href)
    await expect(
      recipient.getByRole('checkbox', { name: /Đã xong · Tra tài liệu tham khảo/ })
    ).not.toBeChecked()
  } finally {
    await recipient.close()
  }
  await sheet.emulateMedia({ media: 'print' })
  await expect(sheet.getByRole('button', { name: 'In phiếu lộ trình' })).toBeHidden()
  await expect(sheet.locator('blockquote')).toBeVisible()
})

test('invalid public routes are recoverable and marking works with browser storage blocked', async ({
  page,
}) => {
  await page.addInitScript(() => {
    for (const key of ['getItem', 'setItem'] as const) {
      const original = Storage.prototype[key]
      Object.defineProperty(Storage.prototype, key, {
        value: function (...args: string[]) {
          if (args[0] === 'kieu-study-path-v1') throw new Error('storage unavailable')
          return Reflect.apply(original, this, args)
        },
      })
    }
  })
  await page.goto('/study-path?from=2&to=1&steps=invalid')
  await page.getByRole('link', { name: 'Mở lộ trình mẫu' }).click()
  await page.getByRole('checkbox').first().check()
  await expect(page.getByRole('alert').filter({ hasText: 'trong phiên này' })).toBeVisible()
  await expect(page.getByRole('checkbox').first()).toBeChecked()
  await page.getByText('Soạn lộ trình', { exact: true }).click()
  await page.getByRole('button', { name: 'Giải nghĩa', exact: true }).click()
  await page.getByRole('link', { name: 'Mở lộ trình đã soạn' }).click()
  await expect(page.getByRole('heading', { name: 'Lập mục từ' })).toBeVisible()
  await page.getByText('Lộ trình đã đánh dấu (1)').click()
  await page.getByRole('link', { name: /Dòng 1–4 · Khảo sát thi luật/ }).click()
  await expect(page.getByRole('checkbox').first()).toBeChecked()
})
