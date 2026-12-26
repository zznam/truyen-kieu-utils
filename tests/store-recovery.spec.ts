import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { CITATION_KEY, emptyCitations } from '../lib/citation-ledger'
import { DIALOGUE_KEY, emptyDialogue } from '../lib/dialogue-annotation'
import { LIBRARY_STORAGE_KEY } from '../lib/library'
import { makeArchive } from '../lib/data-center'

async function saveEntry(page: Page, title: string) {
  await page.getByLabel('Tên trong sổ').fill(title)
  await page.getByRole('button', { name: 'Lưu trích dẫn' }).click()
  await expect(page.getByRole('checkbox', { name: title })).toBeVisible()
}

async function openArchive(page: Page) {
  const archive = makeArchive(
    [
      { key: CITATION_KEY, value: emptyCitations() },
      { key: DIALOGUE_KEY, value: emptyDialogue() },
    ],
    '2026-12-27T00:00:00.000Z'
  )
  await page.getByLabel('Chọn bản sao Kiều').setInputFiles({
    name: 'ban-sao.json',
    mimeType: 'application/json',
    buffer: Buffer.from(archive),
  })
}

test('a visit alone leaves an empty library empty, and a newer library survives hydration and edits', async ({
  page,
}) => {
  await page.goto('/full?line=1')
  await expect(page.getByRole('button', { name: 'Lưu đoạn dòng 1', exact: true })).toBeEnabled()
  expect(await page.evaluate(key => localStorage.getItem(key), LIBRARY_STORAGE_KEY)).toBeNull()
  const newer = JSON.stringify({ saved: [2], fontSize: 22, progress: 1, future: 'dữ liệu riêng' })
  await page.evaluate(({ key, newer }) => localStorage.setItem(key, newer), {
    key: LIBRARY_STORAGE_KEY,
    newer,
  })
  await page.reload()
  await expect(page.getByRole('button', { name: 'Bỏ lưu đoạn dòng 1', exact: true })).toBeEnabled()
  await page.getByRole('button', { name: 'Lưu đoạn dòng 3', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Bỏ lưu đoạn dòng 3', exact: true })).toBeVisible()
  expect(await page.evaluate(key => localStorage.getItem(key), LIBRARY_STORAGE_KEY)).toBe(newer)
})

test('memory-only edits survive another tab changing the store, even after that tab returns to the old bytes', async ({
  page,
  context,
}) => {
  await page.addInitScript(key => {
    const original = Storage.prototype.setItem
    let once = true
    Storage.prototype.setItem = function (k, value) {
      if (k === key && once) {
        once = false
        throw new DOMException('Full', 'QuotaExceededError')
      }
      original.call(this, k, value)
    }
    window.addEventListener('storage', e => {
      if (e.key === key)
        document.body.dataset.received = e.newValue === null ? 'removed' : 'changed'
    })
  }, CITATION_KEY)
  await page.goto('/citations?from=1&to=2')
  await saveEntry(page, 'Bản đang mở')
  const warning = page.getByRole('alert').filter({ hasText: 'Bộ nhớ trình duyệt đang gặp lỗi' })
  await expect(warning).toBeVisible()
  const other = await context.newPage()
  await other.goto('/citations')
  await other.evaluate(key => localStorage.setItem(key, '{"version":1,"entries":[]}'), CITATION_KEY)
  await expect(page.locator('body')).toHaveAttribute('data-received', 'changed')
  await saveEntry(page, 'Bản thứ hai')
  await expect(page.getByRole('checkbox', { name: 'Bản đang mở' })).toBeVisible()
  expect(await other.evaluate(key => localStorage.getItem(key), CITATION_KEY)).toBe(
    '{"version":1,"entries":[]}'
  )
  await other.evaluate(key => localStorage.removeItem(key), CITATION_KEY)
  await expect(page.locator('body')).toHaveAttribute('data-received', 'removed')
  await saveEntry(page, 'Bản thứ ba')
  await expect(page.getByRole('checkbox', { name: 'Bản thứ hai' })).toBeVisible()
  await expect(warning).toBeVisible()
  expect(await other.evaluate(key => localStorage.getItem(key), CITATION_KEY)).toBeNull()
  await other.close()
})

test('a transient failed write retries the accumulated edits only when the stored copy stays put', async ({
  page,
}) => {
  await page.addInitScript(key => {
    const original = Storage.prototype.setItem
    Storage.prototype.setItem = function (k, value) {
      if (k === key) {
        Storage.prototype.setItem = original
        throw new DOMException('Full', 'QuotaExceededError')
      }
      original.call(this, k, value)
    }
  }, CITATION_KEY)
  await page.goto('/citations?from=1&to=2')
  await saveEntry(page, 'Bản một')
  expect(await page.evaluate(key => localStorage.getItem(key), CITATION_KEY)).toBeNull()
  await saveEntry(page, 'Bản hai')
  await page.reload()
  for (const title of ['Bản một', 'Bản hai'])
    await expect(page.getByRole('checkbox', { name: title })).toBeVisible()
})

test('a malformed save can be kept separately, never included in the archive or replaced after a stale preview', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 })
  const raw = '{dữ liệu chưa đọc'
  await page.addInitScript(
    ({ key, raw, second }) => {
      localStorage.setItem(key, raw)
      localStorage.setItem(second, '{"version":1,"projects":[]}')
    },
    { key: CITATION_KEY, raw, second: DIALOGUE_KEY }
  )
  await page.goto('/data-center')
  const backup = page.getByRole('region', { name: 'Sao lưu từ trình duyệt' })
  await backup.getByRole('button', { name: /Sẵn sàng/ }).click()
  await backup.getByRole('button', { name: 'Chọn mục hợp lệ đang hiện' }).click()
  await backup.getByRole('button', { name: /Cần kiểm tra/ }).click()
  await expect(backup.getByText('Không đọc được JSON', { exact: false })).toBeVisible()
  await expect(backup.getByRole('status')).toContainText('1 mục đang ẩn (Sổ lời thoại)')
  const downloaded = page.waitForEvent('download')
  await backup.getByRole('button', { name: 'Tải bản sao (1)' }).click()
  const text = await readFile(await (await downloaded).path(), 'utf8')
  expect(JSON.parse(text).entries).toEqual([{ key: DIALOGUE_KEY, value: emptyDialogue() }])
  await backup.getByText('Giữ lại dữ liệu chưa đọc được').click()
  const keep = backup.getByRole('button', { name: 'Tải bản gốc của Sổ trích dẫn' })
  const original = page.waitForEvent('download')
  await keep.click()
  expect(await readFile(await (await original).path(), 'utf8')).toBe(raw)
  await page.evaluate(key => localStorage.setItem(key, '{new'), CITATION_KEY)
  const extra: string[] = []
  page.on('download', file => extra.push(file.suggestedFilename()))
  await keep.click()
  await expect(page.getByRole('status').filter({ hasText: 'Chưa tải bản gốc' })).toBeVisible()
  expect(extra).toEqual([])
  await page.getByRole('link', { name: 'Đến phần khôi phục từ tệp' }).click()
  await expect(page.locator('#restore-heading')).toBeFocused()
  await openArchive(page)
  const restore = page.getByRole('region', { name: 'Khôi phục từ tệp' })
  await expect(restore.getByRole('checkbox', { name: 'Sổ trích dẫn' })).toBeDisabled()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})

