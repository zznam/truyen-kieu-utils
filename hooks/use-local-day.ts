'use client'

import { useEffect, useState } from 'react'
import { localDateKey } from '@/lib/local-day'

export function useLocalDay() {
  const [today, setToday] = useState('')
  useEffect(() => {
    const refresh = () => setToday(localDateKey())
    refresh()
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
