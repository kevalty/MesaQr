export const instant = false

import { getMisMemberships, getLocalPorId } from '@/server/dal'
import { redirect } from 'next/navigation'
import { PanelCocina } from '@/features/cocina/components/PanelCocina'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Cocina' }

export default async function PaginaCocina({
  searchParams,
}: {
  searchParams: Promise<{ local?: string }>
}) {
  const memberships = await getMisMemberships()
  if (memberships.length === 0) redirect('/login')

  const cocinaMemberships = memberships.filter(m => ['cocina', 'admin'].includes(m.rol))
  if (cocinaMemberships.length === 0) redirect('/caja')

  const { local: localParam } = await searchParams
  const membership = localParam
    ? cocinaMemberships.find(m => m.localId === localParam) ?? cocinaMemberships[0]
    : cocinaMemberships[0]

  if (cocinaMemberships.length > 1 && !localParam) {
    const locales = await Promise.all(cocinaMemberships.map(m => getLocalPorId(m.localId)))
    return (
      <div className="min-h-dvh bg-papel flex flex-col items-center justify-center p-6 gap-4">
        <h1 className="font-display font-bold text-xl text-tinta">Selecciona tu local</h1>
        <div className="w-full max-w-sm space-y-3">
          {locales.map((local) => local && (
            <a
              key={local.id}
              href={`/cocina?local=${local.id}`}
              className="block w-full text-center px-4 py-3 bg-superficie border border-borde rounded-hoja font-medium text-tinta hover:border-sello/50 transition-colors"
            >
              {local.nombre}
            </a>
          ))}
        </div>
      </div>
    )
  }

  const local = await getLocalPorId(membership?.localId ?? cocinaMemberships[0]!.localId)
  if (!local) redirect('/login')

  return <PanelCocina localId={local.id} localNombre={local.nombre} />
}
