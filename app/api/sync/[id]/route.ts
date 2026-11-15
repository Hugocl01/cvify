import { guarded } from '@/lib/server/log'
import { deleteSync, readSync, writeSync } from '@/lib/server/sync-api'
import { getShareStore } from '@/lib/server/share-store'
import { getSyncStore } from '@/lib/server/sync-store'

export const dynamic = 'force-dynamic'

type Params = { params: Promise<{ id: string }> }

export async function GET(request: Request, { params }: Params) {
  const { id } = await params
  return guarded('sync.read', () => readSync(request, id, getSyncStore(), getShareStore()))
}

export async function PUT(request: Request, { params }: Params) {
  const { id } = await params
  return guarded('sync.write', () => writeSync(request, id, getSyncStore(), getShareStore()))
}

export async function DELETE(request: Request, { params }: Params) {
  const { id } = await params
  return guarded('sync.delete', () => deleteSync(request, id, getSyncStore()))
}
