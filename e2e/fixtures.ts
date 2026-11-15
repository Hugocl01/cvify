import { test as base, type BrowserContext } from '@playwright/test'

export { expect } from '@playwright/test'

/**
 * The production CSP carries `upgrade-insecure-requests`. Chromium exempts localhost from it; WebKit does not,
 * and asks for every script of `http://localhost:3100` over https, so nothing loads. The tests serve the build
 * over plain http, so for WebKit that one directive is removed from the responses — everything else in the
 * policy is still enforced. (On the real, https site the directive changes nothing: every URL is same-origin.)
 */
/** Applies the WebKit workaround above to a context (a test that opens its own contexts needs this too). */
export async function allowPlainHttp(context: BrowserContext, browserName: string) {
  if (browserName !== 'webkit') return
  await context.route('**/*', async (route) => {
    try {
      const response = await route.fetch({ maxRedirects: 0 })
      const headers = response.headers()
      // Playwright can't fulfil a request with a 3xx, so a redirect is handed back as a page that follows it.
      if (response.status() >= 300 && response.status() < 400 && headers.location) {
        const target = new URL(headers.location, route.request().url()).href
        await route.fulfill({ status: 200, contentType: 'text/html', body: `<meta http-equiv="refresh" content="0;url=${target}">` })
        return
      }
      const csp = headers['content-security-policy']
      if (csp) headers['content-security-policy'] = csp.replace(/;\s*upgrade-insecure-requests/, '')
      await route.fulfill({ response, headers })
    } catch (error) {
      // The page or the test finished while the request was still in flight: nothing is waiting for the answer.
      if (!/disposed|closed|has been|Target page|aborted/i.test(String(error))) throw error
    }
  })
}

export const test = base.extend({
  context: async ({ context, browserName }, provide) => {
    await allowPlainHttp(context, browserName)
    await provide(context)
  },
})
