import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test('a playwright adapts an excerpt, credits original speech, and exports a clean actor sheet', async ({
  page,
}) => {
  await page.goto('/adaptation?from=2&to=3')
  await expect(page.getByRole('textbox', { name: 'Từ dòng', exact: true })).toHaveValue('2')
  await page.getByRole('textbox', { name: 'Nhan đề kịch bản mới' }).fill('Cuộc gặp')
  await page.getByRole('button', { name: 'Lập kịch bản', exact: true }).click()
  await page.getByRole('textbox', { name: 'Người chuyển thể' }).fill('An')
  await page.getByRole('textbox', { name: 'Tên vai mới' }).fill('Nhân chứng')
  await page.getByRole('button', { name: 'Thêm vai', exact: true }).click()
  await page.getByRole('button', { name: 'Thêm lớp từ câu thơ' }).click()
  const beat = page.getByRole('article', { name: 'Lớp diễn 1' })
  await beat.getByRole('textbox', { name: 'Lời thoại mới' }).fill('Xin dừng chân.')
  await page.getByText(/Soát kịch bản ·/).click()
  await expect(page.getByRole('button', { name: /Lời thoại chưa có vai/ })).toBeVisible()
  await beat.getByRole('combobox', { name: 'Vai nói' }).selectOption({ label: 'Nhân chứng' })
  await beat.getByRole('checkbox', { name: 'Đọc nguyên câu thơ trước lời thoại mới' }).check()
  await beat.getByText('Lựa chọn chuyển thể và dòng nguồn').click()
  await beat.getByRole('combobox', { name: 'Cách chuyển thể' }).selectOption('shift')
  await beat.getByRole('textbox', { name: 'Lý do lựa chọn' }).fill('Bút ký riêng')
  await page.getByRole('textbox', { name: 'Tên cảnh mới' }).fill('Cảnh hai')
  await page.getByRole('button', { name: 'Thêm cảnh', exact: true }).click()
  await page.getByRole('combobox', { name: 'Cảnh đang biên tập' }).selectOption({ index: 0 })
  await beat
    .getByRole('combobox', { name: 'Chuyển lớp sang cảnh' })
    .selectOption({ label: 'Cảnh hai' })
  await expect(page.getByRole('heading', { name: 'Cảnh 2 · Cảnh hai' })).toBeVisible()
  await page.reload()
  await page.getByRole('combobox', { name: 'Cảnh đang biên tập' }).selectOption({ index: 1 })
  await expect(beat.getByRole('textbox', { name: 'Lời thoại mới' })).toHaveValue('Xin dừng chân.')
  await page.getByRole('combobox', { name: 'Phạm vi bản diễn' }).selectOption({ index: 1 })
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải bản diễn đang xem' }).click()
  const body = await readFile((await (await pending).path())!, 'utf8')
  expect(body).toContain('Phiếu vai · Nhân chứng')
  expect(body).toContain('Nguyễn Du')
  expect(body).toContain('[nguyên tác, dòng 2]')
  expect(body).toContain('Nhân chứng — Xin dừng chân.')
  expect(body).not.toContain('Bút ký riêng')
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('.adapt-print')).toContainText('Phiếu vai · Nhân chứng')
  await expect(beat).toBeHidden()
})
test('a blocked-storage session validates and imports a separate script copy on a narrow screen', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('blocked')
      },
    })
  )
  await page.goto('/adaptation')
  await expect(page.getByText(/Chưa lưu được vào thiết bị/)).toBeVisible()
  await page.getByText('Bản sao biên tập', { exact: true }).click()
  const input = page.getByLabel('Đọc bản sao dự án')
  async function load(data: unknown) {
    await input.setInputFiles({
      name: 'vai.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(data)),
    })
  }
  await load({ version: 2 })
  await expect(page.getByText(/Tệp quá lớn hoặc có dữ liệu dự án không hợp lệ/)).toBeVisible()
  const project = {
    id: 'copy',
    title: 'Cảnh đọc',
    author: 'An',
    start: 1,
    end: 2,
    cast: [],
    scenes: [{ id: 's', title: 'Đầu', setting: '', conflict: '', beats: [] }],
  }
  await load({ format: 'kieu-stage-adaptation', version: 1, project })
  await expect(page.getByRole('heading', { name: 'Chưa có kịch bản' })).toBeVisible()
  await page.getByRole('button', { name: 'Nhập thành dự án mới' }).click()
  await expect(page.getByRole('heading', { name: 'Cảnh đọc', exact: true })).toBeVisible()
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
  ).toBeTruthy()
})

test('a delayed storage notification cannot delete a project the other tab just revised', async ({
  page,
  context,
}) => {
  // Register before hydration. Window listeners for a storage event at its
  // target can run in registration order, even when using capture.
  await page.addInitScript(() => {
    window.addEventListener(
      'storage',
      event => {
        if (event.key === 'kieu-adaptation-v1') {
          event.stopImmediatePropagation()
          document.documentElement.dataset.adaptationUpdateHeld = 'yes'
        }
      },
      { capture: true }
    )
  })
  await page.goto('/adaptation')
  await page.getByRole('textbox', { name: 'Nhan đề kịch bản mới' }).fill('Hai người viết')
  await page.getByRole('button', { name: 'Lập kịch bản', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Hai người viết' })).toBeVisible()
  const other = await context.newPage()
  try {
    await other.goto('/adaptation')
    await expect(other.getByRole('heading', { name: 'Hai người viết' })).toBeVisible()
    await other.getByRole('textbox', { name: 'Người chuyển thể' }).fill('Tác giả vừa cập nhật')
    await expect(page.locator('html')).toHaveAttribute('data-adaptation-update-held', 'yes')
    await expect(page.getByRole('textbox', { name: 'Người chuyển thể' })).toHaveValue('')
    page.once('dialog', dialog => dialog.accept())
    await page.getByRole('button', { name: 'Xóa dự án đang mở' }).click()
    await expect(
      page.getByText('Dự án đã thay đổi ở thẻ khác. Hãy kiểm tra lại trước khi xóa.')
    ).toBeVisible()
    await expect(page.getByRole('textbox', { name: 'Người chuyển thể' })).toHaveValue(
      'Tác giả vừa cập nhật'
    )
    await page.reload()
    await expect(page.getByRole('heading', { name: 'Hai người viết' })).toBeVisible()
  } finally {
    await other.close()
  }
})
