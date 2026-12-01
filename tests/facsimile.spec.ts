import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
async function picture(page: Page, tone = '#123456', jpeg = false) {
  const data = await page.evaluate(
    ({ tone, jpeg }) => {
      const canvas = document.createElement('canvas')
      canvas.width = 300
      canvas.height = 200
      const c = canvas.getContext('2d')!
      c.fillStyle = tone
      c.fillRect(0, 0, 300, 200)
      c.fillStyle = '#ad5f4a'
      c.fillRect(0, 0, 70, 50)
      return canvas.toDataURL(jpeg ? 'image/jpeg' : 'image/png').split(',')[1]
    },
    { tone, jpeg }
  )
  return {
    name: jpeg ? 'edition-private.jpg' : 'edition-private.png',
    mimeType: jpeg ? 'image/jpeg' : 'image/png',
    buffer: Buffer.from(data, 'base64'),
  }
}
async function download(page: Page, label: string) {
  const result = page.waitForEvent('download')
  await page.getByRole('button', { name: label, exact: true }).click()
  return (await (await result).path())!
}
test('rotated drag, responsive placement and explicit relink keep the public manifest grounded and private files separate', async ({
  page,
  browser,
}) => {
  await page.setViewportSize({ width: 1200, height: 950 })
  await page.goto('/facsimiles?from=129&to=130')
  const source = await picture(page)
  await page.getByLabel('Chọn ảnh trang sách').setInputFiles(source)
  await expect(page.getByText('Đã mở đúng ảnh trên thiết bị.')).toBeVisible()
  await page.getByLabel('Tên ấn bản').fill('Bản khắc')
  await page.getByLabel('Số hoặc ký hiệu trang').fill('Tờ 12a')
  await page.getByLabel('Ghi chú riêng của trang').fill('ghi riêng trang')
  await page.getByLabel('Ghi chú riêng của vùng').fill('ghi riêng vùng')
  await page.getByLabel('Nhãn vùng').fill('Cột phải')
  await expect(page.getByLabel('Từ dòng')).toHaveValue('129')
  await page.getByRole('button', { name: 'Xoay phải 90°' }).click()
  await page.getByRole('button', { name: 'Vẽ khung bằng cách kéo' }).click()
  const svg = page.locator('svg.fa-image')
  const frame = page.locator('.fa-scroll')
  await frame.scrollIntoViewIfNeeded()
  const bounds = (await svg.boundingBox())!
  // The rotated rect is from (40%,10%) to (80%,40%).
  await page.mouse.move(bounds.x + bounds.width * 0.8, bounds.y + bounds.height * 0.4)
  await page.mouse.down()
  await page.mouse.move(bounds.x + bounds.width * 0.4, bounds.y + bounds.height * 0.1, { steps: 8 })
  await page.mouse.up()
  for (const [name, number] of [
    ['Trái (%)', 10],
    ['Trên (%)', 20],
    ['Rộng (%)', 30],
    ['Cao (%)', 40],
  ] as const)
    expect(Number(await page.getByLabel(name, { exact: true }).inputValue())).toBeCloseTo(number, 0)
  await page.getByRole('button', { name: 'Ghi vùng vào trang' }).click()
  await expect(page.getByRole('button', { name: '1. Cột phải · dòng 129–130' })).toBeVisible()
  await page.setViewportSize({ width: 320, height: 750 })
  await page.getByLabel('Độ phóng đại').selectOption('2')
  // Resizing a desktop page and applying zoom can settle on different rendering frames.
  // The image should become twice the scroll frame width without widening the page.
  await expect
    .poll(() =>
      frame.evaluate(el => {
        const image = el.querySelector('svg')!
        return image.getBoundingClientRect().width / el.clientWidth
      })
    )
    .toBeCloseTo(2, 1)
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  const ratio = await svg.evaluate(el => {
    const marked = el.querySelector('.fa-selected rect')!.getBoundingClientRect()
    const rect = el.getBoundingClientRect()
    return [
      (marked.left - rect.left) / rect.width,
      (marked.top - rect.top) / rect.height,
      marked.width / rect.width,
      marked.height / rect.height,
    ]
  })
  for (const [i, f] of [0.4, 0.1, 0.4, 0.3].entries()) expect(ratio[i]).toBeCloseTo(f, 2)
  const publicPath = await download(page, 'Tải đối chiếu công khai')
  const publicFile = await readFile(publicPath, 'utf8')
  expect(publicFile).not.toMatch(/ghi riêng|edition-private|data:image/)
  expect(publicFile).toContain('Nguyễn Du')
  const recipient = await browser.newPage()
  try {
    await recipient.goto(new URL('/facsimiles', page.url()).href)
    await recipient.getByLabel('Mở đối chiếu công khai').setInputFiles(publicPath)
    await expect(recipient.getByRole('heading', { name: 'Gắn lại ảnh trang sách' })).toBeVisible()
    await recipient
      .getByLabel('Chọn lại đúng ảnh gốc')
      .setInputFiles(await picture(recipient, '#00ff00'))
    await expect(
      recipient.getByRole('status').filter({ hasText: 'Ảnh này khác trang đã ghi' })
    ).toBeVisible()
    await expect(recipient.locator('.fa-image')).toHaveCount(0)
    await recipient
      .getByLabel('Chọn lại đúng ảnh gốc')
      .setInputFiles({ ...source, name: 'renamed.png' })
    await expect(recipient.locator('.fa-zone')).toHaveCount(1)
    await expect(recipient.getByLabel('Ghi chú riêng của vùng')).toHaveValue('')
    await expect(
      recipient.getByRole('link', { name: 'Mở đoạn trong phòng đọc (thẻ mới)' })
    ).toHaveAttribute('href', '/reading-room?from=129&to=130')
  } finally {
    await recipient.close()
  }
  await page.getByLabel('Trái (%)', { exact: true }).fill('')
  await expect(page.getByRole('button', { name: 'Tải đối chiếu công khai' })).toBeDisabled()
  const privatePath = await download(page, 'Tải bản soạn riêng')
  await page.reload()
  await page.getByLabel('Khôi phục bản soạn riêng').setInputFiles(privatePath)
  await expect(page.getByLabel('Trái (%)', { exact: true })).toHaveValue('')
  await expect(page.getByLabel('Ghi chú riêng của trang')).toHaveValue('ghi riêng trang')
  await expect(page.getByLabel('Ghi chú riêng của vùng')).toHaveValue('ghi riêng vùng')
})

