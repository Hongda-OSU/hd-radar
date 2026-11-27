import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

export const ROOT = fileURLToPath(new URL('../../', import.meta.url))
export const CONFIG_FILE = join(ROOT, 'radar.config.json')
export const STATE_DIR = join(ROOT, 'state')
export const RAW_DIR = join(STATE_DIR, 'raw')
export const SEEN_FILE = join(STATE_DIR, 'seen.json')
export const CONTEXT_FILE = join(STATE_DIR, 'context.json')
export const DATA_DIR = join(ROOT, 'data')
export const DAYS_DIR = join(DATA_DIR, 'days')
