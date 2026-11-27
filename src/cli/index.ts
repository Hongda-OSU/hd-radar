import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { askClaude } from './claude.ts'
import { loadConfig } from './config.ts'
import {
  pullContext,
  readContext,
  readInterests,
  writeContext,
} from './context.ts'
import { localDate } from './date.ts'
import { fetchDay, type RawDay } from './fetch.ts'
import { writeJsonAtomic } from './fsutil.ts'
import { generateDay } from './generate.ts'
import { notionFromKeychain } from './notion.ts'
import { DAYS_DIR, RAW_DIR } from './paths.ts'
import { readSeen } from './seen.ts'
import { SOURCES } from './sources/index.ts'

const USAGE = `Usage: radar <command>

Commands:
  run [--force]  Fetch, generate and build today's radar
  open           Open the built page in the default browser
  context        Refresh the project context from Notion
  week           Generate last week's themes

Development:
  fetch          Fetch sources into state/raw/<date>.json only
  generate       Turn today's state/raw/ into data/days/<date>.json with claude -p`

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

async function contextCommand(): Promise<void> {
  log('Reading project context from Notion (read-only)…')
  const config = loadConfig()
  try {
    const context = await pullContext(
      notionFromKeychain(),
      config.notion_project_page_id,
      readInterests(),
      new Date(),
    )
    writeContext(context)
    for (const p of context.projects) log(`  ✓ ${p.name}`)
    log(
      `${context.projects.length} projects; interests.md ${context.interests ? 'included' : 'missing (empty)'}`,
    )
  } catch (e) {
    const old = readContext()
    // PRD §5: keep the last snapshot when Notion cannot be read.
    throw new Error(
      `${e instanceof Error ? e.message : String(e)}\n` +
        (old
          ? `Kept the snapshot from ${old.generated_at}.`
          : 'No earlier snapshot; runs will have no project context.'),
    )
  }
}

async function generateCommand(): Promise<void> {
  const rawFile = join(RAW_DIR, `${today}.json`)
  if (!existsSync(rawFile))
    throw new Error(`No ${rawFile}; run \`radar fetch\` first`)
  const raw = JSON.parse(readFileSync(rawFile, 'utf8')) as RawDay
  const context = readContext()
  log(
    `Generating ${today}: ${raw.items.length} items, ` +
      (context ? `context from ${context.generated_at}` : 'no project context'),
  )
  const t0 = Date.now()
  const day = await generateDay({
    raw,
    context,
    limits: loadConfig().limits,
    now: new Date(),
    ask: askClaude,
    log,
  })
  const file = join(DAYS_DIR, `${today}.json`)
  writeJsonAtomic(file, day)
  const secs = ((Date.now() - t0) / 1000).toFixed(0)
  log(
    `${day.cards.length} cards, ${day.questions.length} questions, ${day.not_generated} not generated; ${secs}s`,
  )
  log(`Wrote ${file}`)
}

const [command] = process.argv.slice(2)

try {
  switch (command) {
    case 'fetch':
      await fetchCommand()
      break
    case 'generate':
      await generateCommand()
      break
    case 'context':
      await contextCommand()
      break
    case 'run':
    case 'open':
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
