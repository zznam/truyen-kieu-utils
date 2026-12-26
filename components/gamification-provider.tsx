'use client'

import { createContext, useCallback, useContext, type ReactNode } from 'react'
import { useLocalDay } from '@/hooks/use-local-day'
import { useLocalStore } from '@/hooks/use-local-store'
import {
  ADVENTURE_STORAGE_KEY,
  applyAdventureEvent,
  buyAdventureItem,
  claimAdventureChapter,
  claimAdventureQuest,
  emptyAdventure,
  equipAdventureItem,
  exportAdventure,
  importAdventure,
  localDay,
  migrateAdventure,
  parseAdventure,
  pinAdventureAchievement,
  setAdventureGoal,
  updateAdventureProfile,
  type AdventureEvent,
  type AdventureState,
} from '@/lib/gamification'

type GamificationContextValue = {
  state: AdventureState
  ready: boolean
  storageAvailable: boolean
  today: string
  track: (event: AdventureEvent) => boolean
  claimQuest: (id: string) => boolean
  claimChapter: (id: string) => boolean
  buy: (id: string) => boolean
  equip: (id: string) => boolean
  pinAchievement: (id: string | null) => boolean
  updateProfile: (change: Partial<AdventureState['profile']>) => boolean
  setGoal: (value: number) => boolean
  importProgress: (raw: string, expected: AdventureState) => boolean
  exportProgress: () => string
  resetProgress: (expected: AdventureState) => boolean
}
const GamificationContext = createContext<GamificationContextValue | null>(null)

export function GamificationProvider({ children }: { children: ReactNode }) {
  const {
    state,
    ready,
    storageAvailable,
    update: mutate,
    replace,
  } = useLocalStore(ADVENTURE_STORAGE_KEY, emptyAdventure, parseAdventure, migrateAdventure)
  const today = useLocalDay(state)
  const track = useCallback(
    (event: AdventureEvent) => mutate(previous => applyAdventureEvent(previous, event, localDay())),
    [mutate]
  )
  const claimQuest = useCallback(
    (id: string) => mutate(previous => claimAdventureQuest(previous, id, localDay())),
    [mutate]
  )
  const claimChapter = useCallback(
    (id: string) => mutate(previous => claimAdventureChapter(previous, id, localDay())),
    [mutate]
  )
  const buy = useCallback(
    (id: string) => mutate(previous => buyAdventureItem(previous, id, localDay())),
    [mutate]
  )
  const equip = useCallback(
    (id: string) => mutate(previous => equipAdventureItem(previous, id)),
    [mutate]
  )
  const pinAchievement = useCallback(
    (id: string | null) => mutate(previous => pinAdventureAchievement(previous, id)),
    [mutate]
  )
  const updateProfile = useCallback(
    (change: Partial<AdventureState['profile']>) =>
      mutate(previous => updateAdventureProfile(previous, change)),
    [mutate]
  )
  const setGoal = useCallback(
    (value: number) => mutate(previous => setAdventureGoal(previous, value)),
    [mutate]
  )
  const importProgress = useCallback(
    (raw: string, expected: AdventureState) => {
      const parsed = importAdventure(raw)
      return parsed ? replace(expected, parsed) : false
    },
    [replace]
  )
  const exportProgress = useCallback(() => exportAdventure(state), [state])
  const resetProgress = useCallback(
    (expected: AdventureState) => replace(expected, emptyAdventure()),
    [replace]
  )

  return (
    <GamificationContext.Provider
      value={{
        state,
        ready,
        storageAvailable,
        today,
        track,
        claimQuest,
        claimChapter,
        buy,
        equip,
        pinAchievement,
        updateProfile,
        setGoal,
        importProgress,
        exportProgress,
        resetProgress,
      }}
    >
      {children}
    </GamificationContext.Provider>
  )
}

export function useGamification() {
  const value = useContext(GamificationContext)
  if (!value) throw new Error('useGamification requires GamificationProvider')
  return value
}