test('partial storage access permits healthy backups, prevents a blocked restore and retires stale undo', async ({
  page,
}) => {
  await page.addInitScript(key => {
    const get = Storage.prototype.getItem
    Storage.prototype.getItem = function (k) {
      if (k === key) throw new DOMException('Denied', 'SecurityError')
      return get.call(this, k)
    }
  }, CITATION_KEY)
  await page.goto('/data-center')
  await openArchive(page)
  const restore = page.getByRole('region', { name: 'Khôi phục từ tệp' })
  await expect(restore.getByRole('checkbox', { name: 'Sổ trích dẫn' })).toBeDisabled()
  await expect(restore.getByRole('checkbox', { name: 'Sổ lời thoại' })).toBeChecked()
  await restore.getByRole('button', { name: 'Khôi phục 1 mục đã chọn' }).click()
  await expect(restore.getByRole('button', { name: 'Hoàn tác lượt khôi phục' })).toBeEnabled()
  const backup = page.getByRole('region', { name: 'Sao lưu từ trình duyệt' })
  await backup.getByRole('checkbox', { name: 'Sổ lời thoại' }).check()
  const downloaded = page.waitForEvent('download')
  await backup.getByRole('button', { name: 'Tải bản sao (1)' }).click()
  expect((await downloaded).suggestedFilename()).toContain('sao-luu-kieu-')
  const previous = await page.evaluate(key => {
    const before = localStorage.getItem(key)
    localStorage.removeItem(key)
    return before!
  }, DIALOGUE_KEY)
  await backup.getByRole('button', { name: 'Kiểm tra lại' }).click()
  await expect(restore.getByText(/Không thể hoàn tác vì dữ liệu/)).toBeVisible()
  await page.evaluate(({ key, previous }) => localStorage.setItem(key, previous), {
    key: DIALOGUE_KEY,
    previous,
  })
  await backup.getByRole('button', { name: 'Kiểm tra lại' }).click()
  await expect(restore.getByRole('button', { name: 'Hoàn tác lượt khôi phục' })).toHaveCount(0)
})

