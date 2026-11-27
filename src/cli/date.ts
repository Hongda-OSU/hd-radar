/** Local calendar date as YYYY-MM-DD. */
export function localDate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export const DAY_MS = 24 * 60 * 60 * 1000

/** True when `iso` falls in the 24 hours before `now`. */
export function withinLastDay(
  iso: string | null | undefined,
  now: Date,
): boolean {
  if (!iso) return false
  const t = Date.parse(iso)
  return Number.isFinite(t) && t <= now.getTime() && now.getTime() - t <= DAY_MS
}
