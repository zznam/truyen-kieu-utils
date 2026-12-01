import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test('a reader handoff discovers a variable frame, inspects its filler, aligns and opens its dated source', async ({
  page,
}) => {
  await page.goto('/word-patterns?from=1&to=1')
  await expect(page.getByLabel('Đoạn A đến dòng')).toHaveValue('1')
  await page.getByLabel('Độ dài cụm').selectOption('3')
  await page.getByLabel('Kiểu mẫu').selectOption('2')
  await page.getByRole('button', { name: 'Lập danh mục' }).click()
  await expect(page.getByRole('heading', { name: '0 mẫu phù hợp' })).toBeVisible()
  await page.getByLabel('Lượt tối thiểu').selectOption('1')
  await page.getByLabel('Mẫu chứa tiếng').fill('trăm')
  await expect(page.getByRole('heading', { name: 'Hồ sơ mẫu “trăm □ trong”' })).toBeVisible()
  await page.getByLabel('Các tiếng điền vào ô □').selectOption('năm')
  await page.getByLabel('Hướng tìm').selectOption('right')
  await page.getByLabel('Tiếng đi cùng').selectOption('người')
  await expect(page.getByText(/Trung bình cách biên mẫu 2 tiếng/)).toBeVisible()
  await expect(page.getByText('“người” so với biên mẫu · sau 2 tiếng.')).toBeVisible()
  await page.getByLabel('Ngữ cảnh mỗi bên').selectOption('1')
  await expect(page.locator('.patterns-quotes mark')).toHaveText('Trăm năm trong')
  await expect(page.locator('.patterns-quotes blockquote')).toHaveText('Trăm năm trong cõi')
  await expect(page.locator('.patterns-quotes a')).toHaveAttribute(
    'href',
    '/reading-room?from=1&to=1&at=1'
  )
})

test('two source ranges produce scoped rankings, genuine window denominators and a full CSV', async ({
  page,
}) => {
  await page.goto('/word-patterns?from=1&to=10')
  await page.getByLabel('So với đoạn B').check()
  await page.getByLabel('Đoạn B từ dòng').fill('11')
  await page.getByRole('button', { name: 'Lập danh mục' }).click()
  await page.getByLabel('Lượt tối thiểu').selectOption('1')
  await page.getByLabel('Phân bố giữa hai đoạn').selectOption('a')
  await page.getByLabel('Xếp danh mục').selectOption('gain')
  await page.getByLabel('Mẫu chứa tiếng').fill('trăm')
  await expect(page.getByRole('heading', { name: '1 mẫu phù hợp' })).toBeVisible()
  await expect(page.getByText(/Đoạn A có 60 cửa sổ 2 tiếng; đoạn B có 180 cửa sổ/)).toBeVisible()
  await page.getByLabel('Đoạn xem dẫn chứng').selectOption('b')
  await expect(page.getByText('Đoạn này không có lượt dùng mẫu.')).toBeVisible()
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải danh mục CSV' }).click()
  const file = await pending
  expect(await readFile((await file.path())!, 'utf8')).toContain(
    '"trăm năm","1","1","60","0","0","180","16.667"'
  )
})
test('mobile study can correct a missing line and inspect the combined edition entry at five-token length', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 760 })
  await page.goto('/word-patterns?from=129&to=129')
  await page.getByLabel('Đoạn A đến dòng').fill('99999')
  await page.getByRole('button', { name: 'Lập danh mục' }).click()
  await expect(page.locator('.patterns').getByRole('alert')).toHaveText(/Chọn dòng đầu/)
  await page.getByLabel('Đoạn A đến dòng').fill('129')
  await page.getByLabel('Độ dài cụm').selectOption('5')
  await page.getByRole('button', { name: 'Lập danh mục' }).click()
  await page.getByLabel('Lượt tối thiểu').selectOption('1')
  await expect(page.getByText(/Đoạn A có 10 cửa sổ 5 tiếng/)).toBeVisible()
  await page.getByRole('button', { name: 'Trang sau' }).click()
  await expect(page.getByText('Trang 2/2')).toBeVisible()
  await page.locator('.patterns-choice').last().click()
  await expect(page.locator('#patterns-detail')).toBeFocused()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})

test('research passes long and open-ended source spans through to the catalogue', async ({
  page,
}) => {
  for (const [query, from, to] of [
    ['from=100&to=240', '100', '240'],
    ['from=3100', '3100', '3257'],
    ['to=101', '1', '101'],
  ]) {
    await page.goto('/research?a=tr%C4%83ng&' + query)
    const link = page.getByRole('link', { name: 'Khảo sát các mẫu từ lặp' })
    await expect(link).toHaveAttribute('href', `/word-patterns?from=${from}&to=${to}`)
    await link.click()
    await expect(page.getByLabel('Đoạn A từ dòng')).toHaveValue(from)
    await expect(page.getByLabel('Đoạn A đến dòng')).toHaveValue(to)
  }
})
