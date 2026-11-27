import { googlenews } from './googlenews.ts'
import { hackernews } from './hackernews.ts'
import { huggingface } from './huggingface.ts'
import { producthunt } from './producthunt.ts'
import { showhn } from './showhn.ts'
import type { Source } from './source.ts'

/** In PRD §6.1 table order: on duplicate URLs the earlier source wins. */
export const SOURCES: Source[] = [
  hackernews,
  showhn,
  googlenews,
  huggingface,
  producthunt,
]
