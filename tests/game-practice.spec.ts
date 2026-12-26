import { expect, test, type Page } from '@playwright/test'
import {
  applyResult,
  emptyProgress,
  GAME_STORAGE_KEY,
  type GameProgress,
} from '../lib/game-progress'
import { createQuestions } from '../lib/games'

const today = '2026-01-01'
const first = applyResult(emptyProgress(), {
  id: 'practice',
  mode: 'missing',
  date: today,
  correct: 5,
  score: 50,
})

async function seed(page: Page, progress: GameProgress) {
  await page.clock.setFixedTime(new Date(2026, 0, 1, 12))
  await page.addInitScript(
    ({ key, progress }) => {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, JSON.stringify(progress))
    },
    { key: GAME_STORAGE_KEY, progress }
  )
}

test('the play guide links to the next distinct game and leaves the saved results alone', async ({
  page,
}) => {
  await seed(page, first)
  await page.setViewportSize({ width: 320, height: 800 })
  await page.goto('/play')
  const guide = page.getByRole('region', { name: 'Gợi ý hôm nay' })
  await expect(guide.getByRole('heading')).toHaveText('Nối câu Kiều')
  await expect(
    page.getByRole('link', { name: 'Luyện tập cho nhiệm vụ Đổi một cách chơi' })
  ).toHaveAttribute('href', '/play/continuation')
  const start = guide.getByRole('link', { name: 'Luyện 5 câu' })
  await start.focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/play\/continuation$/)
  expect(
    await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), GAME_STORAGE_KEY)
  ).toEqual(first)
})

test('a new bonus takes priority over review and claiming it updates guidance in both tabs', async ({
  page,
  context,
}) => {
  const review = [
    { mode: 'missing' as const, verseId: createQuestions('missing', 'practice')[0].passage[0].id },
  ]
  const saved = { ...first, review }
  await seed(page, saved)
  await page.goto('/play')
  const guide = page.getByRole('region', { name: 'Gợi ý hôm nay' })
  await expect(guide.getByRole('link', { name: 'Mở sổ ôn' })).toHaveAttribute(
    'href',
    '/play/review'
  )
  const other = await context.newPage()
  await other.goto('/play')
  const complete = applyResult(saved, {
    id: 'second',
    mode: 'order',
    date: today,
    score: 50,
    correct: 5,
  })
  await other.evaluate(({ key, progress }) => localStorage.setItem(key, JSON.stringify(progress)), {
    key: GAME_STORAGE_KEY,
    progress: complete,
  })
  await guide.getByRole('link', { name: 'Đến phần thưởng' }).click()
  const claim = page.getByRole('button', { name: 'Nhận 20 XP' })
  await expect(claim).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(guide.getByRole('link', { name: 'Mở sổ ôn' })).toBeVisible()
  await expect(other.getByRole('button', { name: 'Đã nhận thưởng hôm nay' })).toBeDisabled()
  expect(
    await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), GAME_STORAGE_KEY)
  ).toMatchObject({ xp: 120, sessions: 2, review })
  await other.close()
})

test('finishing the day gives a stopping point until the local date rolls over', async ({
  page,
}) => {
  const progress = applyResult(first, {
    id: 'daily',
    mode: 'daily',
    date: today,
    score: 50,
    correct: 5,
  })
  const completed = applyResult(progress, {
    id: 'order',
    mode: 'order',
    date: today,
    score: 50,
    correct: 5,
  })
  await seed(page, completed)
  await page.goto('/play')
  await page.getByRole('button', { name: 'Nhận 20 XP' }).click()
  const guide = page.getByRole('region', { name: 'Gợi ý hôm nay' })
  await expect(guide.getByRole('heading')).toHaveText('Hẹn bạn ngày mai.')
  await expect(guide.getByRole('link', { name: 'Khám phá mười trò chơi' })).toHaveAttribute(
    'href',
    '/play/arcade'
  )
  await page.clock.setFixedTime(new Date(2026, 0, 2, 0, 1))
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await expect(guide.getByRole('link', { name: 'Đón thử thách hôm nay' })).toHaveAttribute(
    'href',
    '/play/daily'
  )
  await expect(page.getByRole('button', { name: 'Nhận 20 XP' })).toBeDisabled()
})

test('journal compares seven-day windows, filters scores and opens today’s set for past daily results', async ({
  page,
}) => {
  const oldDaily = applyResult(first, {
    id: 'old',
    mode: 'daily',
    date: '2025-12-25',
    score: 10,
    correct: 1,
  })
  const progress = applyResult(oldDaily, {
    id: 'more',
    mode: 'missing',
    date: today,
    score: 20,
    correct: 3,
  })
  await seed(page, progress)
  await page.setViewportSize({ width: 320, height: 800 })
  await page.goto('/play/journey')
  await expect(page.getByRole('heading', { name: '1/7 ngày cùng thơ' })).toBeVisible()
  await expect(page.getByText('Bảy ngày trước đó · 1/7 ngày cùng thơ')).toBeVisible()
  await expect(page.locator('li[aria-current="date"]')).toContainText('Đúng 8/10')
  const journal = page.getByRole('region', { name: 'Lượt chơi gần đây' })
  const filter = journal.getByRole('combobox', { name: 'Lọc theo trò chơi' })
  await expect(journal.getByRole('status')).toContainText('3 lượt · Đúng 9/15 câu 60%')
  await filter.selectOption('missing')
  await expect(journal.getByRole('listitem')).toHaveCount(2)
  await expect(journal.getByRole('status')).toContainText('2 lượt · Đúng 8/10 câu 80%')
  await filter.selectOption('order')
  await expect(journal.getByRole('status')).toHaveText('Chưa có lượt phù hợp.')
  await expect(journal.getByRole('link', { name: 'Xếp lại lời thơ' })).toHaveAttribute(
    'href',
    '/play/order'
  )
  await filter.selectOption('daily')
  await expect(journal.getByRole('status')).toContainText('1 lượt · Đúng 1/5 câu 20%')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(
    true
  )
  await journal.getByRole('link', { name: 'Mở thử thách hôm nay' }).click()
  await expect(page).toHaveURL(/\/play\/daily$/)
})
