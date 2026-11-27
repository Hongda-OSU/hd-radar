import type { RadarConfig } from './config.ts'
import { dedupe } from './dedupe.ts'
import type { NumberedItem, RawItem, SourceId } from './items.ts'
import type { Source } from './sources/source.ts'

/** `state/raw/YYYY-MM-DD.json`: the day's items after dedupe. */
export type RawDay = {
  date: string
  fetched_at: string
  sources_ok: SourceId[]
  /** Whole sources (`googlenews`) or sub-requests (`googlenews:WORLD`). */
  sources_failed: string[]
  /** Per source: items fetched before dedupe. */
  source_stats: Partial<Record<SourceId, { fetched: number }>>
  duplicates: number
  skipped_seen: number
  items: NumberedItem[]
}

export type FetchOptions = {
  now: Date
  date: string
  config: RadarConfig
  sources: Source[]
  seen: ReadonlySet<string>
  log?: (line: string) => void
}

export class AllSourcesFailed extends Error {}

export async function fetchDay(opts: FetchOptions): Promise<RawDay> {
  const { now, date, config, seen, log = () => {} } = opts
  const enabled = opts.sources.filter((s) => config.sources[s.id]?.enabled)
  if (enabled.length === 0)
    throw new Error('no sources enabled in radar.config.json')

  const results = await Promise.allSettled(
    enabled.map((s) => s.fetch({ now, config })),
  )

  const sources_ok: SourceId[] = []
  const sources_failed: string[] = []
  const source_stats: RawDay['source_stats'] = {}
  const all: RawItem[] = []
  results.forEach((r, i) => {
    const id = enabled[i].id
    if (r.status === 'rejected') {
      sources_failed.push(id)
      source_stats[id] = { fetched: 0 }
      log(
        `  ✗ ${id}: ${r.reason instanceof Error ? r.reason.message : String(r.reason)}`,
      )
      return
    }
    sources_ok.push(id)
    source_stats[id] = { fetched: r.value.items.length }
    all.push(...r.value.items)
    for (const f of r.value.failed) {
      sources_failed.push(f.feed)
      log(`  ✗ ${f.feed}: ${f.error}`)
    }
    log(`  ✓ ${id}: ${r.value.items.length}`)
  })

  if (sources_ok.length === 0)
    throw new AllSourcesFailed('every source failed; nothing to publish')

  const { items, duplicates, skipped_seen } = dedupe(all, seen)
  return {
    date,
    fetched_at: now.toISOString(),
    sources_ok,
    sources_failed,
    source_stats,
    duplicates,
    skipped_seen,
    items,
  }
}
