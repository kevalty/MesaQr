export const instant = false

import { getMisMemberships, getLocalPorId } from '@/server/dal'
import { redirect } from 'next/navigation'
import { PanelCaja } from '@/features/caja/components/PanelCaja'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Caja' }

export default async function PaginaCaja({
  searchParams,
}: {
  searchParams: Promise<{ local?: string }>
}) {
  const memberships = await getMisMemberships()
  if (memberships.length === 0) redirect('/login')

  const cajaMemberships = memberships.filter(m => ['cajero', 'admin'].includes(m.rol))
  if (cajaMemberships.length === 0) redirect('/cocina')

  const { local: localParam } = await searchParams
  const membership = localParam
    ? cajaMemberships.find(m => m.localId === localParam) ?? cajaMemberships[0]
    : cajaMemberships[0]

  if (cajaMemberships.length > 1 && !localParam) {
    const locales = await Promise.all(cajaMemberships.map(m => getLocalPorId(m.localId)))
    return (
      <div className="min-h-dvh bg-papel flex flex-col items-center justify-center p-6 gap-4">
        <h1 className="font-display font-bold text-xl text-tinta">Selecciona tu local</h1>
        <div className="w-full max-w-sm space-y-3">
          {locales.map((local) => local && (
            <a
              key={local.id}
              href={`/caja?local=${local.id}`}
              className="block w-full text-center px-4 py-3 bg-superficie border border-borde rounded-hoja font-medium text-tinta hover:border-sello/50 transition-colors"
            >
              {local.nombre}
            </a>
          ))}
        </div>
      </div>
    )
  }

  const local = await getLocalPorId(membership?.localId ?? cajaMemberships[0]!.localId)
  if (!local) redirect('/login')

  return <PanelCaja localId={local.id} localNombre={local.nombre} />
}
