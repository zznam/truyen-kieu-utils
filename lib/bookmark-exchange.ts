import { getPassage, passageText, verses } from './kieu'
import { canonicalSavedId, type Library } from './library'

export const LINK_LIMIT = 40
export const BOOKMARK_FILE_BYTES = 64 * 1024
const format = 'kieu-passage-bookmarks'
const edition = 'truyen-kieu-utils-v1'

// Both lines of a couplet refer to one bookmark. Combined lines keep their own IDs.
function resolveIds(input: unknown, limit: number): number[] | null {
  if (!Array.isArray(input) || input.length > limit) return null
  const canonical = new Set<number>()
  for (const candidate of input) {
    const id = typeof candidate === 'number' ? canonicalSavedId(candidate) : null
    if (id === null) return null
    canonical.add(id)
  }
  return [...canonical]
}

export function bookmarkFile(ids: number[]) {
  return JSON.stringify({ format, version: 1, edition, lines: ids })
}

export function readBookmarkFile(text: string): number[] | null {
  if (text.length > BOOKMARK_FILE_BYTES) return null
  try {
    const data: unknown = JSON.parse(text)
    if (
      !data ||
      typeof data !== 'object' ||
      !('format' in data) ||
      data.format !== format ||
      !('version' in data) ||
      data.version !== 1 ||
      !('edition' in data) ||
      data.edition !== edition ||
      !('lines' in data)
    )
      return null
    return resolveIds(data.lines, verses.length)
  } catch {
    return null
  }
}

export function bookmarkLink(ids: number[]): string | null {
  const lines = resolveIds(ids, LINK_LIMIT)
  return lines?.length ? '/saved#cau=' + lines.join(',') : null
}

export function readBookmarkHash(hash: string): number[] | null {
  if (hash.length > 512 || !/^#cau=\d+(,\d+)*$/.test(hash)) return null
  return resolveIds(hash.slice(5).split(',').map(Number), LINK_LIMIT)
}

export function mergeBookmarks(library: Library, ids: number[]): Library {
  const lines = resolveIds(ids, verses.length)
  if (!lines) return library
  const saved = new Set(library.saved)
  const additions = lines.filter(id => !saved.has(id))
  return additions.length ? { ...library, saved: [...library.saved, ...additions] } : library
}

export function bookmarkText(ids: number[]) {
  return 'BỘ SƯU TẬP KIỀU\n\n' + ids.map(id => passageText(getPassage(id))).join('\n\n')
}

export type BookmarkRemoval = { before: number[]; after: number[] }

export function removeBookmarks(library: Library, ids: number[]): BookmarkRemoval | null {
  const lines = resolveIds(ids, verses.length)
  if (!lines?.length) return null
  const targets = new Set(lines)
  const after = library.saved.filter(id => !targets.has(id))
  // A stale selection must never result in a partial removal.
  if (library.saved.length - after.length !== targets.size) return null
  return { before: library.saved, after }
}

export function undoRemoval(library: Library, removal: BookmarkRemoval): Library {
  if (
    library.saved.length !== removal.after.length ||
    library.saved.some((id, i) => id !== removal.after[i])
  )
    return library
  return { ...library, saved: removal.before }
}
