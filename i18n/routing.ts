import { hasLocale, type Locale } from 'next-intl'
import { defineRouting } from 'next-intl/routing'
import { createNavigation } from 'next-intl/navigation'

export const routing = defineRouting({
  // Spanish only. next-intl is kept (rather than hard-coding strings) so the message files stay the single
  // source of copy and another language can be added later by listing it here and adding messages/<locale>.json.
  locales: ['es'],
  defaultLocale: 'es',
  localePrefix: 'as-needed',
  // One locale: remembering the visitor's language in a cookie would be the only cookie the site sets, for no benefit.
  localeCookie: false,
})

export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing)

/**
 * Narrows the `[locale]` route segment (a plain string) to a configured locale. The layout already answers 404 for
 * anything else, so the fallback only keeps the types honest.
 */
export function resolveLocale(value: string): Locale {
  return hasLocale(routing.locales, value) ? value : routing.defaultLocale
}
