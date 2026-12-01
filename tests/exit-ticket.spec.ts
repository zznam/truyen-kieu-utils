import { test, expect, type FrameLocator, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

async function answer(form: FrameLocator | Page, idea: string) {
  await form.getByLabel('Dòng dẫn chứng').selectOption('129')
  await form.getByLabel('Ý trả lời').fill(idea)
  await form.getByLabel('Em tự đánh giá').selectOption('help')
  await form.getByLabel('Điều em muốn hỏi thêm').fill('Hỏi thêm riêng tư')
}

test('the offline and embedded pupil forms produce usable anonymous returns, and public exports exclude private work', async ({
  page,
  browser,
}) => {
  await page.setViewportSize({ width: 320, height: 740 })
  await page.goto('/exit-tickets?from=129&to=129')
  await expect(page.getByLabel('Từ dòng')).toHaveValue('129')
  await page.getByLabel('Nhan đề phiếu').fill('Xem <thơ> & Kiều')
  await page.getByRole('button', { name: 'Phát bản này' }).click()
  await page.getByRole('button', { name: 'Thử vai học sinh' }).click()
  const form = page.frameLocator('iframe[title="Bản thử phiếu học sinh"]')
  await expect(form.getByRole('heading', { name: 'Xem <thơ> & Kiều' })).toBeVisible()
  await answer(form, 'Ý kiến trong bản thử')
  const inApp = page.waitForEvent('download')
  await form.getByRole('button', { name: 'Tải phiếu trả lời' }).click()
  const first = (await (await inApp).path())!
  await page.getByRole('button', { name: 'Đóng bản xem thử' }).click()
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải phiếu HTML cho học sinh' }).click()
  const file = test.info().outputPath('phieu-hoc-sinh.html')
  await (await pending).saveAs(file)
  const context = await browser.newContext({ offline: true, viewport: { width: 320, height: 740 } })
  let second = ''
  try {
    const student = await context.newPage()
    await student.goto(pathToFileURL(file).href)
    await expect(student.locator('blockquote')).toContainText('Tạ lòng')
    await answer(student, 'Ý kiến ngoại tuyến')
    const result = student.waitForEvent('download')
    await student.getByRole('button', { name: 'Tải phiếu trả lời' }).click()
    second = test.info().outputPath('tra-loi.json')
    await (await result).saveAs(second)
    await student.getByRole('button', { name: 'Chuyển cho bạn tiếp theo' }).click()
    await student.getByRole('button', { name: 'Giữ bài đang viết' }).click()
    await expect(student.getByLabel('Ý trả lời')).toHaveValue('Ý kiến ngoại tuyến')
    await student.getByRole('button', { name: 'Chuyển cho bạn tiếp theo' }).click()
    await student.getByRole('button', { name: 'Bắt đầu lượt mới' }).click()
    await expect(student.getByLabel('Ý trả lời')).toHaveValue('')
    await answer(student, 'Lượt mới trên cùng máy')
    const again = student.waitForEvent('download')
    await student.getByRole('button', { name: 'Tải phiếu trả lời' }).click()
    const next = JSON.parse(await readFile((await (await again).path())!, 'utf8'))
    const previous = JSON.parse(await readFile(second, 'utf8'))
    expect(next.submissionId).not.toBe(previous.submissionId)
    expect(next.issueId).toBe(previous.issueId)
    expect(await student.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      320
    )
  } finally {
    await context.close()
  }
  const intake = page.getByLabel('Nhận tệp trả lời ẩn danh')
  await intake.setInputFiles([first, second])
  await expect(page.getByRole('status').filter({ hasText: 'Đã nhận · 2' })).toBeVisible()
  await intake.setInputFiles(second)
  await expect(page.getByRole('status').filter({ hasText: 'Trùng bản đã nhận · 1' })).toBeVisible()
  await expect(page.getByLabel('Phân bố mức hiểu')).toContainText('2 / 2')
  await page.getByLabel('Việc giáo viên sẽ làm').fill('Kế hoạch riêng tư')
  await page.getByLabel('Đã thực hiện việc này').check()
  await page.getByLabel('Nhan đề phiếu').fill('Bản soạn giữ riêng')
  await page.getByText('Dòng được dùng làm dẫn chứng (1)', { exact: true }).click()
  const pendingReader = page.context().waitForEvent('page')
  await page.getByRole('link', { name: 'Dòng 129 (mở trong thẻ mới)' }).click()
  const reader = await pendingReader
  await expect(reader).toHaveURL(/\/full\?line=129$/)
  await expect(reader.locator('#line-129')).toContainText('Tạ lòng')
  expect(await reader.evaluate(() => window.opener === null)).toBe(true)
  await reader.close()
  await expect(page.getByLabel('Nhan đề phiếu')).toHaveValue('Bản soạn giữ riêng')
  await expect(page.getByLabel('Phân bố mức hiểu')).toContainText('2 / 2')
  await expect(page.getByLabel('Việc giáo viên sẽ làm')).toHaveValue('Kế hoạch riêng tư')
  await expect(page.getByLabel('Đã thực hiện việc này')).toBeChecked()
  const stats = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải thống kê tổng hợp' }).click()
  const report = await readFile((await (await stats).path())!, 'utf8')
  expect(report).toContain('2/2')
  expect(report).not.toMatch(/Ý kiến|Hỏi thêm riêng tư|Kế hoạch riêng tư/)
  const publicAgain = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải phiếu HTML cho học sinh' }).click()
  expect(await readFile((await (await publicAgain).path())!, 'utf8')).not.toMatch(
    /Ý kiến|Hỏi thêm riêng tư|Kế hoạch riêng tư/
  )
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})

test('issued revisions keep their own questions and teacher recovery validates the whole working desk', async ({
  page,
}) => {
  await page.goto('/exit-tickets?from=128&to=131')
  await page.getByLabel('Thêm gợi ý câu hỏi').selectOption('1')
  await page.getByRole('button', { name: 'Đưa câu 2 lên' }).click()
  await expect(page.getByRole('textbox', { name: 'Câu hỏi 1', exact: true })).toHaveValue(/từ ngữ/)
  await page.getByRole('button', { name: 'Bỏ câu 2' }).click()
  await page.getByRole('button', { name: 'Phát bản này' }).click()
  await page.getByLabel('Khóa nhận bài của lần phát này').check()
  await page
    .getByRole('textbox', { name: 'Câu hỏi 1', exact: true })
    .fill('Lời kể thay đổi ra sao?')
  await page.getByRole('button', { name: 'Phát bản này' }).click()
  await expect(page.getByLabel('Lần phát đang xem')).toHaveValue('1')
  await expect(page.getByLabel('Câu hỏi đang phân tích')).toContainText('Lời kể thay đổi ra sao?')
  await page.getByLabel('Lần phát đang xem').selectOption('0')
  await expect(page.getByLabel('Khóa nhận bài của lần phát này')).toBeChecked()
  await expect(page.getByLabel('Câu hỏi đang phân tích')).toContainText('từ ngữ')
  await page.getByLabel('Từ dòng').fill('')
  await page.getByText('Bản sao riêng và phiếu mới', { exact: true }).click()
  const dl = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải bản sao giáo viên' }).click()
  const backup = (await (await dl).path())!
  await page.reload()
  await page.getByText('Bản sao riêng và phiếu mới', { exact: true }).click()
  page.once('dialog', async d => d.accept())
  await page.getByLabel('Khôi phục bản sao giáo viên').setInputFiles(backup)
  await expect(page.getByLabel('Từ dòng')).toHaveValue('')
  await expect(page.getByLabel('Lần phát đang xem')).toHaveValue('1')
  await expect(page.getByRole('button', { name: 'Phát bản này' })).toBeDisabled()
})
