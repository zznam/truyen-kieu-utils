import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test('source handoff preserves a combined line, splits time by words, and undoes a merge', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 760 })
  await page.goto('/captions?from=129&to=130')
  await expect(page.getByRole('heading', { name: 'Phụ đề ngâm Kiều' })).toBeVisible()
  await expect(page.getByLabel('Mốc ra', { exact: true })).toHaveValue('00:00:07.000')
  await page.getByText('Chia thẻ theo tiếng', { exact: true }).click()
  await page.getByLabel('Tách sau tiếng').selectOption('6')
  await page.getByRole('button', { name: 'Tách thành hai thẻ' }).click()
  await expect(page.getByLabel('Thẻ đang sửa').locator('option')).toHaveCount(3)
  await expect(page.getByLabel('Mốc ra', { exact: true })).toHaveValue('00:00:03.000')
  await page.getByRole('button', { name: 'Ghép với thẻ sau' }).click()
  await expect(page.getByLabel('Thẻ đang sửa').locator('option')).toHaveCount(2)
  await page.getByRole('button', { name: 'Hoàn tác' }).click()
  await expect(page.getByLabel('Thẻ đang sửa').locator('option')).toHaveCount(3)
  await page.getByLabel('Thẻ đang sửa').selectOption('1')
  await expect(page.getByRole('link', { name: 'Dòng 129 trong phòng đọc' })).toHaveAttribute(
    'href',
    '/reading-room?from=129&to=129&at=129'
  )
  await page.getByRole('button', { name: 'Đến đầu thẻ' }).click()
  await expect(page.getByLabel('Phụ đề tại vị trí xem trước')).toContainText('Tạ lòng')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})
test('downloads both interchange formats, imports a valid edit, rejects a different verse, restores the backup', async ({
  page,
}) => {
  await page.goto('/captions')
  for (const format of ['SRT', 'WebVTT']) {
    const pending = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Tải phụ đề ' + format }).click()
    const file = await pending
    expect(file.suggestedFilename()).toContain('Nguyen-Du_Truyen-Kieu_dong-1-2')
    const text = await readFile((await file.path())!, 'utf8')
    expect(text).toContain('Trăm năm trong cõi người ta,')
    if (format === 'SRT') {
      const shifted = text.replace('00:00:00,000', '00:00:00,321')
      await page
        .getByLabel('Nhập thời gian từ SRT hoặc WebVTT')
        .setInputFiles({ name: 'time.srt', mimeType: 'text/plain', buffer: Buffer.from(shifted) })
      await expect(page.getByLabel('Mốc vào', { exact: true })).toHaveValue('00:00:00.321')
    } else {
      const native = await page.evaluate(async payload => {
        const url = URL.createObjectURL(new Blob([payload], { type: 'text/vtt' }))
        const video = document.createElement('video')
        const track = document.createElement('track')
        const loaded = new Promise<void>((resolve, reject) => {
          track.onload = () => resolve()
          track.onerror = () => reject(new Error('Native WebVTT load failed'))
        })
        try {
          track.kind = 'subtitles'
          track.srclang = 'vi'
          track.src = url
          video.append(track)
          document.body.append(video)
          track.track.mode = 'hidden'
          await loaded
          return Array.from(track.track.cues ?? [], c => ({
            start: c.startTime,
            end: c.endTime,
            text: (c as VTTCue).text,
          }))
        } finally {
          video.remove()
          URL.revokeObjectURL(url)
        }
      }, text)
      expect(native).toEqual([
        { start: 0.321, end: 3, text: 'Trăm năm trong cõi người ta,' },
        { start: 3, end: 7, text: 'Chữ tài chữ mệnh khéo là ghét nhau' },
      ])
    }
  }
  const backupPending = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải dự án JSON' }).click()
  const backup = await (await backupPending).path()
  await page.getByLabel('Nhập thời gian từ SRT hoặc WebVTT').setInputFiles({
    name: 'bad.srt',
    mimeType: 'text/plain',
    buffer: Buffer.from('1\n00:00:00,000 --> 00:00:01,000\nLời khác'),
  })
  await expect(page.getByRole('status').filter({ hasText: 'không khớp nguyên văn' })).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('Mốc vào', { exact: true })).toHaveValue('00:00:00.000')
  await page.getByLabel('Khôi phục dự án JSON').setInputFiles(backup!)
  await expect(page.getByLabel('Mốc vào', { exact: true })).toHaveValue('00:00:00.321')
})

