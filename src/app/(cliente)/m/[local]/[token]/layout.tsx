import { connection } from 'next/server'
import { getLocalPorSlug } from '@/server/dal'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import type { ReactNode } from 'react'

interface Props {
  children: ReactNode
  params: Promise<{ local: string; token: string }>
}

async function LocalShell({ params, children }: Props) {
  await connection()
  const { local: slug } = await params
  const local = await getLocalPorSlug(slug)
  if (!local) notFound()
  return (
    <div
      style={{
        '--color-marca':       local.colorPrimario,
        '--color-texto-marca': local.colorAcento,
      } as React.CSSProperties}
      className="min-h-dvh bg-papel"
    >
      {children}
    </div>
  )
}

export default function LayoutCliente({ children, params }: Props) {
  return (
    <div className="min-h-dvh bg-papel">
      <Suspense>
        <LocalShell params={params}>{children}</LocalShell>
      </Suspense>
    </div>
  )
}
