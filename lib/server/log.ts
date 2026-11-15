/**
 * Structured server logs: one JSON object per line, which Vercel's log search (and any log shipper) can filter by
 * `event`. Deliberately carries no document data, addresses or ids — only what happened and where.
 */

type Level = 'info' | 'warn' | 'error'

export function logEvent(level: Level, event: string, fields: Record<string, string | number | boolean> = {}) {
  const line = JSON.stringify({ time: new Date().toISOString(), level, event, ...fields })
  if (level === 'error') console.error(line)
  else if (level === 'warn') console.warn(line)
  else console.log(line)
}

/**
 * Runs an API handler; if it throws (the Redis store being unreachable, say) the failure is logged and the caller
 * gets a clean 503 instead of an unhandled exception.
 */
export async function guarded(route: string, handler: () => Promise<Response> | Response): Promise<Response> {
  try {
    return await handler()
  } catch (error) {
    logEvent('error', 'api_error', { route, message: error instanceof Error ? error.message.slice(0, 200) : 'unknown' })
    return new Response(JSON.stringify({ error: 'unavailable' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' },
    })
  }
}
