'use client'

import { useSearchParams } from 'next/navigation'
import { excerpt, type ReadingRange } from '@/lib/reading-room'

/** Only public edition line IDs can cross from the reader into a new tool's draft form. */
export function useSuggestedExcerpt(): ReadingRange | null {
  const params = useSearchParams()
  const from = params.get('from') ?? ''
  const to = params.get('to') ?? ''
  if (!/^\d+$/.test(from) || !/^\d+$/.test(to)) return null
  const range = { start: Number(from), end: Number(to) }
  return excerpt(range).length ? range : null
}
