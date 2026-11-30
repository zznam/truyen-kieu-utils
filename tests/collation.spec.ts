import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { excerpt } from '../lib/reading-room'
const base = excerpt({ start: 1, end: 3 }).map(v => v.text)
async function openCase(page: Page) {
  await page.goto('/collation?from=1&to=3')
  await expect(page.getByLabel('Đến dòng', { exact: true })).toHaveValue('3')
  await page.getByLabel('Tên hồ sơ mới').fill('Khảo dị mở đầu')
  await page.getByRole('button', { name: 'Tạo hồ sơ', exact: true }).click()
}
async function addWitness(page: Page, tag: string, rows: string[]) {
  await page.getByLabel('Ký hiệu bản chép').fill(tag)
  await page.getByLabel('Nguồn bản chép', { exact: true }).fill('Sổ ' + tag)
  await page.getByLabel('Lời chép, mỗi dòng thơ một hàng').fill(rows.join('\n'))
  await page.getByRole('button', { name: 'Lưu bản chép', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Sửa bản chép' })).toBeVisible()
}
test('a witness insertion is adopted into an attributed edition, then reopened when its evidence changes', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 760 })
  await openCase(page)
  await addWitness(page, 'A', ['Dòng thêm đầu đoạn', ...base])
  await page.getByRole('tab', { name: 'Đối chiếu', exact: true }).click()
  await page.getByRole('combobox', { name: 'Lọc vị trí', exact: true }).selectOption('added')
  await expect(page.locator('.col-locus h3')).toHaveText('Trước dòng 1 · thêm 1')
  await page
    .getByRole('combobox', { name: 'Cách xử lý', exact: true })
    .selectOption({ label: 'Theo A · Dòng thêm đầu đoạn' })
  await page.getByLabel('Lý do biên tập').fill('Giữ lời mở của bản A')
  await page.getByRole('button', { name: 'Ghi quyết định' }).click()
  await expect(page.getByText('Trạng thái · Đã chọn', { exact: true })).toBeVisible()
  await page.getByRole('tab', { name: 'Xuất bản', exact: true }).click()
  await page.getByRole('combobox', { name: 'Bản xuất', exact: true }).selectOption('edition')
  await expect(page.getByLabel('Xem trước bản xuất')).toContainText(
    '[Trước dòng 1 · thêm 1] Dòng thêm đầu đoạn'
  )
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  const promise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải bản xuất' }).click()
  expect(await readFile((await (await promise).path())!, 'utf8')).toContain(
    'Nguyễn Du, Truyện Kiều'
  )
  await page.reload()
  await page
    .getByRole('combobox', { name: 'Chọn bản chép', exact: true })
    .selectOption({ label: 'A · Sổ A' })
  await page
    .getByLabel('Lời chép, mỗi dòng thơ một hàng')
    .fill(['Lời mở đã sửa', ...base].join('\n'))
  await page.getByRole('button', { name: 'Lưu bản chép', exact: true }).click()
  await page.getByRole('tab', { name: 'Đối chiếu', exact: true }).click()
  await page.getByRole('combobox', { name: 'Lọc vị trí', exact: true }).selectOption('stale')
  await expect(page.getByText('Trạng thái · Cần xét lại', { exact: true })).toBeVisible()
  await expect(page.getByLabel('Lý do biên tập')).toHaveValue('Giữ lời mở của bản A')
})
test('alignment preview, noncrossing anchors and input bounds are enforced through the witness editor', async ({
  page,
}) => {
  await openCase(page)
  await page.getByLabel('Ký hiệu bản chép').fill('A')
  await page.getByLabel('Lời chép, mỗi dòng thơ một hàng').fill(Array(61).fill('thử').join('\n'))
  await page.getByRole('button', { name: 'Lưu bản chép', exact: true }).click()
  await expect(page.getByText('Nhập 1–60 dòng chép, tối đa 240 ký tự mỗi dòng.')).toBeVisible()
  await page.getByLabel('Lời chép, mỗi dòng thơ một hàng').fill(base.join('\n'))
  await page.getByRole('button', { name: 'Xem căn thử' }).click()
  await expect(page.getByLabel('Căn thử', { exact: true }).locator('li')).toHaveCount(4)
  await page.getByRole('button', { name: 'Lưu bản chép', exact: true }).click()
  await page.getByRole('combobox', { name: 'Hàng bản chép làm mốc', exact: true }).selectOption('2')
  await page.getByRole('button', { name: 'Ghim mốc', exact: true }).click()
  await expect(page.getByText('Dòng 1 ↔ hàng 2', { exact: true })).toBeVisible()
  await page.getByRole('combobox', { name: 'Dòng nền làm mốc', exact: true }).selectOption('2')
  await page.getByRole('combobox', { name: 'Hàng bản chép làm mốc', exact: true }).selectOption('1')
  await page.getByRole('button', { name: 'Ghim mốc', exact: true }).click()
  await expect(
    page.getByText('Mốc phải theo thứ tự cả hai bản, mỗi dòng chỉ xuất hiện ở một mốc.')
  ).toBeVisible()
})
test('comparison profiles and witness support work in memory when persistence is blocked', async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('unavailable')
      },
    })
  )
  await openCase(page)
  await addWitness(page, 'A', [base[0].toLocaleUpperCase('vi'), ...base.slice(1)])
  await page.getByRole('combobox', { name: 'Chọn bản chép', exact: true }).selectOption('new')
  await addWitness(page, 'B', base)
  await page.getByRole('tab', { name: 'Đối chiếu', exact: true }).click()
  await page.getByRole('combobox', { name: 'Lọc vị trí', exact: true }).selectOption('divided')
  await expect(page.locator('.col-locus h3')).toHaveText('Dòng 1')
  await page.getByRole('combobox', { name: 'Cách so chữ', exact: true }).selectOption('spelling')
  await expect(page.getByText('Không có vị trí phù hợp.')).toBeVisible()
  await expect(page.getByText(/Hồ sơ được giữ trong phiên này/)).toBeVisible()
})

