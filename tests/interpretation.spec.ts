import { expect, test, type Page } from '@playwright/test'

const endpoint = '**/api/analyze-lay-kieu'
const draft = 'Một câu hỏi thử nghiệm'
const interpretation = (page: Page) => page.locator('.interpretation')
const submit = (page: Page) => interpretation(page).getByRole('button')
const consent = (page: Page) => page.getByRole('checkbox', { name: /Gửi kèm tâm sự của tôi/ })

async function draw(page: Page) {
  await page.goto('/divination')
  await page.locator('#question').fill(draft)
  await page.getByRole('button', { name: 'Đón nhận câu Kiều' }).click()
  await expect(consent(page)).toBeVisible()
  await expect(consent(page)).not.toBeChecked()
}

test('a reflection requires opt-in for each draft and passage, and generated images stay unloaded', async ({
  page,
}) => {
  const requests: Array<{ text: string; question?: string }> = []
  let images = 0
  await page.route('**/unwanted-image.png', async route => {
    images++
    await route.abort()
  })
  await page.route(endpoint, async route => {
    requests.push(route.request().postDataJSON())
    await route.fulfill({
      json: {
        success: true,
        data: '**Gợi ý đọc thơ** ![ảnh](https://example.invalid/unwanted-image.png)',
      },
    })
  })
  await page.setViewportSize({ width: 320, height: 670 })
  await draw(page)
  expect(requests).toHaveLength(0)
  await submit(page).click()
  await expect(interpretation(page).locator('strong')).toHaveText('Gợi ý đọc thơ')
  expect(requests).toHaveLength(1)
  expect(Object.keys(requests[0])).toEqual(['text'])
  expect(requests[0].text).not.toContain(draft)
  await expect(interpretation(page).locator('img')).toHaveCount(0)
  await consent(page).check()
  await expect(interpretation(page).locator('strong')).toHaveCount(0)
  expect(requests).toHaveLength(1)
  await submit(page).click()
  await expect(interpretation(page).locator('strong')).toHaveText('Gợi ý đọc thơ')
  expect(requests[1]).toEqual({ text: requests[0].text, question: draft })
  await page.locator('#question').fill(draft + ' mới')
  await expect(consent(page)).not.toBeChecked()
  await expect(interpretation(page).locator('strong')).toHaveCount(0)
  await consent(page).check()
  await page.getByRole('button', { name: 'Gieo một duyên mới' }).click()
  await expect(consent(page)).not.toBeChecked()
  await expect(page.locator('#question')).toHaveValue(draft + ' mới')
  expect(requests).toHaveLength(2)
  expect(images).toBe(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})

for (const stop of ['cancel', 'timeout']) {
  test(`a late response after ${stop} cannot replace a new interpretation`, async ({ page }) => {
    // Hold the first result after parsing so aborting fetch alone cannot discard it.
    await page.addInitScript(() => {
      const read = Response.prototype.json
      let first = true
      Response.prototype.json = async function () {
        const result = await read.call(this)
        if (first && this.url.endsWith('/api/analyze-lay-kieu')) {
          first = false
          await new Promise<void>(resolve => {
            window.addEventListener('release-analysis', () => resolve(), { once: true })
            document.documentElement.dataset.analysis = 'waiting'
          })
          document.documentElement.dataset.analysis = 'released'
        }
        return result
      }
    })
    let requests = 0
    await page.route(endpoint, async route => {
      const data = ++requests === 1 ? 'Phản hồi cũ' : 'Phản hồi mới'
      await route.fulfill({ json: { success: true, data } })
    })
    if (stop === 'timeout') await page.clock.install()
    await draw(page)
    await submit(page).click()
    await expect(page.locator('html')).toHaveAttribute('data-analysis', 'waiting')
    const status = interpretation(page).getByRole('status')
    if (stop === 'cancel') {
      await page.getByRole('button', { name: 'Dừng chờ' }).click()
      await expect(status).toContainText('Không thể thu hồi')
    } else {
      await page.clock.runFor(30_000)
      await expect(status).toContainText('chưa phản hồi')
    }
    await submit(page).click()
    await expect(interpretation(page).locator('.markdown')).toHaveText('Phản hồi mới')
    await page.evaluate(() => window.dispatchEvent(new Event('release-analysis')))
    await expect(page.locator('html')).toHaveAttribute('data-analysis', 'released')
    await expect(interpretation(page).locator('.markdown')).toHaveText('Phản hồi mới')
    await expect(page.locator('#question')).toHaveValue(draft)
  })
}

test('unavailable, offline, unreadable and empty responses offer Vietnamese retry feedback', async ({
  page,
}) => {
  let requests = 0
  await page.route(endpoint, async route => {
    switch (++requests) {
      case 1:
        return route.fulfill({ status: 503, body: 'Service unavailable' })
      case 2:
        return route.abort('internetdisconnected')
      case 3:
        return route.fulfill({ contentType: 'text/html', body: '<p>Unexpected proxy response</p>' })
      case 4:
        return route.fulfill({ json: { success: true, data: '   ' } })
      case 5:
        return route.fulfill({ json: { success: true, data: 'Thử lại thành công' } })
      default:
        return route.fulfill({ status: 503 })
    }
  })
  await draw(page)
  for (const message of [
    'chưa được bật',
    'kiểm tra kết nối mạng',
    'Không đọc được phản hồi',
    'Chưa có bình giải',
  ]) {
    await submit(page).click()
    await expect(interpretation(page).getByRole('status')).toContainText(message)
  }
  await submit(page).click()
  await expect(interpretation(page).locator('.markdown')).toHaveText('Thử lại thành công')
  await expect(interpretation(page).getByRole('status')).toHaveCount(0)
  await submit(page).click()
  await expect(interpretation(page).getByRole('status')).toContainText('chưa được bật')
  await expect(interpretation(page).locator('.markdown')).toHaveText('Thử lại thành công')
  await expect(page.locator('#question')).toHaveValue(draft)
})
