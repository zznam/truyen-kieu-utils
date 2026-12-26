'use client'

import dynamic from 'next/dynamic'
import { useEffect, useRef, useState } from 'react'
import { Search } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'

const QuickSearch = dynamic(() => import('./quick-search'), {
  loading: () => <p role="status">Đang mở mục lục…</p>,
})

export function QuickNavigation() {
  const [open, setOpen] = useState(false)
  const lastFocus = useRef<HTMLElement | null>(null)

  useEffect(() => {
    function openByKeyboard(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.repeat ||
        event.altKey ||
        event.shiftKey ||
        !(event.metaKey || event.ctrlKey) ||
        event.key.toLowerCase() !== 'k' ||
        document.querySelector('[role="dialog"], [role="alertdialog"]')
      )
        return
      const active = document.activeElement
      if (
        active instanceof HTMLElement &&
        (active.isContentEditable || active.matches('input, textarea, select'))
      )
        return
      event.preventDefault()
      lastFocus.current = active instanceof HTMLElement && active !== document.body ? active : null
      setOpen(true)
    }

    document.addEventListener('keydown', openByKeyboard)
    return () => document.removeEventListener('keydown', openByKeyboard)
  }, [])

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          className="quick-trigger"
          aria-label="Mở nhanh"
          title="Mở nhanh (⌘ K / Ctrl K)"
          aria-keyshortcuts="Meta+k Control+k"
        >
          <Search size={18} aria-hidden="true" />
          <span>Mở nhanh</span>
        </button>
      </DialogTrigger>
      <DialogContent
        className="quick-dialog"
        onCloseAutoFocus={event => {
          if (lastFocus.current?.isConnected) {
            event.preventDefault()
            lastFocus.current.focus({ preventScroll: true })
          }
          lastFocus.current = null
        }}
      >
        <DialogTitle>Mở nhanh</DialogTitle>
        <DialogDescription>
          Tìm trang, công cụ hoặc dòng thơ. Dùng ↑ ↓ để chọn và Enter để mở.
        </DialogDescription>
        <QuickSearch close={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  )
}
