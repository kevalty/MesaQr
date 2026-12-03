'use server'
import { z } from 'zod'
import { createHash } from 'crypto'
import { crearClienteServidor } from '@/lib/supabase/server'
import { crearClienteServicio } from '@/lib/supabase/service'

export async function iniciarPagoTransferencia(pedidoId: string, localId: string) {
  const parsed = z.object({ pedidoId: z.string().uuid(), localId: z.string().uuid() })
    .safeParse({ pedidoId, localId })
  if (!parsed.success) return { ok: false, error: 'datos_invalidos' } as const

  const supabase = await crearClienteServidor()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase as any).rpc('iniciar_pago_transferencia', {
    p_pedido_id: parsed.data.pedidoId,
    p_local_id:  parsed.data.localId,
  }) as { data: { pago_id: string } | null; error: { message: string } | null }

  if (error) return { ok: false, error: error.message } as const
  if (!data) return { ok: false, error: 'sin_respuesta' } as const
  return { ok: true, pagoId: data.pago_id } as const
}

export async function subirComprobante(formData: FormData) {
  const pedidoId = formData.get('pedidoId')
  const localId  = formData.get('localId')
  const pagoId   = formData.get('pagoId')
  const archivo  = formData.get('archivo')

  const parsed = z.object({
    pedidoId: z.string().uuid(),
    localId:  z.string().uuid(),
    pagoId:   z.string().uuid(),
  }).safeParse({ pedidoId, localId, pagoId })

  if (!parsed.success || !(archivo instanceof File)) {
    return { ok: false, error: 'datos_invalidos' } as const
  }
  if (archivo.size > 5_242_880) return { ok: false, error: 'archivo_muy_grande' } as const

  const buffer = Buffer.from(await archivo.arrayBuffer())
  const sha256 = createHash('sha256').update(buffer).digest('hex')
  const ext    = archivo.type === 'image/png' ? 'png' : archivo.type === 'image/webp' ? 'webp' : 'jpg'
  const ruta   = `${parsed.data.localId}/${parsed.data.pedidoId}/${Date.now()}.${ext}`

  const servicio = crearClienteServicio()

  const { error: uploadError } = await servicio.storage
    .from('comprobantes')
    .upload(ruta, buffer, { contentType: archivo.type, upsert: false })

  if (uploadError) {
    return { ok: false, error: uploadError.message } as const
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error: rpcError } = await (servicio as any).rpc('registrar_comprobante', {
    p_pago_id:  parsed.data.pagoId,
    p_ruta:     ruta,
    p_sha256:   sha256,
    p_bytes:    archivo.size,
    p_local_id: parsed.data.localId,
  }) as { error: { message: string } | null }

  if (rpcError) {
    // Limpiar objeto subido si el RPC falló
    await servicio.storage.from('comprobantes').remove([ruta])
    return { ok: false, error: rpcError.message } as const
  }

  return { ok: true } as const
}

export async function getComprobanteUrl(ruta: string) {
  if (!ruta) return { ok: false, error: 'ruta_invalida' } as const
  const servicio = crearClienteServicio()
  const { data, error } = await servicio.storage
    .from('comprobantes')
    .createSignedUrl(ruta, 300) // 5 min

  if (error || !data) return { ok: false, error: error?.message ?? 'sin_url' } as const
  return { ok: true, url: data.signedUrl } as const
}
