import { afterEach, describe, expect, it, vi } from 'vitest'
import { guarded, logEvent } from './log'
import { rateLimitKey } from './request'

afterEach(() => vi.restoreAllMocks())

describe('logEvent', () => {
  it('writes one JSON line per event with the level it was given', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    logEvent('warn', 'sync_rate_limited', { kind: 'writes' })
    const line = JSON.parse(warn.mock.calls[0][0] as string)
    expect(line).toMatchObject({ level: 'warn', event: 'sync_rate_limited', kind: 'writes' })
    expect(Date.parse(line.time)).not.toBeNaN()
  })
})

describe('guarded', () => {
  it('passes a response through', async () => {
    expect((await guarded('x', () => new Response('ok'))).status).toBe(200)
  })

  it('turns a failure into a logged 503 that leaks nothing', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const response = await guarded('sync.write', async () => {
      throw new Error('connect ECONNREFUSED redis.internal:6379')
    })
    expect(response.status).toBe(503)
    expect(await response.json()).toEqual({ error: 'unavailable' })
    expect(JSON.parse(error.mock.calls[0][0] as string)).toMatchObject({ level: 'error', event: 'api_error', route: 'sync.write' })
  })
})

describe('rateLimitKey', () => {
  const req = (headers: Record<string, string>) => new Request('http://localhost/', { headers })

  it('is the address when there is one', () => {
    expect(rateLimitKey(req({ 'x-real-ip': '203.0.113.9' }))).toBe('203.0.113.9')
  })

  it('keeps clients without an address apart, and the same client together', () => {
    const a = rateLimitKey(req({ 'user-agent': 'Chrome', 'accept-language': 'es' }))
    expect(a).toMatch(/^anon-[0-9a-f]{16}$/)
    expect(rateLimitKey(req({ 'user-agent': 'Chrome', 'accept-language': 'es' }))).toBe(a)
    expect(rateLimitKey(req({ 'user-agent': 'Safari', 'accept-language': 'es' }))).not.toBe(a)
  })
})
