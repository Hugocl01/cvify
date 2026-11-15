'use client'

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { useDocumentStore } from '@/hooks/use-document-store'

type Store = ReturnType<typeof useDocumentStore>

const StoreContext = createContext<{ store: Store; request: () => void } | null>(null)

/**
 * The one document store of the whole app. Editor, dashboard, gallery and applications board used to each create
 * their own, so each loaded, saved and synced on its own and two of them could overwrite one another. Now they
 * share this one, which also stays alive as you move between them.
 *
 * It sits above every page but stays switched off — nothing is read from storage, no sync round runs — until a
 * screen that needs documents asks for it, so the landing and legal pages cost nothing.
 */
export function DocumentStoreProvider({ children }: { children: ReactNode }) {
  const [requested, setRequested] = useState(false)
  const store = useDocumentStore({ enabled: requested })
  const request = useCallback(() => setRequested(true), [])
  return <StoreContext.Provider value={{ store, request }}>{children}</StoreContext.Provider>
}

/** The shared store. Using it from a screen is what switches the store on. */
export function useSharedDocumentStore(): Store {
  const context = useContext(StoreContext)
  if (!context) throw new Error('useSharedDocumentStore needs a <DocumentStoreProvider> above it')
  const { request } = context
  useEffect(() => request(), [request])
  return context.store
}
