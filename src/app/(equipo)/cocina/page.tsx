export const instant = false

import { getMiMembership, getLocalPorId } from '@/server/dal'
import { redirect } from 'next/navigation'
import { PanelCocina } from '@/features/cocina/components/PanelCocina'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Cocina' }

export default async function PaginaCocina() {
  const membership = await getMiMembership()
  if (!membership) redirect('/login')
  if (!['cocina', 'admin'].includes(membership.rol)) redirect('/caja')

  const local = await getLocalPorId(membership.localId)
  if (!local) redirect('/login')

  return <PanelCocina localId={local.id} localNombre={local.nombre} />
}
