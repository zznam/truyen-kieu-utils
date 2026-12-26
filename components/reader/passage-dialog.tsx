import Link from 'next/link'
import dynamic from 'next/dynamic'
import { Sparkles } from 'lucide-react'
import { getPassage } from '@/lib/kieu'
import { useLibrary } from '@/components/library-provider'
import { PassageActions } from '@/components/passage-card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

const Interpretation = dynamic(
  () => import('@/components/interpretation').then(module => module.Interpretation),
  {
    loading: () => <p role="status">Đang mở công cụ bình giải…</p>,
  }
)
const PassageNotes = dynamic(() => import('@/components/explanations/passage-notes'), {
  loading: () => <p role="status">Đang mở chú giải…</p>,
})

export function PassageDialog({
  selected,
  preview,
  close,
  restoreFocus,
}: {
  selected: number | null
  preview: boolean
  close: () => void
  restoreFocus: () => void
}) {
  const { library, setProgress } = useLibrary()
  const passage = selected === null ? [] : getPassage(selected)
  return (
    <Dialog
      open={selected !== null}
      onOpenChange={open => {
        if (!open) close()
      }}
    >
      <DialogContent
        className="verse-dialog"
        onCloseAutoFocus={event => {
          event.preventDefault()
          restoreFocus()
        }}
      >
        <DialogHeader>
          <DialogTitle>Một đoạn Kiều</DialogTitle>
          <DialogDescription>
            Dòng {passage.map(verse => verse.id).join('–')} · Bản văn trong ứng dụng
          </DialogDescription>
        </DialogHeader>
        <blockquote>
          {passage.map(verse => (
            <p key={verse.id}>{verse.text}</p>
          ))}
        </blockquote>
        <PassageActions passage={passage} onReadContext={close} />
        {selected !== null && preview && (
          <button
            className="text-button"
            disabled={selected === library.progress}
            onClick={() => setProgress(selected)}
          >
            {selected === library.progress
              ? 'Đã lưu vị trí đọc tại dòng '
              : 'Lưu vị trí đọc tại dòng '}
            {selected}
          </button>
        )}
        {!!passage.length && (
          <Link
            className="text-button"
            href={`/citations?from=${passage[0].id}&to=${passage[passage.length - 1].id}`}
          >
            Lập trích dẫn từ đoạn này
          </Link>
        )}
        <div className="dialog-note">
          <Sparkles size={18} />
          <p>Đọc trong ngữ cảnh để cảm nhận trọn vẹn câu thơ.</p>
        </div>
        {selected !== null && (
          <>
            <Link className="text-button" href={`/explanations?line=${selected}`}>
              Giải nghĩa dòng {selected}
            </Link>
            <PassageNotes lines={passage.map(verse => verse.id)} />
            <Interpretation key={selected} text={passage.map(verse => verse.text).join('\n')} />
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
