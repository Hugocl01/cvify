import { createShare, status } from '@/lib/server/share-api'
import { getShareStore } from '@/lib/server/share-store'

// Optional short links (see lib/server/share-store.ts). Always dynamic: it reads the request and the store.
export const dynamic = 'force-dynamic'

export function GET() {
  return status(getShareStore())
}

export function POST(request: Request) {
  return createShare(request, getShareStore())
}
