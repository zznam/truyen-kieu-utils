import { IMAGE_BYTES, supportedDimensions } from './facsimile'

// Inspect raster dimensions before decoding. SVG and other active file formats are excluded.
export function rasterHeader(
  bytes: Uint8Array
): { mime: string; width: number; height: number } | null {
  if (bytes.length < 24 || bytes.length > IMAGE_BYTES) return null
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const png = [137, 80, 78, 71, 13, 10, 26, 10]
  if (
    png.every((value, i) => bytes[i] === value) &&
    view.getUint32(8) === 13 &&
    view.getUint32(12) === 0x49484452
  ) {
    const width = view.getUint32(16),
      height = view.getUint32(20)
    return supportedDimensions(width, height) ? { mime: 'image/png', width, height } : null
  }
  if (bytes[0] !== 255 || bytes[1] !== 216) return null
  // SOF markers declare JPEG storage dimensions; browser decoding applies its EXIF orientation.
  const starts = new Set([
    0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf,
  ])
  let i = 2
  while (i < bytes.length) {
    if (bytes[i] !== 255) return null
    while (bytes[i] === 255) i++
    const marker = bytes[i++]
    if (marker === 0xd9 || marker === 0xda || i + 2 > bytes.length) return null
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue
    const length = view.getUint16(i)
    if (length < 2 || i + length > bytes.length) return null
    if (starts.has(marker)) {
      if (length < 8) return null
      const height = view.getUint16(i + 3),
        width = view.getUint16(i + 5)
      return supportedDimensions(width, height) ? { mime: 'image/jpeg', width, height } : null
    }
    i += length
  }
  return null
}
