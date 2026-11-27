import { existsSync, readFileSync } from 'node:fs'
import { DAY_MS } from './date.ts'
import { SEEN_FILE } from './paths.ts'

export const SEEN_DAYS = 30

/** `state/seen.json`: URL → local date it was first published in a radar. */
export type SeenFile = Record<string, string>

/** URLs published within the last 30 days. Written only after a successful build (M4). */
export function readSeen(today: string, file = SEEN_FILE): Set<string> {
  if (!existsSync(file)) return new Set()
  let data: SeenFile
  try {
    data = JSON.parse(readFileSync(file, 'utf8')) as SeenFile
  } catch (e) {
    console.error(
      `warning: ignoring unreadable ${file}: ${(e as Error).message}`,
    )
    return new Set()
  }
  const cutoff = Date.parse(today) - SEEN_DAYS * DAY_MS
  return new Set(
    Object.keys(data).filter((url) => Date.parse(data[url]) > cutoff),
  )
}
