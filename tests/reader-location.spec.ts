import { expect, test } from '@playwright/test'

test('reader search and its result page survive reload and copied links', async ({ page }) => {
  await page.goto('/full')
  const search = page.getByRole('textbox', { name: 'Tìm trong Truyện Kiều' })
  await search.fill('nguoi')
  await expect(page).toHaveURL(/q=nguoi/)
  await page.getByRole('button', { name: 'Trang sau' }).click()
  await expect(page).toHaveURL(/page=2/)
  const firstResult = await page.locator('.verse-row').first().getAttribute('id')
  const url = page.url()
  await page.reload()
  await expect(search).toHaveValue('nguoi')
  await expect(page.locator('.verse-row').first()).toHaveAttribute('id', firstResult!)
  const copy = await page.context().newPage()
  await copy.goto(url)
  await expect(copy.locator('.verse-row').first()).toHaveAttribute('id', firstResult!)
  await copy.close()
  await search.fill('tram nam')
  await expect(page).not.toHaveURL(/page=/)
  await expect(page.locator('#line-1 mark')).toHaveText('Trăm năm')
})

test('clearing a linked search stays cleared after reload and keeps keyboard focus', async ({
  page,
}) => {
  await page.goto('/full?q=tram%20nam')
  const search = page.getByRole('textbox', { name: 'Tìm trong Truyện Kiều' })
  await expect(search).toHaveValue('tram nam')
  await page.getByRole('button', { name: 'Xóa tìm kiếm', exact: true }).click()
  await expect(search).toBeFocused()
  await expect(page).not.toHaveURL(/q=/)
  await expect(page.locator('.verse-row')).toHaveCount(40)
  await page.reload()
  await expect(search).toHaveValue('')
  await expect(page.locator('#line-1')).toBeVisible()
})

test('search clears stale line highlights and line jumps clear search pagination', async ({
  page,
}) => {
  await page.goto('/full?line=321')
  await expect(page.locator('#line-321')).toHaveClass(/highlighted/)
  await page.getByRole('textbox', { name: 'Tìm trong Truyện Kiều' }).fill('nguoi')
  await expect(page).not.toHaveURL(/line=/)
  await expect(page.locator('.verse-row.highlighted')).toHaveCount(0)
  await page.getByRole('button', { name: 'Trang sau' }).click()
  await page.getByLabel('Đến dòng thơ').fill('3257')
  await page.getByRole('button', { name: 'Đến dòng đã chọn' }).click()
  await expect(page).toHaveURL(/\/full\?line=3257$/)
  await expect(page.locator('#line-3257 .verse-text-button')).toBeFocused()
  await page.reload()
  await expect(page.locator('#line-3257')).toBeVisible()
})

test('invalid search page numbers recover to an available result page', async ({ page }) => {
  for (const value of ['NaN', '-2', '1.5', '999999']) {
    await page.goto(`/full?q=tram%20nam&page=${value}`)
    await expect(page.locator('.verse-row').first()).toBeVisible()
    await expect(page.locator('.reader-meta')).not.toContainText('NaN')
  }
})

test('reading context closes the passage dialog even when its source URL is already open', async ({
  page,
}) => {
  await page.goto('/full?line=1')
  await expect(page.locator('#line-1')).toHaveClass(/highlighted/)
  const verse = page.locator('#line-1 .verse-text-button')
  await verse.click()
  const dialog = page.getByRole('dialog', { name: 'Một đoạn Kiều' })
  await dialog.getByRole('link', { name: 'Đọc ngữ cảnh dòng 1', exact: true }).click()
  await expect(page).toHaveURL(/\/full\?line=1$/)
  await expect(dialog).toBeHidden()
  await expect(verse).toBeFocused()
})