function silentWav(seconds: number) {
  const bytes = seconds * 8000
  const buffer = Buffer.alloc(44 + bytes, 128)
  buffer.write('RIFF', 0)
  buffer.writeUInt32LE(36 + bytes, 4)
  buffer.write('WAVEfmt ', 8)
  buffer.writeUInt32LE(16, 16)
  buffer.writeUInt16LE(1, 20)
  buffer.writeUInt16LE(1, 22)
  buffer.writeUInt32LE(8000, 24)
  buffer.writeUInt32LE(8000, 28)
  buffer.writeUInt16LE(1, 32)
  buffer.writeUInt16LE(8, 34)
  buffer.write('data', 36)
  buffer.writeUInt32LE(bytes, 40)
  return buffer
}
test('local WAV preview stops at the selected cue boundary and captures its live position', async ({
  page,
}) => {
  await page.goto('/captions')
  await page.getByLabel('Mốc ra', { exact: true }).fill('00:00:00.300')
  await page.getByRole('button', { name: 'Áp dụng hai mốc' }).click()
  await page
    .getByLabel('Bản ngâm trên thiết bị')
    .setInputFiles({ name: 'im-lang.wav', mimeType: 'audio/wav', buffer: silentWav(2) })
  await expect(
    page.getByRole('status').filter({ hasText: 'Phụ đề kết thúc sau âm thanh' })
  ).toBeVisible()
  await page.getByLabel('Tốc độ nghe').selectOption('0.75')
  await page.getByRole('button', { name: 'Nghe riêng thẻ' }).click()
  await expect
    .poll(() =>
      page.locator('audio').evaluate((el: HTMLAudioElement) => ({
        time: Math.round(el.currentTime * 1000),
        paused: el.paused,
      }))
    )
    .toEqual({ time: 300, paused: true })
  await expect(page.getByLabel('Phụ đề tại vị trí xem trước')).toHaveText('Khoảng trống phụ đề')
  await page.getByLabel('Thẻ đang sửa').selectOption('1')
  await page.getByRole('button', { name: 'Chốt vị trí làm mốc vào' }).click()
  await expect(page.getByLabel('Mốc vào', { exact: true })).toHaveValue('00:00:00.300')
  await page.getByRole('button', { name: 'Gỡ âm thanh' }).click()
  await expect(page.locator('audio')).toHaveCount(0)
})

test('frame sampling reveals a short cue between native timeupdate events', async ({ page }) => {
  await page.goto('/captions')
  const project = {
    version: 1,
    range: { start: 1, end: 2 },
    cues: [
      { start: 0, end: 1000, until: 6 },
      { start: 1010, end: 1018, until: 14 },
    ],
  }
  await page
    .getByLabel('Khôi phục dự án JSON')
    .setInputFiles({
      name: 'ngan.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(project)),
    })
  await expect(page.getByRole('status').filter({ hasText: 'Đã mở tệp' })).toBeVisible()
  await page
    .getByLabel('Bản ngâm trên thiết bị')
    .setInputFiles({ name: 'mau.wav', mimeType: 'audio/wav', buffer: silentWav(2) })
  const media = page.locator('audio')
  // Hold a media sample between successive frames. No timeupdate is dispatched.
  await media.evaluate((el: HTMLAudioElement) => {
    Object.defineProperty(el, 'paused', { configurable: true, get: () => false })
    Object.defineProperty(el, 'currentTime', { configurable: true, get: () => 1.013 })
    el.dispatchEvent(new Event('play'))
  })
  const preview = page.getByLabel('Phụ đề tại vị trí xem trước')
  await expect(preview).toHaveText('Chữ tài chữ mệnh khéo là ghét nhau')
  await media.evaluate((el: HTMLAudioElement) =>
    Object.defineProperty(el, 'currentTime', { configurable: true, get: () => 1.02 })
  )
  await expect(preview).toHaveText('Khoảng trống phụ đề')
})

test('a hidden tab pauses an ongoing single-cue audition before its scheduled end', async ({
  page,
}) => {
  await page.goto('/captions')
  await page
    .getByLabel('Bản ngâm trên thiết bị')
    .setInputFiles({ name: 'mau.wav', mimeType: 'audio/wav', buffer: silentWav(5) })
  await page.getByRole('button', { name: 'Nghe riêng thẻ' }).click()
  const media = page.locator('audio')
  await expect.poll(() => media.evaluate((el: HTMLAudioElement) => el.paused)).toBe(false)
  const time = await media.evaluate((el: HTMLAudioElement) => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true })
    document.dispatchEvent(new Event('visibilitychange'))
    return { paused: el.paused, time: el.currentTime }
  })
  expect(time.paused).toBe(true)
  expect(time.time).toBeLessThan(3)
})

test('reopening identical split subtitles preserves undo history and locks edits during a file read', async ({
  page,
}) => {
  await page.goto('/captions')
  await page.getByText('Chia thẻ theo tiếng', { exact: true }).click()
  await page.getByLabel('Tách sau tiếng').selectOption('2')
  await page.getByRole('button', { name: 'Tách thành hai thẻ' }).click()
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Tải phụ đề SRT' }).click()
  const saved = await (await pending).path()
  await page.evaluate(() => {
    const read = File.prototype.text
    File.prototype.text = async function () {
      await new Promise<void>(resolve =>
        window.addEventListener('captions-release-read', () => resolve(), { once: true })
      )
      return read.call(this)
    }
  })
  await page.getByLabel('Nhập thời gian từ SRT hoặc WebVTT').setInputFiles(saved!)
  await expect(page.getByLabel('Mốc vào', { exact: true })).toBeDisabled()
  await page.evaluate(() => window.dispatchEvent(new Event('captions-release-read')))
  await expect(page.getByLabel('Mốc vào', { exact: true })).toBeEnabled()
  await page.getByRole('button', { name: 'Hoàn tác' }).click()
  await expect(page.getByLabel('Thẻ đang sửa').locator('option')).toHaveCount(2)
})
