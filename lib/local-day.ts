export const DAYS_PER_WEEK = 7

export function localDateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function formatLocalDay(day: string) {
  return day.split('-').reverse().join('/')
}

// Work in calendar days from the device's local date key. Using UTC for the
// arithmetic keeps daylight-saving transitions from skipping or repeating a day.
export function recentDays(today: string, daysAgo = 0) {
  const end = new Date(`${today}T12:00:00Z`)
  if (!Number.isFinite(end.getTime())) return []
  const start = end.getUTCDate() - daysAgo - (DAYS_PER_WEEK - 1)
  return Array.from({ length: DAYS_PER_WEEK }, (_, index) => {
    const day = new Date(end)
    day.setUTCDate(start + index)
    return day.toISOString().slice(0, 10)
  })
}
