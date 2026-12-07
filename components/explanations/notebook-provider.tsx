'use client'

import { createContext, useContext, type ReactNode } from 'react'
import { useLocalStore } from '@/hooks/use-local-store'
import { localDay } from '@/lib/gamification'
import {
  emptyExplanationNotebook,
  EXPLANATION_NOTEBOOK_KEY,
  parseExplanationNotebook,
  saveExplanation,
  type ExplanationNotebook,
} from '@/lib/explanation-notebook'

type NotebookStore = {
  state: ExplanationNotebook
  ready: boolean
  storageAvailable: boolean
  update: (recipe: (state: ExplanationNotebook) => ExplanationNotebook) => boolean
}
const NotebookContext = createContext<NotebookStore | null>(null)

export function NotebookProvider({ children }: { children: ReactNode }) {
  const store = useLocalStore(
    EXPLANATION_NOTEBOOK_KEY,
    emptyExplanationNotebook,
    parseExplanationNotebook
  )
  return <NotebookContext.Provider value={store}>{children}</NotebookContext.Provider>
}

export function useExplanationNotebook() {
  const store = useContext(NotebookContext)
  if (!store) throw new Error('NotebookProvider is required')
  return store
}

export function SaveExplanation({ id, label }: { id: string; label: string }) {
  const { state, ready, update } = useExplanationNotebook()
  const saved = state.cards.some(card => card.id === id)
  return (
    <button
      className="text-button explanation-save"
      disabled={!ready}
      aria-disabled={saved}
      aria-pressed={saved}
      onClick={() => {
        if (!saved) update(state => saveExplanation(state, id, localDay()))
      }}
    >
      {saved ? `Đã lưu ${label}` : `Lưu ${label}`}
    </button>
  )
}
