import { expect, test } from '@playwright/test'

test('saves terms, passages and historical notes and recalls a filtered card after reload', async ({
  page,
}) => {
  await page.goto('/explanations?entry=1')
  await page.getByRole('button', { name: 'Lưu bể dâu', exact: true }).click()
  await page.getByRole('button', { name: 'Lưu đoạn 1–4' }).click()
  await page.goto('/explanations?note=3')
  await page.getByRole('button', { name: 'Lưu chú thích 3' }).click()
  await page.getByRole('link', { name: 'Sổ tự ôn' }).click()
  await expect(page.getByText('3 mục đã lưu · 3 mục đến lịch ôn')).toBeVisible()

  const termCard = page
    .locator('article')
    .filter({ has: page.getByRole('heading', { name: 'bể dâu', exact: true }) })
  await termCard.getByLabel('Ghi chú riêng').fill('Một cách nói về biến đổi')
  await termCard.getByRole('button', { name: 'Lưu ghi chú' }).click()
  await termCard.getByRole('button', { name: 'Gắn sao', exact: true }).click()
  await page.reload()
  await page.getByRole('checkbox', { name: 'Chỉ mục gắn sao' }).check()
  await page.getByRole('searchbox', { name: 'Tìm trong sổ' }).fill('bien doi')
  await expect(termCard.getByLabel('Ghi chú riêng')).toHaveValue('Một cách nói về biến đổi')
  await page.getByRole('button', { name: 'Ôn 1 mục đang lọc' }).click()
  const review = page.getByRole('region', { name: 'Lượt tự ôn' })
  await expect(review.getByText('Cuộc đổi thay lớn', { exact: false })).toHaveCount(0)
  await review.getByRole('button', { name: 'Hiện lời giải' }).click()
  await expect(review.getByText('Cuộc đổi thay lớn', { exact: false })).toBeVisible()
  await review.getByRole('button', { name: 'Đã nhớ' }).click()
  await expect(review.getByText('Đã ôn 1 thẻ · nhớ 1 thẻ.')).toBeVisible()
  await review.getByRole('button', { name: 'Về sổ tự ôn' }).click()
  await expect(page.getByText('3 mục đã lưu · 2 mục đến lịch ôn')).toBeVisible()
  await page.getByRole('checkbox', { name: 'Chỉ mục đến lịch ôn' }).check()
  await expect(termCard).toHaveCount(0)
})

test('previews an import, validates corrupt backups and downloads a private notebook at mobile width', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 750 })
  await page.goto('/explanations?view=notebook')
  const picker = page.getByLabel('Chọn bản sao JSON')
  await picker.setInputFiles({
    name: 'corrupt.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{'),
  })
  await expect(page.getByText('Tệp sao lưu không hợp lệ.', { exact: false })).toBeVisible()
  await picker.setInputFiles({
    name: 'restored.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({
        version: 1,
        cards: [
          {
            id: 'historical:3',
            savedOn: '2026-12-08',
            reviewOn: '2026-12-08',
            remembered: 0,
            favorite: false,
            memo: 'Tư liệu của tôi',
          },
        ],
      })
    ),
  })
  await expect(page.getByText('1 mục mới trong 1 mục', { exact: false })).toBeVisible()
  await page.getByRole('button', { name: 'Thêm mục từ bản sao' }).click()
  await expect(page.getByLabel('Ghi chú riêng')).toHaveValue('Tư liệu của tôi')
  expect(await page.locator('html').evaluate(element => element.scrollWidth)).toBeLessThanOrEqual(
    320
  )
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải bản sao sổ' }).click()
  expect((await download).suggestedFilename()).toBe('so-tu-on-kieu.json')
  await page.getByRole('button', { name: 'Bỏ khỏi sổ' }).click()
  await page.getByRole('button', { name: 'Xác nhận bỏ mục' }).click()
  await expect(page.getByText('Chưa lưu mục nào.', { exact: false })).toBeVisible()
})

test('allows a reader to keep a temporary notebook when browser storage fails', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const setItem = Storage.prototype.setItem
    Storage.prototype.setItem = function (key, value) {
      if (key === 'kieu-explanation-notebook-v1') throw new DOMException('Denied', 'SecurityError')
      return setItem.call(this, key, value)
    }
  })
  await page.goto('/explanations?note=3')
  await page.getByRole('button', { name: 'Lưu chú thích 3' }).click()
  await page.getByRole('link', { name: 'Sổ tự ôn' }).click()
  await expect(page.getByText('Trình duyệt chưa lưu được sổ.', { exact: false })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Chú thích 3', exact: true })).toBeVisible()
})
