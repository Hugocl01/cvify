import { guarded } from '@/lib/server/log'
import { syncStatus } from '@/lib/server/sync-api'
import { getSyncStore } from '@/lib/server/sync-store'

// Optional multi-device sync (see lib/server/sync-store.ts). Always dynamic: it reads the request and the store.
export const dynamic = 'force-dynamic'

export function GET() {
  return guarded('sync.status', () => syncStatus(getSyncStore()))
}