test('a keyboard-only region and reading order can be repaired without uploading an image', async ({
  page,
}) => {
  await page.goto('/facsimiles')
  const image = await picture(page)
  await page
    .getByLabel('Chọn ảnh trang sách')
    .setInputFiles({ name: 'x.png', mimeType: 'image/png', buffer: Buffer.from('<svg></svg>') })
  await expect(page.getByRole('status').filter({ hasText: 'Không mở được ảnh' })).toBeVisible()
  await page.getByLabel('Chọn ảnh trang sách').setInputFiles(image)
  await expect(page.locator('.fa-image')).toBeVisible()
  await page.getByLabel('Nhãn vùng').fill('Đầu trang')
  await page.getByLabel('Trái (%)', { exact: true }).fill('95')
  await expect(page.getByRole('button', { name: 'Ghi vùng vào trang' })).toBeDisabled()
  await page.getByLabel('Trái (%)', { exact: true }).fill('12,5')
  await page.getByRole('button', { name: 'Ghi vùng vào trang' }).focus()
  await page.keyboard.press('Enter')
  await page.getByRole('button', { name: 'Soạn vùng mới' }).click()
  await page.getByLabel('Nhãn vùng').fill('Vế tiếp')
  await page.getByRole('button', { name: 'Ghi vùng vào trang' }).click()
  await expect(page.getByText('Khung giao nhau với vùng 1.')).toBeVisible()
  await page.getByRole('button', { name: 'Đưa vùng lên trước' }).click()
  await expect(page.getByRole('button', { name: '1. Vế tiếp · dòng 1–2' })).toBeVisible()
  await page.getByRole('button', { name: 'Hoàn tác thao tác vùng' }).click()
  await expect(page.getByRole('button', { name: '2. Vế tiếp · dòng 1–2' })).toBeVisible()
  await page.getByLabel('Tìm vùng theo nhãn hoặc số dòng').fill('dau')
  await expect(page.getByRole('button', { name: '1. Đầu trang · dòng 1–2' })).toBeVisible()
  await expect(page.getByRole('button', { name: '2. Vế tiếp · dòng 1–2' })).toHaveCount(0)
  await page.getByLabel('Tìm vùng theo nhãn hoặc số dòng').fill('')
  await page.getByRole('button', { name: 'Đọc vùng trước' }).click()
  await expect(page.getByLabel('Trái (%)', { exact: true })).toHaveValue('12.5')
  page.once('dialog', d => d.accept())
  await page.getByRole('button', { name: 'Xóa vùng đang chọn' }).click()
  await expect(page.getByRole('button', { name: '1. Vế tiếp · dòng 1–2' })).toBeVisible()
  await page.getByRole('button', { name: 'Hoàn tác thao tác vùng' }).click()
  await expect(page.getByRole('button', { name: '1. Đầu trang · dòng 1–2' })).toBeVisible()
})

test('JPEG EXIF orientation is applied before saving the coordinate reference', async ({
  page,
}) => {
  await page.goto('/facsimiles')
  const jpeg = await picture(page, '#123456', true)
  // APP1, TIFF little endian: orientation 6 rotates the stored 300x200 raster clockwise.
  const exif = Buffer.from(
    'ffe1002245786966000049492a0008000000010012010300010000000600000000000000',
    'hex'
  )
  const buffer = Buffer.concat([jpeg.buffer.subarray(0, 2), exif, jpeg.buffer.subarray(2)])
  await page.getByLabel('Chọn ảnh trang sách').setInputFiles({ ...jpeg, buffer })
  await expect(page.getByText('Ảnh gốc: 200 × 300 px · đã mở.')).toBeVisible()
  await expect(page.locator('svg.fa-image')).toHaveAttribute('viewBox', '0 0 200 300')
})
