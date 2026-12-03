'use server'
import { crearClienteServidor } from '@/lib/supabase/server'
import { CrearPedidoSchema } from '../schemas/pedido'

export async function crearPedido(input: unknown): Promise<{ pedidoId: string; codigoCorto: string } | { error: string }> {
  const parsed = CrearPedidoSchema.safeParse(input)
  if (!parsed.success) return { error: 'datos_invalidos' }

  const { sesionId, nombreCliente, items, claveIdempotencia } = parsed.data
  const supabase = await crearClienteServidor()

  // shortcut: rpc args cast hasta que se generen tipos con supabase CLI
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase as any).rpc('crear_pedido', {
    p_sesion_id:          sesionId,
    p_items:              items,
    p_nombre_cliente:     nombreCliente,
    p_clave_idempotencia: claveIdempotencia,
  }) as { data: { pedido_id: string; codigo: string } | null; error: { message: string } | null }

  if (error) return { error: error.message }
  if (!data) return { error: 'sin_respuesta' }
  return { pedidoId: data.pedido_id, codigoCorto: data.codigo }
}
