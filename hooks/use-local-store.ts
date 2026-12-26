'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { readStoredValue, type StoreMigration } from '@/lib/stored-fields'

/** A versioned, validated browser store. Updates stay usable when storage is blocked. */
export function useLocalStore<T>(
  key: string,
  initial: () => T,
  parse: (value: unknown) => T | null,
  migrate?: StoreMigration
) {
  const [state, setState] = useState<T>(initial)
  const [ready, setReady] = useState(false)
  const [storageAvailable, setStorageAvailable] = useState(true)
  const current = useRef(state)
  const hydrated = useRef(false)
  // null is an observed empty store. undefined means we have no safe write target.
  const persisted = useRef<string | null | undefined>(undefined)
  const unsaved = useRef(false)

  const refresh = useCallback(() => {
    try {
      const raw = localStorage.getItem(key)
      if (raw === persisted.current) {
        if (!unsaved.current) setStorageAvailable(true)
        return true
      }
      persisted.current = undefined
      // A later storage event must not discard this tab's only copy of an edit.
      // Once the saved version diverges, keep the two copies separate.
      if (unsaved.current) return false
      const result =
        raw === null
          ? { state: initial(), lossless: true }
          : readStoredValue(JSON.parse(raw), parse, migrate)
      if (result) {
        current.current = result.state
        setState(result.state)
      }
      if (result?.lossless) {
        persisted.current = raw
        setStorageAvailable(true)
        return true
      }
    } catch {
      // Keep the last usable state if storage or its data cannot be read.
    }
    setStorageAvailable(false)
    return false
  }, [key, initial, parse, migrate])

  useEffect(() => {
    refresh()
    hydrated.current = true
    setReady(true)
    function sync(event: StorageEvent) {
      if (event.key === key || event.key === null) refresh()
    }
    window.addEventListener('storage', sync)
    return () => {
      hydrated.current = false
      window.removeEventListener('storage', sync)
    }
  }, [key, refresh])

  const persist = useCallback(
    (next: T) => {
      try {
        const raw = JSON.stringify(next)
        if (localStorage.getItem(key) !== persisted.current) {
          persisted.current = undefined
          setStorageAvailable(false)
          return false
        }
        localStorage.setItem(key, raw)
        persisted.current = raw
        unsaved.current = false
        setStorageAvailable(true)
        return true
      } catch {
        setStorageAvailable(false)
        return false
      }
    },
    [key]
  )

  const update = useCallback(
    (recipe: (previous: T) => T) => {
      if (!hydrated.current) return false
      const canPersist = refresh()
      const next = recipe(current.current)
      if (next === current.current) return false
      current.current = next
      setState(next)
      unsaved.current = true
      if (canPersist) persist(next)
      return true
    },
    [persist, refresh]
  )

  // A destructive confirmation applies only to the snapshot the reader saw.
  // Unlike a normal edit, a failed replacement must keep the old state intact.
  const replace = useCallback(
    (expected: T, next: T) => {
      if (!hydrated.current || !refresh() || current.current !== expected) return false
      if (!persist(next)) return false
      current.current = next
      setState(next)
      return true
    },
    [persist, refresh]
  )

  return { state, ready, storageAvailable, update, replace }
}