test('an entirely blocked browser still lists valid archive entries in a read-only preview', async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Denied', 'SecurityError')
      },
    })
  )
  await page.goto('/data-center')
  await openArchive(page)
  const restore = page.getByRole('region', { name: 'Khôi phục từ tệp' })
  await expect(restore.getByRole('checkbox')).toHaveCount(2)
  await expect(restore.getByRole('checkbox', { disabled: true })).toHaveCount(2)
  await expect(restore.getByRole('button', { name: 'Khôi phục 0 mục đã chọn' })).toBeDisabled()
  await expect(
    page.getByRole('alert').filter({ hasText: 'Bạn vẫn có thể xem tệp sao lưu' })
  ).toBeVisible()
})

test('a library without a font size can be moved, and a one-time failed read retires undo', async ({
  page,
}) => {
  const legacy = { saved: [1], progress: 42 }
  const key = LIBRARY_STORAGE_KEY
  const expected = { ...legacy, fontSize: 22 }
  await page.addInitScript(({ key, legacy }) => localStorage.setItem(key, JSON.stringify(legacy)), {
    key,
    legacy,
  })
  await page.goto('/data-center')
  const backup = page.getByRole('region', { name: 'Sao lưu từ trình duyệt' })
  await backup.getByRole('checkbox', { name: 'Dấu trang và cỡ chữ' }).check()
  const download = page.waitForEvent('download')
  await backup.getByRole('button', { name: 'Tải bản sao (1)' }).click()
  const text = await readFile(await (await download).path(), 'utf8')
  expect(JSON.parse(text).entries).toEqual([{ key, value: expected }])

  await backup.getByRole('button', { name: 'Bỏ chọn sao lưu' }).click()
  await page.evaluate(key => localStorage.removeItem(key), key)
  const restore = page.getByRole('region', { name: 'Khôi phục từ tệp' })
  await restore.getByLabel('Chọn bản sao Kiều').setInputFiles({
    name: 'thu-vien-cu.json',
    mimeType: 'application/json',
    buffer: Buffer.from(makeArchive([{ key, value: legacy }], '2026-12-27T00:00:00.000Z')),
  })
  await restore.getByRole('button', { name: 'Khôi phục 1 mục đã chọn' }).click()
  const undo = restore.getByRole('button', { name: 'Hoàn tác lượt khôi phục' })
  await expect(undo).toBeEnabled()
  await page.evaluate(key => {
    const original = Storage.prototype.getItem
    Storage.prototype.getItem = function (k) {
      if (k === key) {
        Storage.prototype.getItem = original
        throw new DOMException('Unavailable', 'SecurityError')
      }
      return original.call(this, k)
    }
  }, key)
  await undo.click()
  await expect(restore.getByText(/Không thể hoàn tác vì dữ liệu/)).toBeVisible()
  await backup.getByRole('button', { name: 'Kiểm tra lại' }).click()
  await expect(undo).toHaveCount(0)
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), key)).toEqual(expected)
})
