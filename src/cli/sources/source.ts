import type { RadarConfig } from '../config.ts'
import type { RawItem, SourceId } from '../items.ts'

export type FetchContext = { now: Date; config: RadarConfig }

export type SourceResult = {
  items: RawItem[]
  /** Failed sub-requests such as `googlenews:WORLD`. */
  failed: { feed: string; error: string }[]
}

export type Source = {
  id: SourceId
  fetch: (ctx: FetchContext) => Promise<SourceResult>
}

const message = (e: unknown) => (e instanceof Error ? e.message : String(e))

/**
 * Runs a source's sub-requests, keeping whatever succeeded. Throws only when
 * every sub-request failed, so the whole source counts as failed.
 */
export async function settle(
  subs: [feed: string, run: () => Promise<RawItem[]>][],
): Promise<SourceResult> {
  const results = await Promise.allSettled(subs.map(([, run]) => run()))
  const items: RawItem[] = []
  const failed: SourceResult['failed'] = []
  results.forEach((r, i) => {
    if (r.status === 'fulfilled') items.push(...r.value)
    else failed.push({ feed: subs[i][0], error: message(r.reason) })
  })
  if (subs.length > 0 && failed.length === subs.length) {
    throw new Error(failed.map((f) => `${f.feed}: ${f.error}`).join('; '))
  }
  return { items, failed }
}
