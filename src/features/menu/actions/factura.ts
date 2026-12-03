'use server'
import { z } from 'zod'
import { crearClienteServidor } from '@/lib/supabase/server'

const FacturaSchema = z.object({
  pagoId:      z.string().uuid(),
  tipoId:      z.enum(['cedula', 'ruc', 'pasaporte']),
  numeroId:    z.string().min(5).max(20),
  razonSocial: z.string().min(2).max(200),
  correo:      z.string().email().optional().or(z.literal('')),
  direccion:   z.string().max(300).optional(),
})

export async function guardarDatosFactura(input: unknown) {
  const parsed = FacturaSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'datos_invalidos' } as const

  const { pagoId, tipoId, numeroId, razonSocial, correo, direccion } = parsed.data
  const supabase = await crearClienteServidor()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase as any).rpc('guardar_datos_factura', {
    p_pago_id:     pagoId,
    p_tipo_id:     tipoId,
    p_numero_id:   numeroId,
    p_razon_social: razonSocial,
    p_correo:      correo ?? '',
    p_direccion:   direccion ?? '',
  }) as { data: { codigo_qr: string } | null; error: { message: string } | null }

  if (error) return { ok: false, error: error.message } as const
  if (!data) return { ok: false, error: 'sin_respuesta' } as const
  return { ok: true, codigoQr: data.codigo_qr } as const
}

export async function getMotivoRechazoPedido(pedidoId: string) {
  const parsed = z.string().uuid().safeParse(pedidoId)
  if (!parsed.success) return { ok: false, error: 'datos_invalidos' } as const

  const supabase = await crearClienteServidor()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase as any).rpc('get_motivo_rechazo_pedido', {
    p_pedido_id: parsed.data,
  }) as { data: { motivo: string | null } | null; error: { message: string } | null }

  if (error) return { ok: false, error: error.message } as const
  return { ok: true, motivo: data?.motivo ?? null } as const
}

export async function getPagoIdPorPedido(pedidoId: string) {
  const parsed = z.string().uuid().safeParse(pedidoId)
  if (!parsed.success) return { ok: false, error: 'datos_invalidos' } as const

  const supabase = await crearClienteServidor()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase as any).rpc('get_pago_id_por_pedido', {
    p_pedido_id: parsed.data,
  }) as { data: { pago_id: string | null } | null; error: { message: string } | null }

  if (error) return { ok: false, error: error.message } as const
  return { ok: true, pagoId: data?.pago_id ?? null } as const
}
