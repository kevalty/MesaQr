'use server'
import { z } from 'zod'
import { crearClienteServidor } from '@/lib/supabase/server'

export async function getTarjetaCliente(localId: string) {
  const parsed = z.string().uuid().safeParse(localId)
  if (!parsed.success) return { ok: false, error: 'datos_invalidos' } as const

  const supabase = await crearClienteServidor()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase as any).rpc('get_tarjeta_cliente', {
    p_local_id: parsed.data,
  }) as { data: { tarjeta_id: string | null; total_sellos: number } | null; error: { message: string } | null }

  if (error) return { ok: false, error: error.message } as const
  return { ok: true, tarjetaId: data?.tarjeta_id ?? null, totalSellos: data?.total_sellos ?? 0 } as const
}

export async function registrarClienteConConsentimiento(localId: string, telefono: string, nombre: string) {
  const parsed = z.object({
    localId:  z.string().uuid(),
    telefono: z.string().min(7).max(20),
    nombre:   z.string().max(80),
  }).safeParse({ localId, telefono, nombre })
  if (!parsed.success) return { ok: false, error: 'datos_invalidos' } as const

  const supabase = await crearClienteServidor()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase as any).rpc('registrar_cliente_con_consentimiento', {
    p_local_id: parsed.data.localId,
    p_telefono: parsed.data.telefono,
    p_nombre:   parsed.data.nombre,
  }) as { data: { tarjeta_id: string; total_sellos: number } | null; error: { message: string } | null }

  if (error) return { ok: false, error: error.message } as const
  if (!data) return { ok: false, error: 'sin_respuesta' } as const
  return { ok: true, tarjetaId: data.tarjeta_id, totalSellos: data.total_sellos } as const
}
