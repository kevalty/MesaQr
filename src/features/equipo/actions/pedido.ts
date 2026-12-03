'use server'
import { z } from 'zod'
import { crearClienteServidor } from '@/lib/supabase/server'

type RpcResult = { ok: false; error: string } | { ok: true; data: unknown }

async function rpc(fn: string, args: Record<string, unknown>): Promise<RpcResult> {
  const supabase = await crearClienteServidor()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase as any).rpc(fn, args) as {
    data: unknown; error: { message: string } | null
  }
  if (error) return { ok: false, error: error.message }
  return { ok: true, data }
}

export async function confirmarPago(pagoId: string) {
  const parsed = z.string().uuid().safeParse(pagoId)
  if (!parsed.success) return { ok: false, error: 'datos_invalidos' } as const
  return rpc('confirmar_pago', { p_pago_id: parsed.data, p_verificado: true })
}

export async function rechazarPago(pagoId: string, motivo: string) {
  const parsed = z.object({ pagoId: z.string().uuid(), motivo: z.string().min(1).max(500) })
    .safeParse({ pagoId, motivo })
  if (!parsed.success) return { ok: false, error: 'datos_invalidos' } as const
  return rpc('rechazar_pago', { p_pago_id: parsed.data.pagoId, p_motivo: parsed.data.motivo })
}

export async function atenderAviso(avisoId: string) {
  const parsed = z.string().uuid().safeParse(avisoId)
  if (!parsed.success) return { ok: false, error: 'datos_invalidos' } as const
  return rpc('atender_aviso', { p_aviso_id: parsed.data })
}

export async function marcarFacturado(codigoQr: string) {
  const parsed = z.string().min(1).safeParse(codigoQr)
  if (!parsed.success) return { ok: false, error: 'datos_invalidos' } as const
  return rpc('marcar_facturado', { p_codigo_qr: parsed.data })
}

export async function getPagoActivoCaja(pedidoId: string) {
  const parsed = z.string().uuid().safeParse(pedidoId)
  if (!parsed.success) return { ok: false, error: 'datos_invalidos' } as const
  const supabase = await crearClienteServidor()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase as any).rpc('get_pago_activo_caja', {
    p_pedido_id: parsed.data,
  }) as {
    data: {
      pago_id: string | null; metodo: string; estado: string
      monto_centavos: number; motivo_rechazo: string | null
      comprobante_ruta: string | null
    } | null
    error: { message: string } | null
  }
  if (error) return { ok: false, error: error.message } as const
  if (!data?.pago_id) return { ok: true, pago: null } as const
  return { ok: true, pago: data } as const
}

export async function getDatosFacturaPorCodigo(codigoQr: string) {
  const parsed = z.string().min(1).safeParse(codigoQr)
  if (!parsed.success) return { ok: false, error: 'datos_invalidos' } as const
  const supabase = await crearClienteServidor()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase as any).rpc('get_datos_factura_por_codigo', {
    p_codigo_qr: parsed.data,
  }) as {
    data: {
      id: string; tipo_id: string; numero_id: string; razon_social: string
      correo: string | null; direccion: string | null
      facturado_en: string | null; codigo_qr: string
    } | null
    error: { message: string } | null
  }
  if (error) return { ok: false, error: error.message } as const
  if (!data) return { ok: false, error: 'sin_respuesta' } as const
  return { ok: true, datos: data } as const
}

export async function cobrarPedido(pedidoId: string, metodo: 'efectivo' | 'tarjeta') {
  const parsed = z.object({ pedidoId: z.string().uuid(), metodo: z.enum(['efectivo', 'tarjeta']) })
    .safeParse({ pedidoId, metodo })
  if (!parsed.success) return { ok: false, error: 'datos_invalidos' } as const
  return rpc('cobrar_pedido', { p_pedido_id: parsed.data.pedidoId, p_metodo: parsed.data.metodo })
}

export async function anularPedido(pedidoId: string, motivo: string) {
  const parsed = z.object({ pedidoId: z.string().uuid(), motivo: z.string().min(1).max(500) })
    .safeParse({ pedidoId, motivo })
  if (!parsed.success) return { ok: false, error: 'datos_invalidos' } as const
  return rpc('anular_pedido', { p_pedido_id: parsed.data.pedidoId, p_motivo: parsed.data.motivo })
}

export async function avanzarPedido(pedidoId: string, nuevoEstado: string) {
  const parsed = z.object({ pedidoId: z.string().uuid(), nuevoEstado: z.enum(['en_preparacion', 'listo', 'entregado', 'confirmado']) })
    .safeParse({ pedidoId, nuevoEstado })
  if (!parsed.success) return { ok: false, error: 'datos_invalidos' } as const
  return rpc('avanzar_pedido', { p_pedido_id: parsed.data.pedidoId, p_nuevo_estado: parsed.data.nuevoEstado })
}
