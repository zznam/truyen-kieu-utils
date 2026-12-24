'use client'

import { createContext, useContext, type ReactNode } from 'react'
import {
  applyResult,
  claimMissionBonus,
  emptyProgress,
  GAME_STORAGE_KEY,
  readStoredProgress,
  type GameResult,
  type GameProgress,
} from '@/lib/game-progress'

import { useLocalStore } from '@/hooks/use-local-store'
import { updateReview, type Outcome } from '@/lib/game-journey'
import { localDateKey } from '@/lib/games'
import { useGamification } from './gamification-provider'

const GameContext = createContext<{
  progress: GameProgress
  ready: boolean
  storageAvailable: boolean
  record: (result: GameResult) => number
  reviewAnswers: (outcomes: Outcome[]) => void
  claimBonus: () => number
}>({
  progress: emptyProgress(),
  ready: false,
  storageAvailable: true,
  record: () => 0,
  reviewAnswers: () => {},
  claimBonus: () => 0,
})
export function GameProvider({ children }: { children: ReactNode }) {
  const { track } = useGamification()
  const {
    state: progress,
    ready,
    storageAvailable,
    update: changeProgress,
  } = useLocalStore(GAME_STORAGE_KEY, emptyProgress, readStoredProgress)
  function update(transform: (previous: GameProgress) => GameProgress) {
    let earned = 0
    changeProgress(previous => {
      const next = transform(previous)
      earned = next.xp - previous.xp
      return next
    })
    return earned
  }
  const record = (result: GameResult) => {
    let accepted = false
    const earned = update(previous => {
      const next = applyResult(previous, result)
      accepted = next !== previous
      return next
    })
    if (accepted)
      track({
        type: 'session',
        id: `classic:${result.id}`,
        mode: result.mode,
        correct: result.correct,
        total: 5,
        hints: result.outcomes?.filter(outcome => outcome.hinted).length ?? 0,
        verseIds:
          result.outcomes
            ?.filter(outcome => outcome.correct && !outcome.hinted)
            .map(outcome => outcome.verseId) ?? [],
      })
    return earned
  }
  const reviewAnswers = (outcomes: Outcome[]) => {
    let recovered: number[] = []
    update(previous => {
      recovered = outcomes
        .filter(
          outcome =>
            outcome.correct &&
            !outcome.hinted &&
            previous.review.some(
              item => item.verseId === outcome.verseId && item.mode === outcome.mode
            )
        )
        .map(outcome => outcome.verseId)
      return { ...previous, review: updateReview(previous.review, outcomes) }
    })
    if (recovered.length) track({ type: 'review', id: crypto.randomUUID(), verseIds: recovered })
  }
  const claimBonus = () => update(previous => claimMissionBonus(previous, localDateKey()))
  return (
    <GameContext.Provider
      value={{ progress, ready, storageAvailable, record, reviewAnswers, claimBonus }}
    >
      {children}
    </GameContext.Provider>
  )
}
export const useGameProgress = () => useContext(GameContext)
