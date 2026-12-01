import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test('a shared scene remains hidden until its full excerpt is unlocked, and a private itinerary survives a tighter limit', async ({
  page,
}) => {
  await page.goto('/atlas?scene=3210')
  const detail = page.getByRole('article', { name: 'Cảnh đang đọc' })
  await expect(detail).not.toContainText('Cuốn dây đàn')
  await expect(page.getByText('Cảnh trong liên kết nằm ngoài giới hạn đọc hiện tại.')).toBeVisible()
  await page.getByRole('button', { name: 'Cho phép mở đến dòng 3227' }).click()
  await expect(detail.getByRole('heading', { name: 'Cuốn dây đàn' })).toBeVisible()
  await detail.getByRole('button', { name: 'Thêm vào lộ trình' }).click()
  await detail.getByRole('button', { name: 'Đánh dấu đã đọc' }).click()
  await page.getByRole('button', { name: /Dòng 11–18.*Ba chị em/ }).click()
  await detail.getByRole('button', { name: 'Thêm vào lộ trình' }).click()
  await page.getByLabel('Dòng cuối được tiết lộ').fill('149')
  await page.getByRole('button', { name: 'Áp dụng giới hạn' }).click()
  await page.getByRole('button', { name: 'Lộ trình', exact: true }).click()
  await expect(page.locator('.atlas-plan li')).toHaveCount(1)
  const event = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải lộ trình kèm dẫn chứng' }).click()
  const content = await readFile((await (await event).path())!, 'utf8')
  expect(content).toContain('Nguyễn Du, Truyện Kiều')
  expect(content).not.toContain('Cuốn dây đàn')
  await page.reload()
  await page.getByRole('button', { name: 'Mở toàn bộ cốt truyện' }).click()
  await page.getByRole('button', { name: 'Lộ trình', exact: true }).click()
  await expect(page.locator('.atlas-plan li')).toHaveCount(2)
  await page.locator('.atlas-plan li').last().getByRole('button', { name: 'Đưa lên' }).click()
  await expect(page.locator('.atlas-plan li').first()).toContainText('Ba chị em')
})

test('navigate character threads, compare two sources, and review missed chronology questions', async ({
  page,
}) => {
  await page.goto('/atlas')
  await page.getByRole('button', { name: 'Nhân vật', exact: true }).click()
  await page.getByLabel('Theo nhân vật').selectOption('kim')
  await page.getByLabel('Đối chiếu với').selectOption('quan')
  await expect(page.getByRole('heading', { name: 'Hành trình của Kim Trọng' })).toBeVisible()
  await page.getByRole('button', { name: 'Đối chiếu cảnh', exact: true }).click()
  await page.getByLabel('Cảnh thứ hai').selectOption('140')
  await expect(page.getByText('Hai mốc mở đầu cách nhau 129 dòng trong bản văn.')).toBeVisible()
  await page.getByRole('button', { name: 'Luyện nhớ', exact: true }).click()
  await page.getByRole('button', { name: 'Khách xuống ngựa', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Cảnh cần xem lại trong lượt này' })).toBeVisible()
  await page.getByRole('button', { name: 'Xem căn cứ trong cảnh' }).click()
  await expect(
    page.getByRole('article', { name: 'Cảnh đang đọc' }).getByRole('heading')
  ).toHaveText('Ba chị em họ Vương')
  await page.getByRole('link', { name: 'Mở đoạn trong phòng đọc' }).click()
  await expect(page).toHaveURL(/reading-room\?from=11&to=18&at=11/)
})

test('the selected reading-room excerpt prefills each activity without creating any work', async ({
  page,
}) => {
  await page.goto('/reading-room?from=129&to=132&at=131')
  const recall = page.getByLabel('Đoạn thơ bạn nhớ')
  await recall.fill('Lời đang nhớ chưa gửi')
  await page.getByText('Dùng đoạn dòng 129–132 cho hoạt động khác').click()
  for (const [path, label, first, last] of [
    ['translation', 'Mở đoạn trong xưởng đối dịch', 'Dòng đầu', 'Dòng cuối'],
    ['recitation', 'Tập ngâm đoạn đã chọn', 'Từ dòng', 'Đến dòng'],
    ['reading-circle', 'Thảo luận đoạn đã chọn', 'Từ dòng', 'Đến dòng'],
    ['marginalia', 'Chú giải cụm thơ', 'Từ dòng', 'Đến dòng'],
    ['collation', 'Đối chiếu dị bản của đoạn', 'Từ dòng', 'Đến dòng'],
    ['essay', 'Dùng đoạn làm dẫn chứng', 'Dòng trích đầu', 'Dòng trích cuối'],
    ['reading-plan', 'Lập lịch đọc cho đoạn', 'Từ dòng', 'Đến dòng'],
  ]) {
    const opened = page.waitForEvent('popup')
    await page.getByRole('link', { name: label }).click()
    const companion = await opened
    await expect(companion).toHaveURL(
      url => url.pathname === '/' + path && url.search === '?from=129&to=132'
    )
    await expect(companion.getByRole('spinbutton', { name: first, exact: true })).toHaveValue('129')
    await expect(companion.getByRole('spinbutton', { name: last, exact: true })).toHaveValue('132')
    await companion.close()
    await expect(recall).toHaveValue('Lời đang nhớ chưa gửi')
  }
})

test('an unlocked scene opened by link resumes after visiting its source excerpt', async ({
  page,
}) => {
  await page.goto('/atlas?scene=140')
  const detail = page.getByRole('article', { name: 'Cảnh đang đọc' })
  await expect(detail.getByRole('heading')).toHaveText('Khách xuống ngựa')
  await detail.getByRole('link', { name: 'Mở đoạn trong phòng đọc' }).click()
  await expect(page).toHaveURL(/from=140&to=149/)
  await page.goto('/atlas')
  await expect(detail.getByRole('heading')).toHaveText('Khách xuống ngựa')
})
