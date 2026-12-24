import { dailyPassage, passageText } from './kieu'
import { recentDays } from './game-journey'

export function dailyReadings(today: string) {
  // recentDays yields civil dates. Parse each at local noon so a UTC offset
  // cannot move the selection to the previous evening.
  return recentDays(today)
    .reverse()
    .map(day => ({
      day,
      passage: dailyPassage(new Date(day + 'T12:00:00')),
    }))
}

export function dailyReadingText(today: string) {
  return dailyReadings(today)
    .reverse()
    .map(({ day, passage }) => day + '\n' + passageText(passage))
    .join('\n\n')
}
