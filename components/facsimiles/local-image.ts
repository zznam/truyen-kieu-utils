import { IMAGE_BYTES, supportedDimensions, type ImageRef } from '@/lib/facsimile'
import { rasterHeader } from '@/lib/facsimile-image'

export async function openLocalImage(file: File): Promise<{ ref: ImageRef; blob: Blob }> {
  if (!file.size || file.size > IMAGE_BYTES) throw Error('size')
  const buffer = await file.arrayBuffer()
  const header = rasterHeader(new Uint8Array(buffer))
  if (!header) throw Error('format')
  const raster = await createImageBitmap(new Blob([buffer], { type: header.mime }), {
    imageOrientation: 'from-image',
  })
  try {
    const { width, height } = raster
    if (
      !supportedDimensions(width, height) ||
      !(
        (width === header.width && height === header.height) ||
        (width === header.height && height === header.width)
      )
    )
      throw Error('dimensions')
    // Freeze one oriented raster, including for animated PNGs, before placing any annotations.
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')
    if (!context) throw Error('canvas')
    context.drawImage(raster, 0, 0)
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(v => (v ? resolve(v) : reject(Error('raster'))), 'image/png')
    )
    const hash = await crypto.subtle.digest('SHA-256', buffer)
    const digest = [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, '0')).join('')
    return { blob, ref: { digest, width, height } }
  } finally {
    raster.close()
  }
}
