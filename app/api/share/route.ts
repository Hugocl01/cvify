import { guarded } from '@/lib/server/log'
import { createShare, status } from '@/lib/server/share-api'
import { getShareStore } from '@/lib/server/share-store'

// Optional short links (see lib/server/share-store.ts). Always dynamic: it reads the request and the store.
export const dynamic = 'force-dynamic'

export function GET() {
  return guarded('share.status', () => status(getShareStore()))
}

export function POST(request: Request) {
  return guarded('share.create', () => createShare(request, getShareStore()))
}
