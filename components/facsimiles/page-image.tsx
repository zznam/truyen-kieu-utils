'use client'

import { useRef, useState, type PointerEvent } from 'react'
import {
  GRID,
  between,
  displayBox,
  pointerPosition,
  validBox,
  type Box,
  type ImageRef,
  type Point,
  type Region,
  type Turn,
} from '@/lib/facsimile'

type Props = {
  image: ImageRef
  url: string
  turn: Turn
  regions: Region[]
  selected: string
  pending: Box
  onBox: (box: Box) => void
  onSelect: (region: Region) => void
  rotate: () => void
}
export function PageImage({
  image,
  url,
  turn,
  regions,
  selected,
  pending,
  onBox,
  onSelect,
  rotate,
}: Props) {
  const [zoom, setZoom] = useState(1)
  const [draw, setDraw] = useState(false)
  const drag = useRef<{ start: Point; pointer: number } | null>(null)
  const [preview, setPreview] = useState<Box | null>(null)
  const sideways = turn === 90 || turn === 270
  const width = sideways ? image.height : image.width,
    height = sideways ? image.width : image.height
  const transform =
    turn === 90
      ? 'translate(' + image.height + ' 0) rotate(90)'
      : turn === 180
        ? 'translate(' + image.width + ' ' + image.height + ') rotate(180)'
        : turn === 270
          ? 'translate(0 ' + image.width + ') rotate(270)'
          : undefined
  function point(e: PointerEvent<SVGSVGElement>) {
    return pointerPosition(e.clientX, e.clientY, e.currentTarget.getBoundingClientRect(), turn)
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    const start = point(e)
    if (!draw || !start || !e.isPrimary || e.button !== 0) return
    drag.current = { start, pointer: e.pointerId }
    e.currentTarget.setPointerCapture(e.pointerId)
    setPreview(null)
  }
  function move(e: PointerEvent<SVGSVGElement>, finish: boolean) {
    const start = drag.current
    if (!start || start.pointer !== e.pointerId) return
    const end = point(e)
    const box = end ? between(start.start, end) : null
    if (!finish) {
      setPreview(box)
      return
    }
    cancel()
    if (box && validBox(box)) {
      onBox(box)
      setDraw(false)
    }
  }
  function cancel() {
    drag.current = null
    setPreview(null)
  }
  function coordinates(box: Box) {
    const b = displayBox(box, turn)
    return {
      x: (b.x * width) / GRID,
      y: (b.y * height) / GRID,
      width: (b.w * width) / GRID,
      height: (b.h * height) / GRID,
    }
  }
  const overlay = preview ?? pending
  return (
    <section className="fa-card">
      <h2>Ảnh trang sách</h2>
      <div className="fa-tools">
        <button
          className="button secondary"
          onClick={() => {
            cancel()
            rotate()
          }}
        >
          Xoay phải 90°
        </button>
        <label>
          Độ phóng đại
          <select value={zoom} onChange={e => setZoom(Number(e.target.value))}>
            <option value="1">Vừa chiều ngang</option>
            <option value="1.5">150%</option>
            <option value="2">200%</option>
            <option value="3">300%</option>
          </select>
        </label>
        <button
          className="button secondary"
          aria-pressed={draw}
          onClick={() => {
            cancel()
            setDraw(v => !v)
          }}
        >
          {draw ? 'Hủy chế độ vẽ' : 'Vẽ khung bằng cách kéo'}
        </button>
      </div>
      <p>
        {draw
          ? 'Kéo từ một góc tới góc đối diện trên ảnh. Hộp mới sẽ điền vào biểu mẫu vùng.'
          : 'Chọn khung để xem vùng. Nét đứt là tọa độ đang điền.'}{' '}
        Góc xem {turn}°.
      </p>
      <div
        className="fa-scroll"
        tabIndex={0}
        role="region"
        aria-label="Ảnh phóng đại và các khung đánh dấu"
      >
        <svg
          className={'fa-image' + (draw ? ' fa-draw' : '')}
          aria-label="Trang ảnh có khung dẫn chứng"
          width={width}
          height={height}
          viewBox={'0 0 ' + width + ' ' + height}
          style={{ width: zoom * 100 + '%', height: 'auto' }}
          onPointerDown={down}
          onPointerMove={e => move(e, false)}
          onPointerUp={e => move(e, true)}
          onPointerCancel={cancel}
          onLostPointerCapture={cancel}
        >
          <image href={url} width={image.width} height={image.height} transform={transform} />
          {regions.map((r, i) => (
            <g
              key={r.id}
              className={'fa-zone' + (r.id === selected ? ' fa-selected' : '')}
              onClick={() => {
                if (!draw) onSelect(r)
              }}
            >
              <title>
                {i +
                  1 +
                  '. ' +
                  (r.label || 'Vùng') +
                  ' · dòng ' +
                  r.range.start +
                  '–' +
                  r.range.end}
              </title>
              <rect {...coordinates(r.box)} vectorEffect="non-scaling-stroke" />
            </g>
          ))}
          {validBox(overlay) && (
            <rect
              className="fa-pending"
              {...coordinates(overlay)}
              vectorEffect="non-scaling-stroke"
              pointerEvents="none"
            />
          )}
        </svg>
      </div>
      <small>
        Ảnh đã định hướng {image.width} × {image.height} px. Khi phóng đại, có thể cuộn để xem hết
        trang.
      </small>
    </section>
  )
}
