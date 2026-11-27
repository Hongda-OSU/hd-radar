export const SOURCE_IDS = [
  'hackernews',
  'showhn',
  'googlenews',
  'huggingface',
  'producthunt',
] as const

export type SourceId = (typeof SOURCE_IDS)[number]

/** One fetched entry, before dedupe. */
export type RawItem = {
  source: SourceId
  /** Sub-request it came from, e.g. `googlenews:WORLD`; equals `source` when there is only one. */
  feed: string
  title: string
  /** Outbound link, or the source's discussion page when there is none. */
  url: string
  summary: string
  published_at: string | null
  /** Short source-specific context for the AI, e.g. points and comments. */
  meta: string
}

/** A deduped item; `n` is the number the AI uses to refer to it. */
export type NumberedItem = RawItem & { n: number }
