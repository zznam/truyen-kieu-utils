'use client'

import { useMemo, useState } from 'react'
import { useSuggestedExcerpt } from '@/hooks/use-suggested-excerpt'
import { useLocalStore } from '@/hooks/use-local-store'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import {
  allLines,
  byId,
  emptyPins,
  findScans,
  parsePins,
  PROSODY_KEY,
  scans,
  togglePin,
  type Query,
} from '@/lib/prosody'
import { ScanReader, Comparison } from './scan-reader'
import { CorpusExplorer } from './corpus-explorer'
import { ProsodyPractice } from './practice'

export function ProsodyEntry() {
  const range = useSuggestedExcerpt()
  return (
    <ProsodyDesk
      key={range ? `${range.start}-${range.end}` : 'all'}
      start={range?.start}
      end={range?.end}
    />
  )
}
function ProsodyDesk({ start, end }: { start?: number; end?: number }) {
  const [query, setQuery] = useState<Query>({
    ...allLines,
    start: start ?? allLines.start,
    end: end ?? allLines.end,
  })
  const results = useMemo(() => findScans(query), [query])
  const [index, setIndex] = useState(byId.get(start ?? allLines.start) ?? 0)
  const [tab, setTab] = useState('scan')
  const [compare, setCompare] = useState(scans[index + 1]?.id ?? scans[index - 1].id)
  const pins = useLocalStore(PROSODY_KEY, emptyPins, parsePins)
  const line = scans[index]

  function open(id: number) {
    const selected = byId.get(id)
    if (selected !== undefined) {
      setIndex(selected)
      setTab('scan')
      requestAnimationFrame(() => document.getElementById('prosody-current-line')?.focus())
    }
  }
  return (
    <Tabs value={tab} onValueChange={setTab} className="prosody-desk">
      <TabsList className="prosody-nav">
        <TabsTrigger value="scan">Soi dòng thơ</TabsTrigger>
        <TabsTrigger value="corpus">Tra mẫu thanh</TabsTrigger>
        <TabsTrigger value="compare">Đặt cạnh nhau</TabsTrigger>
        <TabsTrigger value="practice">Tự kiểm tra</TabsTrigger>
      </TabsList>
      {!pins.storageAvailable && <p role="status">Bộ ghim đang dùng bộ nhớ của phiên này.</p>}
      <TabsContent value="scan">
        <ScanReader
          key={line.id}
          index={index}
          open={open}
          pinned={pins.state.ids.includes(line.id)}
          pinCount={pins.state.ids.length}
          ready={pins.ready}
          toggle={() => pins.update(previous => togglePin(previous, line.id))}
        />
      </TabsContent>
      <TabsContent value="corpus" forceMount hidden={tab !== 'corpus'}>
        <CorpusExplorer query={query} setQuery={setQuery} results={results} open={open} />
      </TabsContent>
      <TabsContent value="compare">
        <Comparison
          line={line}
          compare={compare}
          choose={setCompare}
          pins={pins.state.ids}
          open={open}
        />
      </TabsContent>
      <TabsContent value="practice" forceMount hidden={tab !== 'practice'}>
        <ProsodyPractice results={results} />
      </TabsContent>
    </Tabs>
  )
}
