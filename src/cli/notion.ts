import { execFileSync } from 'node:child_process'

// Read-only Notion API client (PRD §4). This module never writes to Notion.

const API = 'https://api.notion.com/v1'
const VERSION = '2022-06-28'
const TIMEOUT_MS = 20_000
const KEYCHAIN = { service: 'hd-egm-workflow', account: 'notion' }

/** The block fields we read; the type-specific payload sits under `block[block.type]`. */
export type NotionBlock = {
  id: string
  type: string
  has_children?: boolean
  [payload: string]: any
}

/** Injected so tests use a fake instead of the network. */
export type NotionClient = {
  children: (blockId: string) => Promise<NotionBlock[]>
}

/** Reads the token with /usr/bin/security, which never prompts for an item it created. */
function readToken(): string {
  let token = ''
  try {
    token = execFileSync(
      '/usr/bin/security',
      [
        'find-generic-password',
        '-s',
        KEYCHAIN.service,
        '-a',
        KEYCHAIN.account,
        '-w',
      ],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
    ).trim()
  } catch {
    // Reported below without echoing anything from the keychain.
  }
  if (!token) {
    throw new Error(
      `No Notion token in the keychain (service ${KEYCHAIN.service}, account ${KEYCHAIN.account})`,
    )
  }
  return token
}

export function notionFromKeychain(): NotionClient {
  const token = readToken()

  type Page = {
    results: NotionBlock[]
    has_more: boolean
    next_cursor: string | null
  }

  async function get(path: string): Promise<Page> {
    for (let attempt = 0; attempt < 5; attempt++) {
      const res = await fetch(`${API}${path}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Notion-Version': VERSION,
        },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      })
      if (res.status === 429) {
        const wait = Number(res.headers.get('retry-after') ?? 1)
        await new Promise((r) => setTimeout(r, wait * 1000))
        continue
      }
      const body = (await res.json()) as Page & {
        code?: string
        message?: string
      }
      if (!res.ok)
        throw new Error(
          `Notion API ${res.status}: ${body.code}: ${body.message}`,
        )
      return body
    }
    throw new Error('Notion API kept rate-limiting; try again later')
  }

  return {
    async children(blockId) {
      const out: NotionBlock[] = []
      let cursor: string | null = null
      do {
        const q: string = cursor
          ? `&start_cursor=${encodeURIComponent(cursor)}`
          : ''
        const page = await get(
          `/blocks/${blockId.replace(/-/g, '')}/children?page_size=100${q}`,
        )
        out.push(...page.results)
        cursor = page.has_more ? page.next_cursor : null
      } while (cursor)
      return out
    },
  }
}
