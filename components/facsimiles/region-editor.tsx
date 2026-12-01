import { excerpt, type ReadingRange } from '@/lib/reading-room'
import { formRange, type RegionForm } from '@/lib/facsimile'
type Props = {
  form: RegionForm
  update: (patch: Partial<RegionForm>) => void
  selected: boolean
  valid: boolean
  suggested: ReadingRange | null
  save: () => void
  reset: () => void
  hasImage: boolean
  changed: boolean
}
export function RegionEditor({
  form,
  update,
  selected,
  valid,
  suggested,
  save,
  reset,
  hasImage,
  changed,
}: Props) {
  const lines = excerpt(formRange(form))
  return (
    <section className="fa-card">
      <h2>{selected ? 'Chỉnh vùng đã chọn' : 'Thêm vùng đối chiếu'}</h2>
      <label>
        Nhãn vùng
        <input
          maxLength={100}
          value={form.label}
          onChange={e => update({ label: e.target.value })}
        />
      </label>
      <div className="fa-pair">
        <label>
          Từ dòng
          <input
            inputMode="numeric"
            maxLength={5}
            value={form.from}
            onChange={e => update({ from: e.target.value })}
          />
        </label>
        <label>
          Đến dòng
          <input
            inputMode="numeric"
            maxLength={5}
            value={form.to}
            onChange={e => update({ to: e.target.value })}
          />
        </label>
      </div>
      {suggested &&
        (String(suggested.start) !== form.from || String(suggested.end) !== form.to) && (
          <button
            className="button secondary"
            onClick={() => update({ from: String(suggested.start), to: String(suggested.end) })}
          >
            Dùng đoạn gợi ý {suggested.start}–{suggested.end}
          </button>
        )}
      {lines.length ? (
        <details>
          <summary>Kiểm tra nguyên văn ({lines.length} dòng)</summary>
          {lines.map(l => (
            <p key={l.id}>
              {l.id} · {l.text}
            </p>
          ))}
          <p>Nguyễn Du, Truyện Kiều · bản văn trong ứng dụng.</p>
        </details>
      ) : (
        <small>Chọn một đoạn trong bản văn, tối đa 40 dòng.</small>
      )}
      <fieldset>
        <legend>Khung trên ảnh chưa xoay (%)</legend>
        <div className="fa-pair">
          {(
            [
              ['x', 'Trái'],
              ['y', 'Trên'],
              ['w', 'Rộng'],
              ['h', 'Cao'],
            ] as const
          ).map(([key, label]) => (
            <label key={key}>
              {label} (%)
              <input
                inputMode="decimal"
                value={form[key]}
                maxLength={7}
                onChange={e => update({ [key]: e.target.value })}
              />
            </label>
          ))}
        </div>
      </fieldset>
      <label>
        Ghi chú riêng của vùng
        <textarea
          maxLength={800}
          value={form.note}
          onChange={e => update({ note: e.target.value })}
        />
      </label>
      {!hasImage ? (
        <p>Mở đúng ảnh gốc để tạo hoặc chỉnh khung.</p>
      ) : !valid ? (
        <p>Khung phải có diện tích dương, nằm trong ảnh và dẫn tới một đoạn hợp lệ.</p>
      ) : null}
      <div className="fa-tools">
        <button
          className="button primary"
          disabled={!hasImage || !valid || (!changed && selected)}
          onClick={save}
        >
          {selected ? 'Lưu thay đổi vùng' : 'Ghi vùng vào trang'}
        </button>
        <button className="button secondary" onClick={reset} disabled={!selected && !changed}>
          Soạn vùng mới
        </button>
      </div>
    </section>
  )
}
