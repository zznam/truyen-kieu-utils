import { expect, test, type Page } from '@playwright/test'
import { ADVENTURE_STORAGE_KEY, emptyAdventure, exportAdventure } from '../lib/gamification'

const saved = (page: Page) => page.evaluate(key => localStorage.getItem(key), ADVENTURE_STORAGE_KEY)

for (const [reason, original] of [
  ['broken JSON', '{broken'],
  ['a newer format', JSON.stringify({ ...emptyAdventure(), version: 2 })],
  ['unknown fields', JSON.stringify({ ...emptyAdventure(), extra: true })],
]) {
  test('adventure progress stays in memory without overwriting ' + reason, async ({ page }) => {
    await page.addInitScript(
      ([key, value]) => localStorage.setItem(key, value),
      [ADVENTURE_STORAGE_KEY, original]
    )
    await page.goto('/full?line=1')
    await page.getByRole('button', { name: 'Đã đọc 40 dòng', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Đã đọc trang này' })).toBeDisabled()
    await page.getByRole('link', { name: 'Xem nhiệm vụ và phần thưởng' }).click()
    await expect(
      page.getByText('Trình duyệt chưa lưu được hành trình.', { exact: false })
    ).toBeVisible()
    await expect(
      page.getByLabel('Hành trình của bạn').getByText('80', { exact: true })
    ).toBeVisible()
    expect(await saved(page)).toBe(original)
    await expect(page.getByRole('link', { name: 'Kiểm tra dữ liệu đã lưu' })).toHaveAttribute(
      'href',
      '/data-center'
    )
  })
}

async function openProfile(page: Page) {
  await page.goto('/play/adventure')
  await page.getByRole('tab', { name: 'Góc của bạn' }).click()
}

async function startReset(page: Page) {
  await page.getByRole('button', { name: 'Mở xác nhận đặt lại' }).click()
  await page.getByLabel(/Nhập “BẮT ĐẦU LẠI”/).fill('BẮT ĐẦU LẠI')
}

test('an import must be previewed again after a concurrent edit, even before a storage event', async ({
  page,
}) => {
  await openProfile(page)
  await page.getByText('Hoặc dán nội dung bản sao').click()
  await page.getByLabel('Nội dung JSON').fill(exportAdventure(emptyAdventure()))
  const preview = page.getByRole('button', { name: 'Xem trước bản sao' })
  await preview.click()
  const current = JSON.stringify({ ...emptyAdventure(), dailyGoal: 200 })
  await page.evaluate(
    ([key, raw]) => localStorage.setItem(key, raw),
    [ADVENTURE_STORAGE_KEY, current]
  )
  const submit = page.getByRole('button', { name: 'Thay thế bằng bản sao này' })
  await submit.click()
  await expect(page.getByText(/Chưa thay thế/)).toBeVisible()
  await expect(submit).toHaveCount(0)
  expect(await saved(page)).toBe(current)
  await preview.click()
  await submit.click()
  await expect(page.getByText('Đã khôi phục hành trình từ bản sao.')).toBeVisible()
  expect(JSON.parse((await saved(page))!)).toEqual(emptyAdventure())
})

test('a stale reset leaves the newer tab alone and a fresh one clears only adventure', async ({
  page,
  context,
}) => {
  await openProfile(page)
  await page.getByText('Bắt đầu lại từ đầu').click()
  await startReset(page)
  const other = await context.newPage()
  await other.goto('/full?line=1')
  await other.getByRole('button', { name: 'Lưu đoạn dòng 1', exact: true }).click()
  await expect.poll(() => saved(other)).not.toBeNull()
  const newer = await saved(other)
  const confirm = page.getByRole('button', { name: 'Xóa hành trình này' })
  await confirm.click()
  await expect(page.getByText(/Chưa đặt lại/)).toBeVisible()
  expect(await saved(page)).toBe(newer)
  await startReset(page)
  await confirm.click()
  await expect(page.getByText('Đã mở một hành trình mới.')).toBeVisible()
  expect(JSON.parse((await saved(page))!)).toEqual(emptyAdventure())
  await expect(other.getByRole('button', { name: 'Bỏ lưu đoạn dòng 1', exact: true })).toBeVisible()
  await other.close()
})

test('a failed reset does not discard the current profile or report success', async ({ page }) => {
  await openProfile(page)
  const name = page.getByLabel('Bạn muốn được gọi là gì?')
  await name.fill('Nhành mai')
  await page.getByRole('button', { name: 'Lưu tên gọi' }).click()
  const original = await saved(page)
  await page.evaluate(key => {
    const write = Storage.prototype.setItem
    Storage.prototype.setItem = function (k, v) {
      if (k === key) throw new DOMException('Full', 'QuotaExceededError')
      write.call(this, k, v)
    }
  }, ADVENTURE_STORAGE_KEY)
  await page.getByText('Bắt đầu lại từ đầu').click()
  await startReset(page)
  await page.getByRole('button', { name: 'Xóa hành trình này' }).click()
  await expect(page.getByText(/Chưa đặt lại/)).toBeVisible()
  await expect(name).toHaveValue('Nhành mai')
  expect(await saved(page)).toBe(original)
})

test('a change just after midnight updates the displayed day without waiting for a timer', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date(2028, 1, 29, 23, 59, 59))
  await openProfile(page)
  await page.getByLabel('Bạn muốn được gọi là gì?').fill('Đêm cuối tháng')
  await page.clock.setFixedTime(new Date(2028, 2, 1, 0, 0, 1))
  await page.getByRole('button', { name: 'Lưu tên gọi' }).click()
  await page.getByRole('tab', { name: 'Hôm nay', exact: true }).click()
  await expect(page.locator('[aria-label^="2028-03-01"][aria-label$="hôm nay"]')).toBeVisible()
})

test('a slow backup file cannot replace newer pasted content', async ({ page }) => {
  await openProfile(page)
  await page.evaluate(() => {
    const read = File.prototype.text
    File.prototype.text = async function () {
      await new Promise<void>(resolve =>
        window.addEventListener('finish-file', () => resolve(), { once: true })
      )
      return read.call(this)
    }
  })
  const old = emptyAdventure()
  old.profile.name = 'Tệp cũ'
  await page.getByLabel('Chọn bản sao để xem trước').setInputFiles({
    name: 'previous.json',
    mimeType: 'application/json',
    buffer: Buffer.from(exportAdventure(old)),
  })
  await page.getByText('Hoặc dán nội dung bản sao').click()
  const current = emptyAdventure()
  current.profile.name = 'Bản mới'
  const text = exportAdventure(current)
  await page.getByLabel('Nội dung JSON').fill(text)
  await page.getByRole('button', { name: 'Xem trước bản sao' }).click()
  await page.evaluate(() => window.dispatchEvent(new Event('finish-file')))
  await page.getByRole('button', { name: 'Thay thế bằng bản sao này' }).click()
  expect(JSON.parse((await saved(page))!)).toEqual(current)
})
