import type { NumberedItem, RawItem } from './items.ts'

export type DedupeResult = {
  items: NumberedItem[]
  /** Same URL already taken by an earlier item today. */
  duplicates: number
  /** URL already in `seen.json`. */
  skipped_seen: number
}

/**
 * Keeps the first item per URL (callers pass items in source table order),
 * drops URLs already seen, and numbers what is left from 1.
 */
export function dedupe(
  items: RawItem[],
  seen: ReadonlySet<string>,
): DedupeResult {
  const taken = new Set<string>()
  const out: NumberedItem[] = []
  let duplicates = 0
  let skipped_seen = 0
  for (const item of items) {
    const url = item.url.trim()
    if (taken.has(url)) {
      duplicates++
      continue
    }
    taken.add(url)
    if (seen.has(url)) {
      skipped_seen++
      continue
    }
    out.push({ ...item, url, n: out.length + 1 })
  }
  return { items: out, duplicates, skipped_seen }
}
