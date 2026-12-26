export function jsonObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

// Some older saves lack fields that their validator fills in. Allow those
// defaults while rejecting data a validator silently drops or changes.
export function preservesFields(value: unknown, canonical: unknown, depth = 0): boolean {
  if (value === canonical) return true
  if (depth > 32) return false
  if (Array.isArray(value))
    return (
      Array.isArray(canonical) &&
      value.length === canonical.length &&
      value.every((entry, i) => preservesFields(entry, canonical[i], depth + 1))
    )
  if (!jsonObject(value) || !jsonObject(canonical)) return false
  return Object.keys(value).every(
    key => Object.hasOwn(canonical, key) && preservesFields(value[key], canonical[key], depth + 1)
  )
}

export type StoreMigration = (value: Record<string, unknown>) => Record<string, unknown>

/** A tolerant parser may recover part of a save for display without making it safe to replace. */
export function readStoredValue<T>(
  value: unknown,
  parse: (value: unknown) => T | null,
  migrate?: StoreMigration
) {
  const source = migrate && jsonObject(value) ? migrate(value) : value
  const state = parse(source)
  return state === null ? null : { state, lossless: preservesFields(source, state) }
}
