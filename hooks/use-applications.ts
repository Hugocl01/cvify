'use client'

import { useSyncExternalStore } from 'react'
import { applicationActions, getApplications, subscribeApplications } from '@/lib/applications-store'
import type { JobApplication } from '@/types/application'

const NOT_LOADED: JobApplication[] | null = null

/** `applications` is null until the client has read localStorage (so server and first client render match). */
export function useApplications() {
  const applications = useSyncExternalStore(subscribeApplications, getApplications, () => NOT_LOADED)
  return { applications, isLoaded: applications !== null, ...applicationActions }
}
