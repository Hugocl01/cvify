import type { routing } from '@/i18n/routing'
import type messages from './messages/es.json'

// Types next-intl's translators against the message file: a misspelled or missing key is a compile error
// instead of a runtime one, and `locale` values are checked against the configured locales.
declare module 'next-intl' {
  interface AppConfig {
    Locale: (typeof routing.locales)[number]
    Messages: typeof messages
  }
}
