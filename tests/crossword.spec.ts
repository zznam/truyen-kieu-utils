import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'
test('construct a cited syllable crossword, solve its intersection at 320px and export both editions', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await page.goto('/crosswords?from=1&to=3')
  await expect(page.getByRole('heading', { name: 'Ô chữ Truyện Kiều' })).toBeVisible()
  await expect(page.getByLabel('Đến dòng', { exact: true })).toHaveValue('3')
  await page.getByLabel('Nhan đề công khai').fill('Đố một câu')
  await page.getByLabel('Ghi chú soạn bài riêng').fill('Ghi kín giáo viên')
  const clue = page.getByLabel('Gợi ý cho người giải')
  await clue.fill('Một khoảng đời người')
  await page.getByRole('button', { name: 'Thêm vào kho từ' }).click()
  await page.getByRole('combobox', { name: 'Tiếng đầu', exact: true }).selectOption('1')
  await page.getByRole('combobox', { name: 'Tiếng cuối', exact: true }).selectOption('3')
  await clue.fill('Qua ô giao')
  await page.getByRole('button', { name: 'Thêm vào kho từ' }).click()
  await page.getByRole('button', { name: 'Xếp tiếp các từ trong kho' }).click()
  await expect(page.getByText(/2\/2 từ đã đặt/)).toBeVisible()
  const dl = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải đề học sinh' }).click()
  const lesson = await readFile((await (await dl).path())!, 'utf8')
  expect(lesson).not.toContain('Ghi kín giáo viên')
  expect(lesson).not.toContain('Trăm')
  const teacher = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải bản đáp án để in' }).click()
  expect(await readFile((await (await teacher).path())!, 'utf8')).toContain('Trăm năm')
  await page.getByRole('button', { name: 'Giải thử bản đã xếp' }).click()
  await page.getByRole('textbox', { name: 'Tiếng 1', exact: true }).fill('Trăm')
  await page.getByRole('textbox', { name: 'Tiếng 2', exact: true }).fill('nam')
  await page.getByRole('button', { name: 'Kiểm tra từ này' }).click()
  await expect(page.getByText('1/2 tiếng đúng trong từ này.')).toBeVisible()
  await page.getByRole('button', { name: 'Mở một tiếng chưa đúng' }).click()
  await page.getByRole('button', { name: 'Gợi ý sau' }).click()
  await expect(page.getByRole('textbox', { name: 'Tiếng 1', exact: true })).toHaveValue('năm')
  await page.getByRole('button', { name: 'Xem câu thơ khuyết đáp án' }).click()
  await expect(page.getByText('Trăm [ … ] người ta,')).toBeVisible()
  await page.getByRole('textbox', { name: 'Tiếng 2', exact: true }).fill('trong')
  await page.getByRole('textbox', { name: 'Tiếng 3', exact: true }).fill('cõi')
  await page.getByRole('button', { name: 'Kiểm tra toàn bảng' }).click()
  await expect(page.getByText('Đã giải đúng toàn bộ ô chữ.')).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: 'Bàn giải', exact: true }).click()
  await expect(page.getByRole('textbox', { name: 'Tiếng 1', exact: true })).toHaveValue('Trăm')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})
