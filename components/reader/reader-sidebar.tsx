import Link from 'next/link'
import { useState } from 'react'
import { ArrowRight, BookOpen, Bookmark } from 'lucide-react'
import { useLibrary } from '@/components/library-provider'
import { verses } from '@/lib/kieu'

export function ReaderSidebar({ focusLine }: { focusLine: (id: number) => void }) {
  const { ready, library, setProgress, setFontSize } = useLibrary()
  const [jump, setJump] = useState('')
  const percent = Math.round((library.progress / verses.length) * 100)
  function jumpTo(event: React.FormEvent) {
    event.preventDefault()
    const id = Number(jump)
    if (!Number.isInteger(id) || id < 1 || id > verses.length) return
    setProgress(id)
    focusLine(id)
  }
  return (
    <aside className="reader-sidebar">
      <div className="sidebar-title">
        <BookOpen size={19} />
        <h2>Truyện Kiều</h2>
      </div>
      <p className="muted small">Đoạn trường tân thanh</p>
      <Link className="button secondary" href="/reading-room">
        Vào phòng đọc
      </Link>
      <div className="reading-progress">
        <span>Vị trí đã lưu</span>
        <strong>Dòng {library.progress.toLocaleString('vi-VN')}</strong>
        <div className="progress-track">
          <span style={{ width: `${percent}%` }} />
        </div>
        <small>{percent}% bản văn</small>
        <button
          className="text-button"
          disabled={!ready}
          onClick={() => focusLine(library.progress)}
        >
          Đọc tiếp từ dòng {library.progress}
        </button>
      </div>
      <form onSubmit={jumpTo}>
        <label htmlFor="jump-line">Đến dòng thơ</label>
        <div className="jump-control">
          <input
            id="jump-line"
            type="number"
            min="1"
            max={verses.length}
            required
            placeholder={`1 – ${verses.length}`}
            value={jump}
            onChange={event => setJump(event.target.value)}
          />
          <button className="icon-button" aria-label="Đến dòng đã chọn">
            <ArrowRight size={18} />
          </button>
        </div>
      </form>
      <div className="font-settings">
        <label htmlFor="font-size">Cỡ chữ</label>
        <select
          id="font-size"
          value={library.fontSize}
          onChange={event => setFontSize(Number(event.target.value))}
        >
          {[18, 22, 26, 30].map(size => (
            <option key={size} value={size}>
              {size === 18 ? 'Nhỏ' : size === 22 ? 'Vừa' : size === 26 ? 'Lớn' : 'Rất lớn'} · {size}
            </option>
          ))}
        </select>
      </div>
      <Link className="text-button" href="/explanations">
        Tra từ khó và chú giải
      </Link>
      <div className="sidebar-tip">
        <Bookmark size={18} />
        <p>Chạm vào câu thơ để lưu, sao chép hoặc tìm hiểu thêm.</p>
      </div>
      <p className="edition-note">
        Giữ nguyên {verses.length.toLocaleString('vi-VN')} dòng của dữ liệu hiện có. Số dòng dùng để
        tra cứu trong ứng dụng; có thể khác các ấn bản khác.
      </p>
    </aside>
  )
}
