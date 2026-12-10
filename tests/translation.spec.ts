import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test('translator audits wording, approves a selected rendering and exports an attributed bilingual memory', async ({
  page,
}) => {
  await page.goto('/translation')
  const literal = page.getByRole('textbox', { name: 'Sát nghĩa', exact: true })
  const poetic = page.getByRole('textbox', { name: 'Chuyển thơ', exact: true })
  await literal.fill('One lifetime')
  await page.getByLabel('Tên người dịch').fill('Lan')
  await page.getByText('Thuật ngữ của bản dịch (0/60)', { exact: true }).click()
  await page.getByLabel('Cụm từ tiếng Việt').fill('Trăm năm')
  await page.getByLabel('Cách dịch ưu tiên').fill('century')
  await page.getByRole('button', { name: 'Lưu thuật ngữ' }).click()
  await expect(page.getByText('Cần so với bản dùng: century.', { exact: true })).toBeVisible()
  await page.getByLabel('Lọc dòng').selectOption('terms')
  await expect(page.locator('.tr-queue button')).toHaveCount(1)
  await poetic.fill('A century & a day')
  await page.getByLabel('Bản dùng cho dòng này').selectOption('poetic')
  await expect(page.locator('.tr-queue button')).toHaveCount(0)
  await page.getByLabel('Đã duyệt bản dùng').check()
  await page.reload()
  await expect(page.getByLabel('Đã duyệt bản dùng')).toBeChecked()
  await page.getByText('Ấn bản và bộ nhớ dịch', { exact: true }).click()
  await page.getByLabel('Chỉ xuất dòng đã duyệt').check()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải bộ nhớ dịch TMX' }).click()
  const path = await (await download).path()
  const content = await readFile(path!, 'utf8')
  expect(content).toContain('A century &amp; a day')
  expect(content).toContain('Trăm năm')
  expect(content).toContain('Nguyễn Du')
  expect(content).not.toContain('kieu-2')
  await poetic.fill('Revised century')
  await expect(page.getByLabel('Đã duyệt bản dùng')).not.toBeChecked()
  await expect(page.getByRole('button', { name: 'Tải bộ nhớ dịch TMX' })).toBeDisabled()
})

