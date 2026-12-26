import { dailyMissions, type HistoryItem } from './game-journey'
import type { GameProgress } from './game-progress'
import { gameModes, ROUND_COUNT, type GameMode, type PlayMode } from './games'
import { DAYS_PER_WEEK, recentDays } from './local-day'

export const practiceModes = Object.keys(gameModes) as GameMode[]

export function sessionSummary(history: HistoryItem[], mode: PlayMode | 'all') {
  const sessions = mode === 'all' ? history : history.filter(item => item.mode === mode)
  const correct = sessions.reduce((count, item) => count + item.correct, 0)
  const total = sessions.length * ROUND_COUNT
  return { sessions, correct, total, accuracy: total ? Math.round((correct / total) * 100) : null }
}

// A new mode can advance both remaining missions. Explore unseen modes first,
// then revisit the lowest fraction of correct answers in the retained journal.
function nextMode(history: HistoryItem[], exclude: GameMode[]) {
  const eligible = practiceModes.filter(mode => !exclude.includes(mode))
  const options = eligible.map(mode => {
    const { correct, total } = sessionSummary(history, mode)
    return { mode, correct, total, rate: total ? correct / total : -1 }
  })
  return options.sort((a, b) => a.rate - b.rate || a.total - b.total)[0]
}

type Suggestion =
  | { kind: 'claim' }
  | { kind: 'review' }
  | { kind: 'daily' }
  | { kind: 'done' }
  | {
      kind: 'practice'
      mode: GameMode
      correct: number
      total: number
      remaining: number
      changeMode: boolean
    }

export function practicePlan(progress: GameProgress, today: string) {
  const activity = progress.activity.find(day => day.date === today)
  const dailyPlayed = progress.dailyDates.includes(today)
  const missions = dailyMissions(activity)
  const [session, recall, variety] = missions
  const complete = missions.every(mission => mission.value === mission.target)
  const changeMode = variety.value < variety.target
  const { mode, correct, total } = nextMode(
    progress.history,
    changeMode ? (activity?.modes ?? []) : []
  )

  // The review notebook never advances classic missions. Keep their practice
  // links useful even when reviewing is the suggested next step.
  const tasks = missions.map(mission => ({
    ...mission,
    mode: mission.id === 'session' && !dailyPlayed ? ('daily' as const) : mode,
  }))

  let suggestion: Suggestion
  if (complete && !activity?.claimed) suggestion = { kind: 'claim' }
  else if (progress.review.length) suggestion = { kind: 'review' }
  else if (!dailyPlayed && (session.value === 0 || complete)) suggestion = { kind: 'daily' }
  else if (complete) suggestion = { kind: 'done' }
  else {
    suggestion = {
      kind: 'practice',
      mode,
      correct,
      total,
      remaining: recall.target - recall.value,
      changeMode,
    }
  }
  return { dailyPlayed, claimed: !!activity?.claimed, complete, tasks, suggestion }
}

export type PracticePlan = ReturnType<typeof practicePlan>

export function weeklyPractice(progress: GameProgress, today: string) {
  // The dates list includes historic activity before per-day scores existed.
  // The 20 most recent results may all belong to the same day.
  const active = new Set(progress.dates)
  const days = recentDays(today).map(date => ({
    date,
    active: active.has(date),
    activity: progress.activity.find(day => day.date === date),
  }))
  const activeDays = days.filter(day => day.active).length
  const previousDays = recentDays(today, DAYS_PER_WEEK).filter(date => active.has(date)).length
  return { days, activeDays, previousDays }
}
