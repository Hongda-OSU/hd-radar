import { spawn } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

// Isolation flags measured in agent_docs/claude-triager.md. Do not weaken.
const MODEL = 'claude-opus-5-5'
const TIMEOUT_MS = 8 * 60_000

export type ClaudeRequest = { system: string; prompt: string; schema: object }

/** The `--output-format json` result fields we rely on. */
export type ClaudeResult = {
  is_error: boolean
  subtype?: string
  result?: string
  num_turns?: number
  permission_denials?: unknown[]
  structured_output?: unknown
  duration_ms?: number
}

/** Answers a request with the structured output; injected so tests never call Claude. */
export type Ask = (req: ClaudeRequest) => Promise<unknown>

/** Runs `claude -p` in a fresh empty temp dir with no tools and no MCP. */
export async function runClaude({
  system,
  prompt,
  schema,
}: ClaudeRequest): Promise<ClaudeResult> {
  const dir = await mkdtemp(join(tmpdir(), 'radar-claude-'))
  try {
    const args = [
      '-p',
      '--model',
      MODEL,
      '--tools',
      '',
      '--strict-mcp-config',
      '--disable-slash-commands',
      '--no-session-persistence',
      '--setting-sources',
      '',
      '--system-prompt',
      system,
      '--json-schema',
      JSON.stringify(schema),
      '--output-format',
      'json',
    ]
    const { code, stdout, stderr } = await new Promise<{
      code: number | null
      stdout: string
      stderr: string
    }>((resolve, reject) => {
      const child = spawn('claude', args, { cwd: dir, timeout: TIMEOUT_MS })
      let stdout = ''
      let stderr = ''
      child.stdout.on('data', (d) => (stdout += d))
      child.stderr.on('data', (d) => (stderr += d))
      child.on('error', reject)
      child.on('close', (code, signal) =>
        signal
          ? reject(new Error(`claude -p killed by ${signal} (timeout?)`))
          : resolve({ code, stdout, stderr }),
      )
      child.stdin.end(prompt)
    })
    let out: ClaudeResult
    try {
      out = JSON.parse(stdout) as ClaudeResult
    } catch {
      throw new Error(
        `claude -p exited ${code} without JSON: ${(stderr || stdout).slice(-300)}`,
      )
    }
    if (out.is_error)
      throw new Error(
        `claude -p ${out.subtype ?? 'error'}: ${String(out.result).slice(0, 300)}`,
      )
    return out
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

export const askClaude: Ask = async (req) => {
  const out = await runClaude(req)
  if (out.structured_output === undefined)
    throw new Error('claude -p returned no structured output')
  return out.structured_output
}
