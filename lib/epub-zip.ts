// EPUB's mimetype entry must be first, stored without compression or extra fields.
// All files are UTF-8 and small enough for ordinary ZIP32 records.
const crcTable = Uint32Array.from({ length: 256 }, (_, value) => {
  let crc = value
  for (let bit = 0; bit < 8; bit++) crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1
  return crc >>> 0
})
function crc32(bytes: Uint8Array) {
  let crc = 0xffffffff
  for (const byte of bytes) crc = crcTable[(crc ^ byte) & 255] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

export function storedArchive(files: { name: string; text: string }[]): Uint8Array<ArrayBuffer> {
  const encoder = new TextEncoder()
  const entries = files.map(file => {
    const name = encoder.encode(file.name)
    const body = encoder.encode(file.text)
    return { name, body, checksum: crc32(body), offset: 0 }
  })
  const localSize = entries.reduce((n, e) => n + 30 + e.name.length + e.body.length, 0)
  const directorySize = entries.reduce((n, e) => n + 46 + e.name.length, 0)
  const bytes = new Uint8Array(localSize + directorySize + 22)
  const view = new DataView(bytes.buffer)
  let cursor = 0
  function u16(value: number) {
    view.setUint16(cursor, value, true)
    cursor += 2
  }
  function u32(value: number) {
    view.setUint32(cursor, value, true)
    cursor += 4
  }
  function write(data: Uint8Array) {
    bytes.set(data, cursor)
    cursor += data.length
  }
  function fields(entry: (typeof entries)[number]) {
    u16(20) // extract version
    u16(0x0800) // UTF-8 filenames
    u16(0) // stored
    u16(0)
    u16(0x21) // 1980-01-01
    u32(entry.checksum)
    u32(entry.body.length)
    u32(entry.body.length)
    u16(entry.name.length)
    u16(0)
  }
  for (const entry of entries) {
    entry.offset = cursor
    u32(0x04034b50)
    fields(entry)
    write(entry.name)
    write(entry.body)
  }
  for (const entry of entries) {
    u32(0x02014b50)
    u16(20)
    fields(entry)
    u16(0)
    u16(0)
    u16(0)
    u32(0)
    u32(entry.offset)
    write(entry.name)
  }
  u32(0x06054b50)
  u16(0)
  u16(0)
  u16(entries.length)
  u16(entries.length)
  u32(directorySize)
  u32(localSize)
  u16(0)
  return bytes
}
