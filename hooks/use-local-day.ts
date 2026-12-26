'use client'

import { useEffect, useState } from 'react'
import { localDateKey } from '@/lib/local-day'

export function useLocalDay(refreshAfter?: unknown) {
  const [today, setToday] = useState('')
  // An action can earn progress for a new date before the timer next ticks.
  useEffect(() => {
    setToday(localDateKey())
  }, [refreshAfter])
  useEffect(() => {
    const refresh = () => setToday(localDateKey())
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    const timer = window.setInterval(refresh, 30000)
    return () => {
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', refresh)
      window.clearInterval(timer)
    }
  }, [])
  return today
}
