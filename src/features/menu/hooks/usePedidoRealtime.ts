'use client'
import { useState, useEffect } from 'react'
import { getClienteNavegador } from '@/lib/supabase/browser'
import type { RealtimeChannel } from '@supabase/supabase-js'
import type { PedidoDTO, ItemPedidoDTO } from '@/server/dal/pedidos'

type ItemRaw = {
  id: string; nombre_snapshot: string; precio_snapshot: number
  cantidad: number; modificadores_json: unknown; nota: string | null
}

function mapItem(i: ItemRaw): ItemPedidoDTO {
  return {
    id: i.id,
    nombre: i.nombre_snapshot,
    precioCentavos: i.precio_snapshot,
    cantidad: i.cantidad,
    modificadores: Array.isArray(i.modificadores_json) ? i.modificadores_json as string[] : [],
    nota: i.nota,
  }
}

const SELECT = 'id, codigo_corto, estado_pedido, estado_pago, total_centavos, creado_en, pedido_items(id, nombre_snapshot, precio_snapshot, cantidad, modificadores_json, nota)'

export function usePedidoRealtime(pedidoId: string | null) {
  const [pedido, setPedido] = useState<PedidoDTO | null>(null)
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    if (!pedidoId) { setCargando(false); return }
    const supabase = getClienteNavegador()
    let vivo = true
    let canal: RealtimeChannel | null = null

    type PedidoConItems = {
      id: string; codigo_corto: string; estado_pedido: string; estado_pago: string
      total_centavos: number; creado_en: string; pedido_items: ItemRaw[]
    }

    async function cargar() {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const result = await (supabase as any)
        .from('pedidos')
        .select(SELECT)
        .eq('id', pedidoId)
        .single() as { data: PedidoConItems | null }
      if (!vivo) return
      const raw = result.data
      if (!raw) return
      setPedido({
        id: raw.id,
        codigoCorto: raw.codigo_corto,
        estadoPedido: raw.estado_pedido as PedidoDTO['estadoPedido'],
        estadoPago: raw.estado_pago as PedidoDTO['estadoPago'],
        totalCentavos: raw.total_centavos,
        creadoEn: raw.creado_en,
        items: (raw.pedido_items ?? []).map(mapItem),
      })
      setCargando(false)
    }

    cargar()

    void (async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!vivo) return
      if (session) await supabase.realtime.setAuth(session.access_token)
      if (!vivo) return
      canal = supabase
        .channel(`pedido:${pedidoId}`)
        .on('postgres_changes', {
          event: 'UPDATE', schema: 'public', table: 'pedidos', filter: `id=eq.${pedidoId}`,
        }, () => void cargar())
        .subscribe()
    })()

    const timer = setInterval(cargar, 15_000)

    return () => {
      vivo = false
      clearInterval(timer)
      if (canal) void supabase.removeChannel(canal)
    }
  }, [pedidoId])

  return { pedido, cargando }
}
