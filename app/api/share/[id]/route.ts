import { guarded } from '@/lib/server/log'
import { deleteShare, readShare } from '@/lib/server/share-api'
import { getShareStore } from '@/lib/server/share-store'

export const dynamic = 'force-dynamic'

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return guarded('share.read', () => readShare(id, getShareStore()))
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return guarded('share.delete', () => deleteShare(request, id, getShareStore()))
}
