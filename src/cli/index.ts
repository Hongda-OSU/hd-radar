import { join } from 'node:path'
import { loadConfig } from './config.ts'
import { localDate } from './date.ts'
import { fetchDay } from './fetch.ts'
import { writeJsonAtomic } from './fsutil.ts'
import { RAW_DIR } from './paths.ts'
import { readSeen } from './seen.ts'
import { SOURCES } from './sources/index.ts'

const USAGE = `Usage: radar <command>

Commands:
  run [--force]  Fetch, generate and build today's radar
  open           Open the built page in the default browser
  context        Refresh the project context from Notion
  week           Generate last week's themes

Development:
  fetch          Fetch sources into state/raw/<date>.json only`

// "Today" is fixed once at start, even if the run crosses midnight.
const now = new Date()
const today = localDate(now)
const log = (line: string) => process.stderr.write(`${line}\n`)

async function fetchCommand(): Promise<void> {
  log(`Fetching sources for ${today}…`)
  const day = await fetchDay({
    now,
    date: today,
    config: loadConfig(),
    sources: SOURCES,
    seen: readSeen(today),
    log,
  })
  const file = join(RAW_DIR, `${today}.json`)
  writeJsonAtomic(file, day)
  log(
    `${day.items.length} items (${day.duplicates} duplicate, ${day.skipped_seen} already seen); ` +
      `failed: ${day.sources_failed.join(', ') || 'none'}`,
  )
  log(`Wrote ${file}`)
}

const [command] = process.argv.slice(2)

try {
  switch (command) {
    case 'fetch':
      await fetchCommand()
      break
    case 'run':
    case 'open':
    case 'context':
    case 'week':
      throw new Error(`radar ${command}: not implemented yet`)
    case undefined:
    case 'help':
    case '--help':
      console.log(USAGE)
      break
    default:
      throw new Error(`Unknown command: ${command}\n\n${USAGE}`)
  }
} catch (e) {
  log(e instanceof Error ? e.message : String(e))
  process.exitCode = 1
}