test('reopening a stale decision preserves the other tab’s rationale and the local draft', async ({
  page,
  context,
}) => {
  await openCase(page)
  await addWitness(page, 'A', base)
  await page.getByRole('tab', { name: 'Đối chiếu', exact: true }).click()
  await page.getByLabel('Lý do biên tập').fill('Lý do ban đầu')
  await page.getByRole('button', { name: 'Ghi quyết định' }).click()
  await expect(page.getByText('Trạng thái · Đã chọn', { exact: true })).toBeVisible()
  const second = await context.newPage()
  await second.goto('/collation')
  await second.getByRole('tab', { name: 'Đối chiếu', exact: true }).click()
  await expect(second.getByLabel('Lý do biên tập')).toHaveValue('Lý do ban đầu')
  await page.getByLabel('Lý do biên tập').fill('Bản nháp ở thẻ thứ nhất')
  await second.getByLabel('Lý do biên tập').fill('Quyết định mới của thẻ thứ hai')
  await second.getByRole('button', { name: 'Ghi quyết định' }).click()
  const load = page.getByRole('button', { name: 'Nạp quyết định mới nhất', exact: true })
  await expect(load).toBeVisible()
  await page.getByRole('button', { name: 'Mở lại quyết định', exact: true }).click()
  await expect(page.getByLabel('Lý do biên tập')).toHaveValue('Bản nháp ở thẻ thứ nhất')
  await expect(
    page.getByText('Quyết định đã đổi. Nạp quyết định mới nhất trước khi mở lại.')
  ).toBeVisible()
  await second.reload()
  await second.getByRole('tab', { name: 'Đối chiếu', exact: true }).click()
  await expect(second.getByLabel('Lý do biên tập')).toHaveValue('Quyết định mới của thẻ thứ hai')
  await load.click()
  await expect(page.getByLabel('Lý do biên tập')).toHaveValue('Quyết định mới của thẻ thứ hai')
  await page.getByRole('button', { name: 'Mở lại quyết định', exact: true }).click()
  await expect(page.getByText('Trạng thái · Chờ quyết định', { exact: true })).toBeVisible()
})