test('learner imports are previewed separately and stale author replacements are rejected in memory-only mode', async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('blocked')
      },
    })
  )
  await page.goto('/crosswords')
  await expect(page.getByText(/Chưa lưu được trên thiết bị/)).toBeVisible()
  const puzzle = { version: 1, title: 'Bản riêng', note: 'Nội dung riêng', entries: [] }
  const backup = { format: 'kieu-crossword-author', edition: 'truyen-kieu-utils-v1', puzzle }
  const file = page.getByLabel('Đọc bản sao soạn bài')
  async function pick() {
    await file.setInputFiles({
      name: 'ban.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(backup)),
    })
  }
  await pick()
  const replace = page.getByRole('button', { name: 'Thay bản soạn bằng tệp này' })
  await expect(replace).toBeVisible()
  await page.getByLabel('Nhan đề công khai').fill('Đang sửa')
  await replace.click()
  await expect(page.getByLabel('Nhan đề công khai')).toHaveValue('Đang sửa')
  await pick()
  await replace.click()
  await expect(page.getByLabel('Ghi chú soạn bài riêng')).toHaveValue('Nội dung riêng')
  await page.getByRole('button', { name: 'Bàn giải', exact: true }).click()
  const incoming = page.getByLabel('Đọc tệp đề học sinh')
  await incoming.setInputFiles({
    name: 'sai.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(backup)),
  })
  await expect(page.getByText(/Tệp sai loại/)).toBeVisible()
  const lesson = {
    version: 1,
    title: 'Đề thứ hai',
    entries: [
      {
        id: 'w1',
        line: 1,
        first: 0,
        last: 1,
        clue: 'Độ dài đời người?',
        place: { row: 2, col: 3, dir: 'across' },
      },
    ],
  }
  await incoming.setInputFiles({
    name: 'de.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({ format: 'kieu-crossword-pupil', edition: 'truyen-kieu-utils-v1', lesson })
    ),
  })
  await page.getByRole('button', { name: 'Mở đề này và bắt đầu lượt mới' }).click()
  await expect(page.getByRole('heading', { name: 'Đề thứ hai' })).toBeVisible()
  await page.getByRole('button', { name: 'Bàn soạn', exact: true }).click()
  await expect(page.getByLabel('Nhan đề công khai')).toHaveValue('Bản riêng')
})

test('first-time readers can solve the four-clue example and return without replacing their own bank', async ({
  page,
}) => {
  await page.goto('/crosswords')
  await page.getByRole('button', { name: 'Giải ô chữ mẫu' }).click()
  await expect(page.getByRole('heading', { name: 'Từ cõi người đến phương trời' })).toBeVisible()
  await expect(page.getByRole('combobox', { name: 'Chọn gợi ý' }).locator('option')).toHaveCount(4)
  const first = page.getByRole('textbox', { name: 'Tiếng 1', exact: true })
  await first.fill('cõi')
  await page.getByRole('button', { name: 'Bàn soạn', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Kho từ · 0/24' })).toBeVisible()
  await page.getByRole('button', { name: 'Tiếp tục ô chữ mẫu' }).click()
  await expect(first).toHaveValue('cõi')
  const incoming = page.getByLabel('Đọc tệp đề học sinh')
  const lesson = {
    version: 1,
    title: 'Lượt cần giữ',
    entries: [
      {
        id: 'w1',
        line: 1,
        first: 0,
        last: 1,
        clue: 'Độ dài đời người?',
        place: { row: 2, col: 3, dir: 'across' },
      },
    ],
  }
  await incoming.setInputFiles({
    name: 'de.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({ format: 'kieu-crossword-pupil', edition: 'truyen-kieu-utils-v1', lesson })
    ),
  })
  await page.getByRole('button', { name: 'Mở đề này và bắt đầu lượt mới' }).click()
  await first.fill('Trăm')
  page.once('dialog', async d => {
    expect(d.type()).toBe('confirm')
    await d.dismiss()
  })
  await page.getByRole('button', { name: 'Giải ô chữ mẫu' }).click()
  await expect(page.getByRole('heading', { name: 'Lượt cần giữ' })).toBeVisible()
  await expect(first).toHaveValue('Trăm')
})

test('selected crossword tabs stay legible when hovered in both reading themes', async ({
  page,
}) => {
  await page.goto('/crosswords')
  for (const dark of [false, true]) {
    if (dark) await page.getByRole('button', { name: 'Bật giao diện tối' }).click()
    for (const name of ['Bàn soạn', 'Bàn giải']) {
      const tab = page.getByRole('button', { name, exact: true })
      await tab.click()
      await expect(tab).toHaveAttribute('aria-pressed', 'true')
      await expect
        .poll(() =>
          tab.evaluate(el => {
            function luminance(cssColor: string) {
              const channels = cssColor
                .match(/\d+/g)!
                .slice(0, 3)
                .map(value => {
                  const c = Number(value) / 255
                  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
                })
              return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
            }
            const style = getComputedStyle(el)
            const fg = luminance(style.color),
              bg = luminance(style.backgroundColor)
            return (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05)
          })
        )
        .toBeGreaterThanOrEqual(4.5)
    }
  }
})
