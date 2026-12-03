'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { EstadoPedidoCliente } from './EstadoPedidoCliente'

interface EstadoPedidoPageProps {
  pedidoId: string
  localSlug: string
  token: string
  pagoIdInicial?: string
  necesitaFactura?: boolean
  whatsappNumero?: string | null
  banco?: string | null
  numeroCuenta?: string | null
  nombreCuenta?: string | null
}

export function EstadoPedidoPage({ pedidoId, localSlug, token, pagoIdInicial, necesitaFactura, whatsappNumero, banco, numeroCuenta, nombreCuenta }: EstadoPedidoPageProps) {
  const router = useRouter()
  const [mesaNumero, setMesaNumero] = useState(0)
  const [mesaTipo,   setMesaTipo]   = useState<'mesa' | 'mostrador'>('mesa')
  const [localId, setLocalId]       = useState<string | null>(null)
  const [sesionId, setSesionId]     = useState<string | null>(null)

  useEffect(() => {
    try {
      const guardado = localStorage.getItem(`sesion_v1_${localSlug}_${token}`)
      if (guardado) {
        const parsed = JSON.parse(guardado) as { sesion_id: string; mesa_numero: number; mesa_tipo?: string; local_id?: string }
        setMesaNumero(parsed.mesa_numero)
        setMesaTipo((parsed.mesa_tipo as 'mesa' | 'mostrador') ?? 'mesa')
        setLocalId(parsed.local_id ?? null)
        setSesionId(parsed.sesion_id ?? null)
      }
    } catch { /* ignore */ }
  }, [localSlug, token])

  return (
    <EstadoPedidoCliente
      pedidoId={pedidoId}
      mesaNumero={mesaNumero}
      mesaTipo={mesaTipo}
      localId={localId}
      sesionId={sesionId}
      pagoIdInicial={pagoIdInicial}
      necesitaFactura={necesitaFactura}
      whatsappNumero={whatsappNumero}
      banco={banco}
      numeroCuenta={numeroCuenta}
      nombreCuenta={nombreCuenta}
      onNuevoPedido={() => router.push(`/m/${localSlug}/${token}`)}
    />
  )
}
