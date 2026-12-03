'use client'
import { useState, useEffect, useCallback } from 'react'
import { getClienteNavegador } from '@/lib/supabase/browser'
import type { RealtimeChannel } from '@supabase/supabase-js'
import type { PedidoDTO } from '@/server/dal/pedidos'

type ItemRaw = {
  id: string; nombre_snapshot: string; precio_snapshot: number
  cantidad: number; modificadores_json: unknown; nota: string | null
}
type PedidoRaw = {
  id: string; codigo_corto: string; estado_pedido: string; estado_pago: string
  total_centavos: number; creado_en: string; confirmado_en: string | null
  pedido_items: ItemRaw[]
  sesiones_mesa: { mesas: { numero: number; tipo: string } | null } | null
}

const SELECT = `
  id, codigo_corto, estado_pedido, estado_pago, total_centavos, creado_en, confirmado_en,
  pedido_items ( id, nombre_snapshot, precio_snapshot, cantidad, modificadores_json, nota ),
  sesiones_mesa ( mesas ( numero, tipo ) )
`

function mapearPedido(p: PedidoRaw): PedidoDTO {
  const mesa = p.sesiones_mesa?.mesas
  return {
    id: p.id, codigoCorto: p.codigo_corto,
    estadoPedido: p.estado_pedido as PedidoDTO['estadoPedido'],
    estadoPago:   p.estado_pago   as PedidoDTO['estadoPago'],
    totalCentavos: p.total_centavos, creadoEn: p.creado_en,
    confirmadoEn: p.confirmado_en ?? undefined,
    mesaNumero: mesa?.numero ?? undefined,
    mesaTipo: mesa ? (mesa.tipo as 'mesa' | 'mostrador') : undefined,
    items: (p.pedido_items ?? []).map(i => ({
      id: i.id, nombre: i.nombre_snapshot, precioCentavos: i.precio_snapshot,
      cantidad: i.cantidad,
      modificadores: Array.isArray(i.modificadores_json) ? i.modificadores_json as string[] : [],
      nota: i.nota,
    })),
  }
}

export function usePedidosRealtime(localId: string, estados: string[]) {
  const [pedidos, setPedidos] = useState<PedidoDTO[]>([])
  const [cargando, setCargando] = useState(true)

  const cargar = useCallback(async () => {
    const supabase = getClienteNavegador()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data } = await (supabase as any)
      .from('pedidos')
      .select(SELECT)
      .eq('local_id', localId)
      .in('estado_pedido', estados)
      .order('creado_en', { ascending: true }) as { data: PedidoRaw[] | null }
    if (data) setPedidos(data.map(mapearPedido))
    setCargando(false)
  }, [localId, estados.join(',')])

  useEffect(() => {
    let vivo = true
    let canal: RealtimeChannel | null = null
    const supabase = getClienteNavegador()

    cargar()

    void (async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!vivo) return
      if (session) await supabase.realtime.setAuth(session.access_token)
      if (!vivo) return
      canal = supabase
        .channel(`local:${localId}:pedidos`)
        .on('postgres_changes', {
          event: '*', schema: 'public', table: 'pedidos', filter: `local_id=eq.${localId}`,
        }, () => void cargar())
        .subscribe()
    })()

    const timer = setInterval(cargar, 15_000)
    return () => { vivo = false; clearInterval(timer); if (canal) void supabase.removeChannel(canal) }
  }, [cargar, localId])

  return { pedidos, cargando, recargar: cargar }
}
