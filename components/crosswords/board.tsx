import { useMemo } from 'react'
import { cellKey, cellsFor, numbered, type Word } from '@/lib/crossword-grid'
export function Board({
  entries,
  active,
  onSelect,
  fills,
}: {
  entries: Word[]
  active: string
  onSelect: (id: string) => void
  fills?: Record<string, string>
}) {
  const cells = useMemo(() => cellsFor(entries), [entries]),
    numbers = useMemo(
      () =>
        new Map(
          numbered(entries).map(({ word, number }) => [
            cellKey(word.place!.row, word.place!.col),
            number,
          ])
        ),
      [entries]
    )
  if (!cells.size) return <p>Bảng chưa có từ nào.</p>
  const points = [...cells.values()],
    rows = points.map(c => c.row),
    cols = points.map(c => c.col)
  const minRow = Math.min(...rows),
    maxRow = Math.max(...rows),
    minCol = Math.min(...cols),
    maxCol = Math.max(...cols),
    tiles = []
  for (let r = minRow; r <= maxRow; r++)
    for (let c = minCol; c <= maxCol; c++) {
      const k = cellKey(r, c),
        cell = cells.get(k)
      if (!cell) {
        tiles.push(<span className="cross-void" key={k} aria-hidden="true" />)
        continue
      }
      const value = fills ? (fills[k] ?? '') : cell.text,
        selected = cell.across === active || cell.down === active
      tiles.push(
        <button
          key={k}
          type="button"
          className={'cross-cell' + (selected ? ' current' : '')}
          aria-label={
            'Hàng ' +
            (r + 1) +
            ', cột ' +
            (c + 1) +
            (value ? ', ' + value : ', chưa điền') +
            (cell.across && cell.down ? ', giao điểm' : '')
          }
          aria-pressed={selected}
          onClick={() =>
            onSelect(
              (cell.across && cell.down && cell.across === active
                ? cell.down
                : (cell.across ?? cell.down))!
            )
          }
        >
          <small>{numbers.get(k)}</small>
          <span>{value || '·'}</span>
        </button>
      )
    }
  return (
    <div
      className="cross-scroll"
      role="region"
      aria-label="Bảng ô chữ, cuộn ngang khi cần"
      tabIndex={0}
    >
      <div
        className="cross-grid"
        style={{ gridTemplateColumns: 'repeat(' + (maxCol - minCol + 1) + ', 3.5rem)' }}
      >
        {tiles}
      </div>
    </div>
  )
}
