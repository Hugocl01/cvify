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
