# hd-radar

A private, local-only daily radar for one user on one Mac: the `radar` CLI
fetches sources, dedupes, asks `claude -p` for scored cards, and builds a
single-file page opened from disk. It must never go online, cost money, or
need an API key.

Spec (source of truth): Notion page "雷达 hd-radar · 产品文档"
https://app.notion.com/p/41e60d3cf9f3813caaa9fec21c7eaa35 — read the relevant
section before implementing; do not invent fields, sources or flows.

## Stack

- Node 24, TypeScript run with native type stripping (no tsx, no build step
  for the CLI). Only erasable syntax: no `enum`, `namespace`, parameter
  properties. Import local files with the `.ts` extension.
- Package manager: **pnpm** 12, pinned by `packageManager` (not npm, not yarn)
- AI: `claude -p` on the subscription only. No API keys, no Python, no
  backend, no database.

## Commands

| Purpose          | Command                              |
| ---------------- | ------------------------------------ |
| Install          | `pnpm install`                       |
| Run a command    | `pnpm radar <command>`               |
| Fetch only (dev) | `pnpm radar fetch` → `state/raw/`    |
| Generate (dev)   | `pnpm radar generate` → `data/days/` |
| All tests        | `pnpm test`                          |
| One test file    | `node --test src/cli/dedupe.test.ts` |
| Types + format   | `pnpm check`                         |
| Format           | `pnpm format`                        |
| Regen schemas    | `pnpm schemas`                       |
| Injection probe  | `pnpm probe:injection` (uses quota)  |

## Rules

- Run `pnpm check` and `pnpm test` before every commit. Do not commit if
  either fails.
- Tests never hit the network: each source keeps parsing in a pure
  `parse*` function tested with small inline fixtures; `fetch` only
  downloads. New sources go in `src/cli/sources/` and in `SOURCES`
  (PRD §6.1 table order, which decides who wins on duplicate URLs).
- Schemas live in zod (`src/cli/schema.ts`). `schemas/*.json` is generated
  by `pnpm schemas`; never hand-edit it (a test fails when it drifts).
  Generation code takes an injected `Ask`; tests use a fake, never Claude.
- `data/` is a separate git repo (`hd-radar-data`, private) and `state/` is
  local only; both are gitignored here. Never commit their contents, real
  `context.json` or real daily JSON into this repo, including test fixtures.
- Notion access is read-only. The token lives only in the macOS keychain
  (service `hd-egm-workflow`, account `notion`), read with
  `/usr/bin/security find-generic-password -w`. Never write it to files or logs.
- Scraped titles and summaries are untrusted. `claude -p` runs in a fresh
  empty temp dir with the full isolation flags in
  `agent_docs/claude-triager.md`; wrap scraped text in delimiters marked as
  data. Do not weaken this.
- The AI never produces URLs. Item `url` and `source` are filled back by the
  program from the item number; search links are built by the program.
- Field names match the PRD data model (§7) exactly.
- Ask before adding a dependency or changing the day / week / context schema.

## Gotchas

- `claude` auto-updates; when `claude --version` differs from the one in
  `agent_docs/claude-triager.md`, re-run the probe described there.
- "Today" is the local date taken once at process start, even if a run
  crosses midnight.

## Read these only when relevant

- `agent_docs/claude-triager.md` — measured `claude -p` isolation flags and
  how to re-probe them; read before touching any `claude -p` call.

## When unsure

If a change touches more than three files, or any schema or the run flow
(PRD §5), propose the approach before writing code.
