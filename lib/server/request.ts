import { createHash } from 'node:crypto'

/** Request helpers shared by the API routes (short links and sync). */

/** Allows requests with no `Origin` (non-browser clients, same-origin GETs) and browser requests from this host. */
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin')
  if (!origin) return true
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host')
  try {
    return new URL(origin).host === host
  } catch {
    return false
  }
}

/**
 * The address to rate-limit by. `x-forwarded-for` is a list the *client* can prepend to, so its first entry
 * is whatever the caller wants it to be. Prefer what the platform sets itself (Vercel overwrites
 * `x-vercel-forwarded-for` and `x-real-ip`), then the last forwarded entry — the one appended by the
 * nearest proxy, which the client can't forge.
 */
export function clientIp(request: Request): string {
  const { headers } = request
  const platform = headers.get('x-vercel-forwarded-for') ?? headers.get('x-real-ip')
  if (platform?.trim()) return platform.split(',')[0].trim()
  const forwarded = headers.get('x-forwarded-for')?.split(',')
  return forwarded?.[forwarded.length - 1]?.trim() || 'unknown'
}

/**
 * What to count a request against. Normally the address; with none to be found, every such client used to share
 * one bucket, so a single one could use up the limit for all of them. Splitting those by a hash of what the browser
 * says about itself is no defence against someone determined (headers can be varied) but keeps ordinary clients apart.
 */
export function rateLimitKey(request: Request): string {
  const ip = clientIp(request)
  if (ip !== 'unknown') return ip
  const traits = `${request.headers.get('user-agent') ?? ''}|${request.headers.get('accept-language') ?? ''}`
  return `anon-${createHash('sha256').update(traits).digest('hex').slice(0, 16)}`
}
