import { getLocalPorSlug } from '@/server/dal'
import { notFound } from 'next/navigation'
import { EstadoPedidoPage } from '@/features/menu/components/EstadoPedidoPage'
import type { Metadata } from 'next'

interface Props {
  params: Promise<{ local: string; token: string; pedidoId: string }>
  searchParams: Promise<{ pago?: string; factura?: string }>
}

export const metadata: Metadata = { title: 'Estado de tu pedido' }

export const instant = false

export default async function PaginaEstado({ params, searchParams }: Props) {
  const { local: slug, token, pedidoId } = await params
  const { pago: pagoId, factura } = await searchParams
  const local = await getLocalPorSlug(slug)
  if (!local) notFound()

  return (
    <EstadoPedidoPage
      pedidoId={pedidoId}
      localSlug={slug}
      token={token}
      pagoIdInicial={pagoId}
      necesitaFactura={!!factura}
      whatsappNumero={local.whatsappNumero}
      banco={local.banco}
      numeroCuenta={local.numeroCuenta}
      nombreCuenta={local.nombreCuenta}
    />
  )
}
