import 'server-only'
import { crearClienteServidor } from '@/lib/supabase/server'

interface PedidoItemRaw {
  id: string; nombre_snapshot: string; precio_snapshot: number
  cantidad: number; modificadores_json: unknown; nota: string | null
}
interface PedidoRaw {
  id: string; codigo_corto: string; estado_pedido: string; estado_pago: string
  total_centavos: number; creado_en: string; confirmado_en: string | null
  pedido_items: PedidoItemRaw[]
  sesiones_mesa: { mesas: { numero: number; tipo: string } | null } | null
}

export interface ItemPedidoDTO {
  id: string; nombre: string; precioCentavos: number
  cantidad: number; modificadores: string[]; nota: string | null
}
export interface PedidoDTO {
  id: string; codigoCorto: string
  estadoPedido: 'enviado'|'confirmado'|'en_preparacion'|'listo'|'entregado'|'anulado'
  estadoPago: 'pendiente'|'en_revision'|'pagado'|'rechazado'
  totalCentavos: number; creadoEn: string; confirmadoEn?: string
  items: ItemPedidoDTO[]
  mesaNumero?: number
  mesaTipo?: 'mesa' | 'mostrador'
}

function mapearPedido(p: PedidoRaw): PedidoDTO {
  const mesa = p.sesiones_mesa?.mesas
  return {
    id:            p.id,
    codigoCorto:   p.codigo_corto,
    estadoPedido:  p.estado_pedido as PedidoDTO['estadoPedido'],
    estadoPago:    p.estado_pago   as PedidoDTO['estadoPago'],
    totalCentavos: p.total_centavos,
    creadoEn:      p.creado_en,
    confirmadoEn:  p.confirmado_en ?? undefined,
    mesaNumero:    mesa?.numero ?? undefined,
    mesaTipo:      mesa ? (mesa.tipo as 'mesa' | 'mostrador') : undefined,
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
  id, codigo_corto, estado_pedido, estado_pago, total_centavos, creado_en, confirmado_en,
  pedido_items ( id, nombre_snapshot, precio_snapshot, cantidad, modificadores_json, nota ),
  sesiones_mesa ( mesas ( numero, tipo ) )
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