test('blocked storage still supports safe paste alignment and additive JSON project recovery', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const get = Storage.prototype.getItem
    const set = Storage.prototype.setItem
    Storage.prototype.getItem = function (key) {
      if (key === 'kieu-parallel-translation-v1') throw new DOMException('Blocked', 'SecurityError')
      return get.call(this, key)
    }
    Storage.prototype.setItem = function (key, value) {
      if (key === 'kieu-parallel-translation-v1') throw new DOMException('Blocked', 'SecurityError')
      return set.call(this, key, value)
    }
  })
  await page.goto('/translation')
  await expect(page.getByRole('alert').filter({ hasText: 'Bộ nhớ trình duyệt' })).toBeVisible()
  await page.getByRole('textbox', { name: 'Sát nghĩa', exact: true }).fill('Keep this')
  await page.getByText('Căn bản dịch nhiều dòng', { exact: true }).click()
  const paste = page.getByRole('textbox', { name: 'Lời dịch theo thứ tự nguồn' })
  await paste.fill('only one')
  await expect(page.getByRole('button', { name: 'Điền phần đã căn' })).toBeDisabled()
  await paste.fill('Replace first\nTranslate second')
  await expect(page.getByText('Sẽ điền 1 dòng còn trống.', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Điền phần đã căn' }).click()
  await expect(page.getByRole('textbox', { name: 'Sát nghĩa', exact: true })).toHaveValue(
    'Keep this'
  )
  await page.getByRole('button', { name: 'Dòng 2', exact: true }).click()
  await expect(page.getByRole('textbox', { name: 'Sát nghĩa', exact: true })).toHaveValue(
    'Translate second'
  )
  await page.getByText('Tệp trao đổi dự án', { exact: true }).click()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải dự án JSON' }).click()
  const path = await (await download).path()
  await page
    .getByLabel('Nhập dự án JSON')
    .setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{}') })
  await expect(page.getByText('Tệp dự án không hợp lệ.', { exact: true })).toBeVisible()
  await page.getByLabel('Nhập dự án JSON').setInputFiles(path!)
  await expect(page.getByLabel('Mở dự án').locator('option')).toHaveCount(2)
  await expect(page.getByRole('textbox', { name: 'Sát nghĩa', exact: true })).toHaveValue(
    'Translate second'
  )
  await page.getByText('Đối chiếu dự án khác', { exact: true }).click()
  await expect(page.getByLabel('Dự án đối chiếu')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Dùng lại bản dịch ở dòng trống' })).toBeDisabled()
})

test('a second project reuses a matching source line in the same target language', async ({
  page,
}) => {
  await page.goto('/translation?from=1&to=1')
  const literal = page.getByRole('textbox', { name: 'Sát nghĩa', exact: true })
  await literal.fill('Across a lifetime')
  await expect(page.getByLabel('Mở dự án').locator('option')).toHaveCount(1)
  await expect(page.getByLabel('Dòng cuối', { exact: true })).toHaveValue('1')
  await page.getByLabel('Tên dự án mới').fill('Lần đối chiếu')
  await page.getByRole('button', { name: 'Mở dự án mới' }).click()
  await expect(literal).toHaveValue('')
  await expect(page.locator('.tr-queue button')).toHaveCount(1)
  await page.getByText('Đối chiếu dự án khác', { exact: true }).click()
  await page.getByRole('button', { name: 'Dùng lại bản dịch ở dòng trống' }).click()
  await expect(literal).toHaveValue('Across a lifetime')
  await expect(page.getByRole('button', { name: 'Dùng lại bản dịch ở dòng trống' })).toBeDisabled()
  await literal.fill('Independent wording')
  await page.getByLabel('Mở dự án').selectOption('first')
  await expect(literal).toHaveValue('Across a lifetime')
})

test('two translation tabs keep their own project and source line while sharing edits', async ({
  page,
  context,
}) => {
  await page.goto('/translation')
  const literal = page.getByRole('textbox', { name: 'Sát nghĩa', exact: true })
  await literal.fill('First line in first project')
  const second = await context.newPage()
  await second.goto('/translation')
  await second.getByRole('button', { name: 'Dòng 2', exact: true }).click()
  await second.getByRole('textbox', { name: 'Sát nghĩa', exact: true }).fill('Shared second line')
  await expect(literal).toHaveValue('First line in first project')
  await second.getByText('Lập dự án từ đoạn thơ', { exact: true }).click()
  await second.getByLabel('Tên dự án mới').fill('Dự án riêng')
  await second.getByRole('button', { name: 'Mở dự án mới' }).click()
  await expect(page.getByLabel('Mở dự án').locator('option')).toHaveCount(2)
  await expect(page.getByLabel('Mở dự án')).toHaveValue('first')
  await page.getByRole('button', { name: 'Dòng 2', exact: true }).click()
  await expect(literal).toHaveValue('Shared second line')
  await second.reload()
  await expect(second.getByRole('heading', { name: /Dự án riêng/ })).toBeVisible()
})

test('an approval click cannot publish newer wording that the reviewer has not seen', async ({
  page,
}) => {
  await page.goto('/translation')
  const literal = page.getByRole('textbox', { name: 'Sát nghĩa', exact: true })
  await literal.fill('Reviewed wording')
  // Model a remote write that landed before the storage event reached this reviewer.
  await page.evaluate(() => {
    const key = 'kieu-parallel-translation-v1'
    const saved = JSON.parse(localStorage.getItem(key)!)
    saved.projects[0].segments[0].literal = 'Unreviewed wording'
    localStorage.setItem(key, JSON.stringify(saved))
  })
  const approval = page.getByLabel('Đã duyệt bản dùng')
  await approval.click()
  await expect(literal).toHaveValue('Unreviewed wording')
  await expect(approval).not.toBeChecked()
  await expect(page.getByRole('status').filter({ hasText: 'duyệt' })).toBeVisible()
  await approval.check()
  await expect(approval).toBeChecked()
})
