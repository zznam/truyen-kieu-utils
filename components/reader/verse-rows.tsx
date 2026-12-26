import { Bookmark } from 'lucide-react'
import { useLibrary } from '@/components/library-provider'
import { getPassage, verseMatcher, type SearchMode, type Verse } from '@/lib/kieu'

function Highlight({ text, matcher }: { text: string; matcher: ReturnType<typeof verseMatcher> }) {
  const display = text.normalize('NFC')
  const spans = matcher.matches(display)
  const pieces = []
  let cursor = 0
  for (const { start, end } of spans) {
    pieces.push(display.slice(cursor, start), <mark key={start}>{display.slice(start, end)}</mark>)
    cursor = end
  }
  return (
    <>
      {pieces}
      {display.slice(cursor)}
    </>
  )
}

export function VerseRows({
  lines,
  highlight,
  query,
  mode,
  open,
}: {
  lines: Verse[]
  highlight: number | null
  query: string
  mode: SearchMode
  open: (id: number, trigger: HTMLButtonElement) => void
}) {
  const { library, ready, toggleSaved } = useLibrary()
  const matcher = verseMatcher(query, mode)
  return lines.map(verse => {
    // Both lines of a couplet share the bookmark for its first line.
    const bookmark = getPassage(verse.id)[0].id
    const saved = library.saved.includes(bookmark)
    return (
      <div
        id={`line-${verse.id}`}
        key={verse.id}
        className={`verse-row ${highlight === verse.id ? 'highlighted' : ''}`}
      >
        <button
          className="verse-text-button"
          onClick={event => open(verse.id, event.currentTarget)}
        >
          <span className="line-number">{verse.id}</span>
          <span className="verse-text">
            <Highlight text={verse.text} matcher={matcher} />
          </span>
        </button>
        <button
          className={`verse-bookmark ${saved ? 'is-saved' : ''}`}
          aria-label={`${saved ? 'Bỏ lưu' : 'Lưu'} đoạn dòng ${verse.id}`}
          aria-pressed={saved}
          disabled={!ready}
          onClick={() => toggleSaved(bookmark)}
        >
          <Bookmark size={15} fill={saved ? 'currentColor' : 'none'} />
        </button>
      </div>
    )
  })
}
