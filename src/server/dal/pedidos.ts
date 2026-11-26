import 'server-only'
import { crearClienteServidor } from '@/lib/supabase/server'

interface PedidoItemRaw {
  id: string; nombre_snapshot: string; precio_snapshot: number
  cantidad: number; modificadores_json: unknown; nota: string | null
}
interface PedidoRaw {
  id: string; codigo_corto: string; estado_pedido: string; estado_pago: string
  total_centavos: number; creado_en: string; pedido_items: PedidoItemRaw[]
}

export interface ItemPedidoDTO {
  id: string; nombre: string; precioCentavos: number
  cantidad: number; modificadores: string[]; nota: string | null
}
export interface PedidoDTO {
  id: string; codigoCorto: string; estadoPedido: string; estadoPago: string
  totalCentavos: number; creadoEn: string; items: ItemPedidoDTO[]
}

function mapearPedido(p: PedidoRaw): PedidoDTO {
  return {
    id:            p.id,
    codigoCorto:   p.codigo_corto,
    estadoPedido:  p.estado_pedido,
    estadoPago:    p.estado_pago,
    totalCentavos: p.total_centavos,
    creadoEn:      p.creado_en,
    items: p.pedido_items.map(i => ({
      id:             i.id,
      nombre:         i.nombre_snapshot,
      precioCentavos: i.precio_snapshot,
      cantidad:       i.cantidad,
      modificadores:  Array.isArray(i.modificadores_json) ? (i.modificadores_json as string[]) : [],
      nota:           i.nota,
    })),
  }
}

const SELECT_PEDIDO = `
  id, codigo_corto, estado_pedido, estado_pago, total_centavos, creado_en,
  pedido_items ( id, nombre_snapshot, precio_snapshot, cantidad, modificadores_json, nota )
`

export async function getPedidosSesion(sesionId: string): Promise<PedidoDTO[]> {
  const supabase = await crearClienteServidor()
  const { data, error } = await supabase
    .from('pedidos')
    .select(SELECT_PEDIDO)
    .eq('sesion_id', sesionId)
    .neq('estado_pedido', 'anulado')
    .order('creado_en', { ascending: false })
    .returns<PedidoRaw[]>()

  if (error || !data) return []
  return data.map(mapearPedido)
}

export async function getPedidosLocalActivos(localId: string): Promise<PedidoDTO[]> {
  const supabase = await crearClienteServidor()
  const { data, error } = await supabase
    .from('pedidos')
    .select(SELECT_PEDIDO)
    .eq('local_id', localId)
    .in('estado_pedido', ['enviado', 'confirmado', 'en_preparacion', 'listo'])
    .order('creado_en', { ascending: true })
    .returns<PedidoRaw[]>()

  if (error || !data) return []
  return data.map(mapearPedido)
}
