import 'fake-indexeddb/auto'
import { IDBFactory } from 'fake-indexeddb'
import { vi } from 'vitest'
import { __resetDocumentStorageForTests } from '@/lib/document-storage'
import { __resetVersionHistoryForTests } from '@/lib/version-history'

/** Messages come back as their key (plus the values, so interpolated names are visible in assertions). */
export const translate = (key: string, values?: Record<string, unknown>) => (values ? `${key} ${Object.values(values).join(' ')}` : key)

/** For `vi.mock('next-intl', ...)`: one stable translator, as the real hook returns. */
export const nextIntlMock = () => ({ useTranslations: () => translate })

export const sonnerMock = () => ({ toast: { error: vi.fn(), success: vi.fn() } })

/** A clean browser: no saved documents, no localStorage, a fresh IndexedDB. */
export function resetBrowserStorage() {
  ;(globalThis as { indexedDB: IDBFactory }).indexedDB = new IDBFactory()
  __resetDocumentStorageForTests()
  __resetVersionHistoryForTests()
  localStorage.clear()
}
