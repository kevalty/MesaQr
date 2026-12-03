export const instant = false

import { getMiMembership, getLocalPorId } from '@/server/dal'
import { redirect } from 'next/navigation'
import { PanelCaja } from '@/features/caja/components/PanelCaja'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Caja' }

export default async function PaginaCaja() {
  const membership = await getMiMembership()
  if (!membership) redirect('/login')
  if (!['cajero', 'admin'].includes(membership.rol)) redirect('/cocina')

  const local = await getLocalPorId(membership.localId)
  if (!local) redirect('/login')

  return <PanelCaja localId={local.id} localNombre={local.nombre} />
}
