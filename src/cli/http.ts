const TIMEOUT_MS = 20_000
const HEADERS = { 'User-Agent': 'hd-radar/0.1' }

async function get(url: string): Promise<Response> {
  const res = await fetch(url, {
    headers: HEADERS,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`)
  return res
}

export async function getJson<T = unknown>(url: string): Promise<T> {
  return (await get(url)).json() as Promise<T>
}

export async function getText(url: string): Promise<string> {
  return (await get(url)).text()
}