test('browser history restores the search page after following a passage source', async ({
  page,
}) => {
  await page.goto('/full?q=nguoi&page=2')
  await expect(page.getByRole('textbox', { name: 'Tìm trong Truyện Kiều' })).toHaveValue('nguoi')
  await expect(page.locator('.verse-list')).toHaveAttribute('aria-busy', 'false')
  const firstResult = page.locator('.verse-row').first()
  const resultId = await firstResult.getAttribute('id')
  await firstResult.locator('.verse-text-button').click()
  const dialog = page.getByRole('dialog', { name: 'Một đoạn Kiều' })
  const source = dialog.getByRole('link', { name: /^Đọc ngữ cảnh dòng/ })
  const destination = await source.getAttribute('href')
  await source.click()
  await expect(dialog).toBeHidden()
  await expect(page).toHaveURL(new RegExp(`${destination!.replace('?', '\\?')}$`))
  await expect(page.getByRole('textbox', { name: 'Tìm trong Truyện Kiều' })).toHaveValue('')
  await page.goBack()
  await expect(page).toHaveURL(/q=nguoi&page=2$/)
  await expect(page.getByRole('textbox', { name: 'Tìm trong Truyện Kiều' })).toHaveValue('nguoi')
  await expect(page.locator('.verse-row').first()).toHaveAttribute('id', resultId!)
  await expect(dialog).toBeHidden()
  await page.goForward()
  await expect(page).toHaveURL(new RegExp(`${destination!.replace('?', '\\?')}$`))
  await expect(page.getByRole('textbox', { name: 'Tìm trong Truyện Kiều' })).toHaveValue('')
})

test('search previews preserve the exact saved line and resume focuses it on mobile', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 })
  await page.goto('/full')
  await page.getByLabel('Đến dòng thơ').fill('3257')
  await page.getByRole('button', { name: 'Đến dòng đã chọn' }).click()
  await page.goto('/full')
  await expect(page.locator('#line-3257')).toHaveClass(/highlighted/)
  await expect(page.locator('#line-3257')).toBeInViewport()
  await page.getByLabel('Tìm trong Truyện Kiều').fill('tram nam')
  await page.locator('#line-1 .verse-text-button').click()
  await expect(
    page.getByRole('button', { name: 'Lưu vị trí đọc tại dòng 1', exact: true })
  ).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Đọc tiếp từ dòng 3257' }).click()
  await expect(page).toHaveURL(/full\?line=3257$/)
  await expect(page.locator('#line-3257 .verse-text-button')).toBeFocused()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
    true
  )
})

test('a reader can deliberately resume on the second line of a search result', async ({ page }) => {
  await page.goto('/full?q=2')
  await expect(page.locator('.verse-row')).toHaveCount(1)
  await page.locator('#line-2 .verse-text-button').click()
  await page.getByRole('button', { name: 'Lưu vị trí đọc tại dòng 2' }).click()
  await page.keyboard.press('Escape')
  await page.goto('/full')
  await expect(page.locator('#line-2')).toHaveClass(/highlighted/)
})

test('whole-word search keeps its tone setting across pages and offers broader results', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 })
  await page.goto('/full?q=người')
  const mode = page.getByRole('combobox', { name: 'Cách tìm', exact: true })
  await mode.selectOption('exact')
  await page.getByRole('button', { name: 'Trang sau' }).click()
  await expect(page).toHaveURL(/match=exact&page=2/)
  await page.reload()
  await expect(mode).toHaveValue('exact')
  await expect(page.locator('.reader-meta')).toContainText('Trang 2')
  await page.getByLabel('Tìm trong Truyện Kiều').fill('tram nam trong coi')
  await page.getByRole('button', { name: 'Tìm rộng hơn với cùng từ khóa' }).click()
  await expect(mode).toHaveValue('loose')
  await expect(page.locator('#line-1 mark')).toHaveText('Trăm năm trong cõi')
  await expect(page).not.toHaveURL(/match=|page=/)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
    true
  )
})

test('line jumps and resume keep exact matching for the next search, including after reload', async ({
  page,
}) => {
  await page.goto('/full?from=1&to=100&q=người')
  const mode = page.getByRole('combobox', { name: 'Cách tìm', exact: true })
  const search = page.getByLabel('Tìm trong Truyện Kiều')
  await mode.selectOption('exact')
  const jump = page.getByLabel('Đến dòng thơ')
  await jump.fill('129')
  await jump.press('Enter')
  await expect(page.locator('#line-129 .verse-text-button')).toBeFocused()
  await expect(page).toHaveURL(/full\?match=exact&line=129$/)
  await expect(mode).toHaveValue('exact')
  await page.reload()
  await expect(page.locator('#line-129')).toHaveClass(/highlighted/)
  await expect(mode).toHaveValue('exact')
  await search.fill('người')
  await expect(page.locator('#line-1 mark')).toHaveText('người')
  await page.getByRole('button', { name: 'Đọc tiếp từ dòng 129' }).click()
  await expect(page.locator('#line-129 .verse-text-button')).toBeFocused()
  await expect(mode).toHaveValue('exact')
  await search.fill('tram nam trong coi')
  await expect(page.getByRole('heading', { name: 'Chưa tìm thấy câu thơ' })).toBeVisible()
})
