import { parseSnapshot } from '../domain/snapshot'
import type { FamilySnapshot } from '../domain/types'

const MAX_FILE_BYTES = 5 * 1024 * 1024

/**
 * Sends the tree to family. Phones open the share sheet (WhatsApp, email...);
 * browsers without file sharing download the file instead.
 */
export async function exportSnapshot(snapshot: FamilySnapshot): Promise<void> {
  const json = JSON.stringify(snapshot, null, 2)
  const file = new File([json], 'shajra.json', { type: 'application/json' })
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Shajra' })
      return
    } catch (error) {
      // Closing the share sheet is the user's choice; any other failure falls back to a download.
      if (error instanceof DOMException && error.name === 'AbortError') return
    }
  }
  const blob = new Blob([json], { type: 'application/json' })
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
