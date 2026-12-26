import { expect, test } from '@playwright/test'

test('quick navigation restores keyboard focus, filters Vietnamese and opens a tool', async ({
  page,
}) => {
  await page.goto('/')
  const trigger = page.getByRole('button', { name: 'Mở nhanh' })
  const dialog = page.getByRole('dialog', { name: 'Mở nhanh' })
  const search = dialog.getByRole('combobox')
  await trigger.click()
  await expect(search).toBeFocused()
  await search.press('Escape')
  await expect(trigger).toBeFocused()
  const start = page.getByRole('link', { name: 'Mở trang Kiều' })
  await start.focus()
  await page.keyboard.press('Meta+k')
  await expect(search).toBeFocused()
  await search.press('ArrowDown')
  await expect(dialog.getByRole('option', { selected: true })).toContainText('Phòng đọc')
  await search.press('Escape')
  await expect(start).toBeFocused()
  await page.keyboard.press('Control+k')
  await search.fill('dich doi')
  await expect(dialog.getByRole('option', { selected: true })).toContainText('Xưởng đối dịch')
  await search.press('Enter')
  await expect(page).toHaveURL(/\/translation$/)
  await expect(dialog).toBeHidden()
})

test('quick navigation handles short screens, jumps to a line and resets on each use', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 500 })
  await page.goto('/saved')
  await page.getByRole('button', { name: 'Bật giao diện tối' }).click()
  const trigger = page.getByRole('button', { name: 'Mở nhanh' })
  const dialog = page.getByRole('dialog', { name: 'Mở nhanh' })
  const search = dialog.getByRole('combobox')
  await trigger.click()
  await expect(search).toBeFocused()
  await expect(dialog).toBeInViewport({ ratio: 1 })
  await search.fill('#3258')
  await expect(dialog.getByRole('status')).toContainText('Không có dòng')
  await search.press('Enter')
  await expect(page).toHaveURL(/\/saved$/)
  await search.fill('Dòng 129')
  await dialog.getByRole('option', { name: /Đến dòng 129/ }).click()
  await expect(page.locator('#line-129')).toHaveClass(/highlighted/)
  await trigger.click()
  await expect(search).toHaveValue('')
  await search.fill('tram nam')
  await search.press('Enter')
  await expect(page.locator('#line-1 mark')).toHaveText('Trăm năm')
  await page.locator('#line-1 .verse-text-button').click()
  await page.keyboard.press('Control+k')
  await expect(dialog).toBeHidden()
  await expect(page.getByRole('dialog', { name: 'Một đoạn Kiều' })).toBeVisible()
})

test('the home shortcuts and grouped filters remain reachable at every header breakpoint', async ({
  page,
}) => {
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  for (const width of [320, 360, 390, 441, 768, 1001, 1101, 1200, 1280]) {
    await page.setViewportSize({ width, height: 720 })
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      String(width)
    ).toBeLessThanOrEqual(width)
    await expect(page.getByRole('button', { name: 'Mở nhanh' })).toBeInViewport({ ratio: 1 })
  }
  const links = page.getByRole('navigation', { name: 'Đọc và học' })
  await links.getByText('Câu Kiều hôm nay').click()
  await expect(page.locator('#hom-nay')).toBeInViewport()
  await links.getByText('Bàn học Kiều').click()
  const search = page.getByRole('searchbox', { name: 'Tìm công cụ' })
  await expect(search).toBeInViewport()
  await search.fill('sach offline')
  await expect(page.locator('#cong-cu').getByRole('link')).toHaveAttribute('href', '/ebooks')
  await page.getByRole('button', { name: 'Xóa bộ lọc' }).click()
  await expect(search).toBeFocused()
  await expect(page.locator('.learning-group')).toHaveCount(5)
})

test('the home archive and directory keep the saved location and mobile count intact', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.clock.setFixedTime(new Date(2028, 2, 1, 12))
  await page.addInitScript(() => {
    if (!localStorage.getItem('kieu-library-v1'))
      localStorage.setItem(
        'kieu-library-v1',
        JSON.stringify({ saved: [1], progress: 129, fontSize: 22 })
      )
  })
  await page.goto('/')
  const archive = page.getByLabel('Bảy ngày cùng Kiều')
  const resume = page.getByRole('link', { name: 'Đọc tiếp từ dòng 129' })
  await expect(resume).toHaveAttribute('href', '/full?line=129')
  await archive.selectOption('2028-02-29')
  await page.getByRole('searchbox', { name: 'Tìm công cụ' }).fill('dị bản')
  await expect(archive).toHaveValue('2028-02-29')
  await expect(page.locator('.saved-link .count-badge')).toHaveText('1')
  await expect(page.locator('.saved-link .count-badge')).toBeInViewport({ ratio: 1 })
  await resume.click()
  await expect(page.locator('#line-129')).toHaveClass(/highlighted/)
})
