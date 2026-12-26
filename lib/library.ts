import { getPassage, verses } from './kieu'

export const LIBRARY_STORAGE_KEY = 'kieu-library-v1'

export type Library = { saved: number[]; progress: number; fontSize: number }
const validIds = new Set(verses.map(verse => verse.id))
const fontSizes = new Set([18, 22, 26, 30])

export function emptyLibrary(): Library {
  return { saved: [], progress: 1, fontSize: 22 }
}

export function parseLibrary(value: unknown): Library {
  if (!value || typeof value !== 'object') return emptyLibrary()
  const data = value as Partial<Library>
  return {
    saved: Array.isArray(data.saved)
      ? [...new Set(data.saved.filter(id => validIds.has(id)).map(id => getPassage(id)[0].id))]
      : [],
    progress: typeof data.progress === 'number' && validIds.has(data.progress) ? data.progress : 1,
    fontSize:
      typeof data.fontSize === 'number' && fontSizes.has(data.fontSize) ? data.fontSize : 22,
  }
}

export function canonicalSavedId(id: number): number | null {
  return validIds.has(id) ? getPassage(id)[0].id : null
}

// Older libraries could bookmark either line of a couplet. Leave any unknown ID
// untouched so the lossless read check can protect the entire original save.
export function migrateBookmarkIds(value: Record<string, unknown>) {
  if (!Array.isArray(value.saved)) return value
  const passages = new Set<number>()
  for (const id of value.saved) {
    const passage = typeof id === 'number' ? canonicalSavedId(id) : null
    if (passage === null) return value
    passages.add(passage)
  }
  return { ...value, saved: [...passages] }
}

export function changeLibraryProgress(library: Library, progress: number): Library {
  return validIds.has(progress) && progress !== library.progress
    ? { ...library, progress }
    : library
}

export function changeLibraryFontSize(library: Library, fontSize: number): Library {
  return fontSizes.has(fontSize) && fontSize !== library.fontSize
    ? { ...library, fontSize }
    : library
}
