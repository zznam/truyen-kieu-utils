'use client'

export function downloadText(text: string, filename: string, type: string) {
  downloadFile(new Blob([text], { type }), filename)
}

export function downloadFile(file: Blob, filename: string) {
  const url = URL.createObjectURL(file)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
