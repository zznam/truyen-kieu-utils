'use client'

import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react'
import { toast } from 'sonner'
import {
  canonicalSavedId,
  changeLibraryFontSize,
  changeLibraryProgress,
  emptyLibrary,
  LIBRARY_STORAGE_KEY,
  migrateBookmarkIds,
  parseLibrary,
  type Library,
} from '@/lib/library'
import { useLocalStore } from '@/hooks/use-local-store'
import { useGamification } from './gamification-provider'
import {
  mergeBookmarks,
  removeBookmarks,
  undoRemoval,
  type BookmarkRemoval,
} from '@/lib/bookmark-exchange'

export { parseLibrary } from '@/lib/library'
const defaults = emptyLibrary()
const LibraryContext = createContext<{
  library: Library
  ready: boolean
  toggleSaved: (id: number) => void
  removeSaved: (ids: number[]) => BookmarkRemoval | null
  undoSaved: (removal: BookmarkRemoval) => boolean
  importBookmarks: (ids: number[]) => number
  setProgress: (id: number) => void
  setFontSize: (size: number) => void
}>({
  library: defaults,
  ready: false,
  toggleSaved: () => {},
  removeSaved: () => null,
  undoSaved: () => false,
  importBookmarks: () => 0,
  setProgress: () => {},
  setFontSize: () => {},
})

export function LibraryProvider({ children }: { children: ReactNode }) {
  const { track } = useGamification()
  const {
    state: library,
    ready,
    storageAvailable,
    update,
  } = useLocalStore(LIBRARY_STORAGE_KEY, emptyLibrary, parseLibrary, migrateBookmarkIds)
  const savedAction = useRef(false)
  useEffect(() => {
    if (!ready || !storageAvailable) return
    try {
      const raw = localStorage.getItem(LIBRARY_STORAGE_KEY)
      if (raw === null) return
      const value = JSON.parse(raw)
      if (JSON.stringify(value.saved) !== JSON.stringify(parseLibrary(value).saved)) {
        // Repair older bookmark IDs once on hydration. update rereads current
        // storage so a newer change in another tab is not replaced by this snapshot.
        update(current => ({ ...current }))
      }
    } catch {
      /* The store keeps usable in-memory state when storage cannot be read. */
    }
  }, [ready, storageAvailable, update])
  useEffect(() => {
    if (!savedAction.current) return
    savedAction.current = false
    if (!storageAvailable)
      toast.info('Trình duyệt không cho phép lưu dữ liệu. Dấu trang chỉ được giữ trong phiên này.')
  }, [library, storageAvailable])
  const toggleSaved = (requestedId: number) => {
    const id = canonicalSavedId(requestedId)
    if (!ready || id === null) return
    const shouldSave = !library.saved.includes(id)
    savedAction.current = true
    let added = false
    update(current => {
      const alreadySaved = current.saved.includes(id)
      // Keep the action shown on the clicked button even if another tab changed
      // the bookmark before this tab received its storage event.
      if (alreadySaved === shouldSave) return current
      added = shouldSave
      return {
        ...current,
        saved: shouldSave ? [...current.saved, id] : current.saved.filter(item => item !== id),
      }
    })
    if (added) track({ type: 'save', id: `save:${id}`, verseId: id })
  }
  return (
    <LibraryContext.Provider
      value={{
        library,
        ready,
        toggleSaved,
        removeSaved: ids => {
          let removal: BookmarkRemoval | null = null
          update(current => {
            removal = removeBookmarks(current, ids)
            if (!removal) return current
            savedAction.current = true
            return { ...current, saved: removal.after }
          })
          return removal
        },
        undoSaved: removal =>
          update(current => {
            const restored = undoRemoval(current, removal)
            if (restored !== current) savedAction.current = true
            return restored
          }),
        importBookmarks: ids => {
          if (!ready) return 0
          let added = 0
          update(current => {
            const merged = mergeBookmarks(current, ids)
            added = merged.saved.length - current.saved.length
            if (added) savedAction.current = true
            return merged
          })
          return added
        },
        setProgress: id => update(current => changeLibraryProgress(current, id)),
        setFontSize: fontSize => update(current => changeLibraryFontSize(current, fontSize)),
      }}
    >
      {children}
    </LibraryContext.Provider>
  )
}
export const useLibrary = () => useContext(LibraryContext)
