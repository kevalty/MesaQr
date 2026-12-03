import { connection } from 'next/server'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { getLocalAdminPorId } from '@/server/dal/admin'
import { LocalNav } from '@/features/admin/components/LocalNav'

async function LocalContent({
  params,
  children,
}: {
  params: Promise<{ localId: string }>
  children: React.ReactNode
}) {
  await connection()
  const { localId } = await params
  const local = await getLocalAdminPorId(localId)
  if (!local) notFound()

  return (
    <div className="flex flex-col min-h-full">
      <div className="bg-admin-sidebar border-b border-white/6 px-6 pt-5 pb-0">
        <div className="flex items-center gap-3 mb-4">
          <Link href="/admin/restaurantes" className="text-admin-suave hover:text-admin-texto">
            <ArrowLeft className="h-4 w-4" />
          </Link>
          {local.logoUrl && (
            <img src={local.logoUrl} alt="" className="h-7 w-7 rounded object-cover" />
          )}
          <h1 className="font-bold font-display text-admin-texto">{local.nombre}</h1>
          <span className="text-xs text-admin-suave">/{local.slug}</span>
          {local.esDemo && (
            <span className="text-[10px] px-2 py-0.5 bg-admin-amarillo/20 text-admin-amarillo rounded-full">
              Demo
            </span>
          )}
        </div>
        <LocalNav localId={localId} />
      </div>
      <div className="flex-1 p-6">
        {children}
      </div>
    </div>
  )
}

export default function LocalLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ localId: string }>
}) {
  return (
    <Suspense>
      <LocalContent params={params}>{children}</LocalContent>
    </Suspense>
  )
}
