import { parseSnapshot } from '../domain/snapshot'
import type { FamilySnapshot } from '../domain/types'

const MAX_FILE_BYTES = 5 * 1024 * 1024

export function exportSnapshot(snapshot: FamilySnapshot): void {
  const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'shajra.json'
  link.click()
  URL.revokeObjectURL(url)
}

/** Reads a shared file. Throws if it is too large, not JSON, or not a Shajra file. */
export async function readSnapshot(file: File): Promise<FamilySnapshot> {
  if (file.size > MAX_FILE_BYTES) throw new Error('File too large')
  return parseSnapshot(JSON.parse(await file.text()))
}
