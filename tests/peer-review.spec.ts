import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

async function download(page: Page, name: string, path: string) {
  const event = page.waitForEvent('download')
  await page.getByRole('button', { name, exact: true }).click()
  await (await event).saveAs(path)
}
test('anonymous offline writer and reviewer forms feed exact private receipts and a moderated single-writer release', async ({
  page,
  browser,
}) => {
  await page.setViewportSize({ width: 320, height: 740 })
  await page.goto('/peer-review?from=129&to=130')
  await expect(page.getByRole('heading', { name: 'Góp ý bài đọc ẩn danh' })).toBeVisible()
  await page.getByLabel('Ghi chú riêng khi điều phối').fill('Ghi chú riêng của giáo viên')
  const file = (n: string) => test.info().outputPath(n)
  await download(page, 'Tải thẻ viết cho Bút 01', file('viet.html'))
  const offline = await browser.newContext({ offline: true, viewport: { width: 320, height: 740 } })
  try {
    const pupil = await offline.newPage()
    await pupil.goto(pathToFileURL(file('viet.html')).href)
    await expect(pupil.locator('blockquote')).toContainText('Tạ lòng')
    await pupil.getByLabel('Dòng dẫn chứng').selectOption('129')
    await pupil.getByLabel('Cách hiểu của em').fill('Bài viết đầu của lớp')
    await download(pupil, 'Tải bài đọc của tôi', file('viet.json'))
    const inbox = page.getByLabel('Nhận bài viết hoặc góp ý')
    await inbox.setInputFiles(file('viet.json'))
    await expect(page.getByRole('status').filter({ hasText: 'Đã nhận · 1' })).toBeVisible()
    await inbox.setInputFiles(file('viet.json'))
    await expect(
      page.getByRole('status').filter({ hasText: 'Trùng bản đã nhận · 1' })
    ).toBeVisible()
    await page.getByLabel('Bút đang xem').selectOption('2')
    await page.getByLabel('Dòng bài viết dẫn').selectOption('130')
    await page.getByLabel('Bài đọc ngắn').fill('Bài viết thứ hai của lớp')
    page.once('dialog', async d => d.accept())
    await page.getByRole('button', { name: 'Chốt bài và chia lượt đọc' }).click()
    const live = page.getByLabel('Lượt đọc đang xử lý')
    const text = await live.locator('option:checked').innerText()
    const pair = text.match(/Bút (\d+) đọc bài của Bút (\d+)/)!
    expect(pair[1]).not.toBe(pair[2])
    await download(page, 'Tải thẻ góp ý ẩn danh', file('doc.html'))
    const handout = await readFile(file('doc.html'), 'utf8')
    expect(handout).not.toMatch(/Ghi chú riêng của giáo viên|Bút 0\d/)
    expect(handout).not.toContain(
      pair[1] === '01' ? 'Bài viết đầu của lớp' : 'Bài viết thứ hai của lớp'
    )
    await pupil.goto(pathToFileURL(file('doc.html')).href)
    await expect(pupil.getByRole('heading', { name: 'Bài đọc được giao' })).toBeVisible()
    await pupil.getByLabel('Dòng dẫn chứng').selectOption('130')
    await pupil.getByLabel('Điểm thuyết phục trong cách đọc').fill('Lập luận bám sát lời thơ')
    await pupil.getByLabel('Một gợi ý sửa cụ thể').fill('Giải thích thêm sắc thái')
    await pupil.getByLabel('Điều muốn hỏi người viết').fill('Từ này gợi điều gì?')
    await download(pupil, 'Tải góp ý đã viết', file('gop-y.json'))
    await inbox.setInputFiles(file('gop-y.json'))
    await expect(page.getByRole('heading', { name: 'Góp ý đã nộp' })).toBeVisible()
    await page.getByLabel('Bút nhận góp ý').selectOption(String(Number(pair[2])))
    await expect(page.getByText('Chưa có góp ý được duyệt để trả cho bút này.')).toBeVisible()
    await page.getByLabel('Duyệt cho người viết nhận').check()
    await download(page, 'Tải góp ý đã duyệt cho Bút ' + pair[2], file('nguoi-viet.txt'))
    const release = await readFile(file('nguoi-viet.txt'), 'utf8')
    expect(release).toContain('Lập luận bám sát lời thơ')
    expect(release).toContain('Nguyễn Du, Truyện Kiều')
    expect(release).not.toMatch(/Bút 0\d|Ghi chú riêng của giáo viên|[a-f0-9]{32}/)
    await page.getByLabel('Bút nhận góp ý').selectOption(String(Number(pair[1])))
    await expect(page.getByText('Chưa có góp ý được duyệt để trả cho bút này.')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
    expect(await pupil.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      320
    )
    await page.getByText('Bản sao riêng của vòng góp ý', { exact: true }).click()
    await download(page, 'Tải bản sao giáo viên', file('backup.json'))
    await page.reload()
    await page.getByText('Bản sao riêng của vòng góp ý', { exact: true }).click()
    page.once('dialog', async d => d.accept())
    await page.getByLabel('Khôi phục bản sao giáo viên').setInputFiles(file('backup.json'))
    await expect(page.getByLabel('Ghi chú riêng khi điều phối')).toHaveValue(
      'Ghi chú riêng của giáo viên'
    )
    await page.getByLabel('Bút nhận góp ý').selectOption(String(Number(pair[2])))
    await expect(page.locator('.pr-paper')).toContainText('Lập luận bám sát lời thơ')
  } finally {
    await offline.close()
  }
})
test('reallocating an outstanding brief invalidates its old receipt and keeps the target writer covered', async ({
  page,
}) => {
  await page.goto('/peer-review?from=129&to=129')
  for (let n = 1; n <= 4; n++) {
    await page.getByLabel('Bút đang xem').selectOption(String(n))
    await page.getByLabel('Dòng bài viết dẫn').selectOption('129')
    await page.getByLabel('Bài đọc ngắn').fill('Ý kiến số ' + n)
  }
  page.once('dialog', async d => d.accept())
  await page.getByRole('button', { name: 'Chốt bài và chia lượt đọc' }).click()
  const live = page.getByLabel('Lượt đọc đang xử lý')
  const before = await live.locator('option:checked').innerText()
  const oldId = await live.inputValue()
  const oldFile = test.info().outputPath('the-cu.html')
  const oldReturn = test.info().outputPath('gop-y-cu.json')
  await download(page, 'Tải thẻ góp ý ẩn danh', oldFile)
  const peer = await page.context().newPage()
  await peer.goto(pathToFileURL(oldFile).href)
  await peer.getByLabel('Dòng dẫn chứng').selectOption('129')
  await peer.getByLabel('Điểm thuyết phục trong cách đọc').fill('Ý sát đoạn')
  await peer.getByLabel('Một gợi ý sửa cụ thể').fill('Bổ sung dẫn chứng')
  await download(peer, 'Tải góp ý đã viết', oldReturn)
  await peer.close()
  await page.getByText('Chuyển lượt còn thiếu', { exact: true }).click()
  page.once('dialog', async d => d.accept())
  await page.getByRole('button', { name: 'Thu hồi và chuyển lượt' }).click()
  await expect(live).not.toHaveValue(oldId)
  await page.getByLabel('Nhận bài viết hoặc góp ý').setInputFiles(oldReturn)
  await expect(
    page.getByRole('status').filter({ hasText: 'Khác vòng hoặc thẻ đã đổi · 1' })
  ).toBeVisible()
  const after = await live.locator('option:checked').innerText()
  expect(before.split(' đọc bài của ')[1]).toBe(after.split(' đọc bài của ')[1])
  expect(before.split(' đọc bài của ')[0]).not.toBe(after.split(' đọc bài của ')[0])
  await page.getByLabel('Lọc trạng thái lượt đọc').selectOption('approved')
  await expect(page.getByText('Không có lượt nào ở trạng thái này.')).toBeVisible()
})
