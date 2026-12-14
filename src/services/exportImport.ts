import type { FamilySnapshot } from '../domain/types'

export function exportSnapshot(snapshot: FamilySnapshot): void {
  const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'shajra.json'
  link.click()
  URL.revokeObjectURL(url)
}

/** Parses and validates a shared file. Throws on anything unexpected. */
export async function readSnapshot(file: File): Promise<FamilySnapshot> {
  const data: unknown = JSON.parse(await file.text())
  if (!isSnapshot(data)) throw new Error('Invalid Shajra file')
  return data
}

function isSnapshot(data: unknown): data is FamilySnapshot {
  if (typeof data !== 'object' || data === null) return false
  const d = data as Partial<FamilySnapshot>
  return d.version === 1 && Array.isArray(d.people) && Array.isArray(d.relations)
}
