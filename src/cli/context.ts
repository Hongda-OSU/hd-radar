import { existsSync, readFileSync } from 'node:fs'
import { CONTEXT_FILE } from './paths.ts'
import { Context, type ContextT } from './schema.ts'

/** The last `state/context.json` snapshot, or null when there is none (PRD §5). */
export function readContext(file = CONTEXT_FILE): ContextT | null {
  if (!existsSync(file)) return null
  const parsed = Context.safeParse(JSON.parse(readFileSync(file, 'utf8')))
  if (!parsed.success) {
    console.error(
      `warning: ignoring invalid ${file}: ${parsed.error.issues[0]?.message}`,
    )
    return null
  }
  return parsed.data
}
