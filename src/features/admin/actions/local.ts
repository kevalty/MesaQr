'use server'
import { revalidatePath } from 'next/cache'
import { crearClienteServicio } from '@/lib/supabase/service'
import { esSuperAdmin } from '@/server/dal/admin'

function adminPath(localId?: string) {
  revalidatePath('/admin/restaurantes')
  if (localId) {
    revalidatePath(`/admin/restaurantes/${localId}`, 'layout')
  }
}

export async function crearLocal(formData: FormData) {
  if (!(await esSuperAdmin())) return { error: 'no_autorizado' }
  const service = crearClienteServicio()

  const slug = (formData.get('slug') as string).trim().toLowerCase().replace(/\s+/g, '-')
  const { data, error } = await service.from('locales').insert({
    slug,
    nombre:         (formData.get('nombre') as string).trim(),
    color_primario: (formData.get('color_primario') as string) || '#A8261B',
    color_acento:   (formData.get('color_acento')   as string) || '#F2B705',
    modo_cobro:     (formData.get('modo_cobro')     as string) || 'paga_antes',
    iva_bps:        parseInt(formData.get('iva_bps') as string || '1500'),
    abierto:        true,
    es_demo:        formData.get('es_demo') === 'on',
  }).select('id').single()

  if (error) return { error: error.message }
  adminPath()
  return { localId: data.id }
}

export async function updateLocalConfig(localId: string, formData: FormData) {
  if (!(await esSuperAdmin())) return { error: 'no_autorizado' }
  const service = crearClienteServicio()

  const { error } = await service.from('locales').update({
    nombre:          (formData.get('nombre')          as string).trim(),
    color_primario:  (formData.get('color_primario')  as string),
    color_acento:    (formData.get('color_acento')    as string),
    whatsapp_numero: (formData.get('whatsapp_numero') as string).replace(/[^0-9]/g, '') || null,
    abierto:         formData.get('abierto') === 'on',
    es_demo:         formData.get('es_demo') === 'on',
  }).eq('id', localId)

  if (error) return { error: error.message }
  adminPath(localId)
  return { ok: true }
}

export async function updatePagosConfig(localId: string, formData: FormData) {
  if (!(await esSuperAdmin())) return { error: 'no_autorizado' }
  const service = crearClienteServicio()

  const metodos = ['efectivo', 'tarjeta', 'transferencia'].filter(m => formData.get(m) === 'on')

  const { error } = await service.from('locales').update({
    modo_cobro:     (formData.get('modo_cobro') as string) || 'paga_antes',
    metodos_pago:   metodos,
    iva_bps:        parseInt(formData.get('iva_bps') as string || '1500'),
    tope_consumidor_final: parseInt(formData.get('tope_consumidor_final') as string || '500000'),
    numero_cuenta:  (formData.get('numero_cuenta') as string).trim() || null,
    nombre_cuenta:  (formData.get('nombre_cuenta') as string).trim() || null,
    banco:          (formData.get('banco')          as string).trim() || null,
  }).eq('id', localId)

  if (error) return { error: error.message }
  adminPath(localId)
  return { ok: true }
}

export async function updateSellosConfig(localId: string, formData: FormData) {
  if (!(await esSuperAdmin())) return { error: 'no_autorizado' }
  const service = crearClienteServicio()

  const { error } = await service.from('locales').update({
    sellos_meta:        parseInt(formData.get('sellos_meta') as string || '10'),
    premio_descripcion: (formData.get('premio_descripcion') as string).trim() || 'Bebida gratis',
  }).eq('id', localId)

  if (error) return { error: error.message }
  adminPath(localId)
  return { ok: true }
}

export async function uploadImagen(localId: string, bucket: 'logos' | 'portadas', formData: FormData) {
  if (!(await esSuperAdmin())) return { error: 'no_autorizado' }
  const service = crearClienteServicio()

  const file = formData.get('archivo') as File | null
  if (!file || file.size === 0) return { error: 'archivo_requerido' }

  const ext = file.name.split('.').pop()?.toLowerCase() ?? 'jpg'
  const path = `${localId}/imagen.${ext}`
  const buffer = Buffer.from(await file.arrayBuffer())

  const { error: uploadError } = await service.storage
    .from(bucket)
    .upload(path, buffer, { contentType: file.type, upsert: true })

  if (uploadError) return { error: uploadError.message }

  const { data: { publicUrl } } = service.storage.from(bucket).getPublicUrl(path)

  const campo = bucket === 'logos' ? 'logo_url' : 'portada_url'
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await (service.from('locales') as any).update({ [campo]: publicUrl }).eq('id', localId)

  adminPath(localId)
  return { ok: true, url: publicUrl }
}

export async function addSuperAdmin(email: string) {
  if (!(await esSuperAdmin())) return { error: 'no_autorizado' }
  const service = crearClienteServicio()

  const { data: { users } } = await service.auth.admin.listUsers()
  const user = users.find(u => u.email === email.trim().toLowerCase())
  if (!user) return { error: 'usuario_no_encontrado' }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await (service.from('super_admins') as any).insert({ user_id: user.id })
  if (error) return { error: (error as { message: string }).message }

  revalidatePath('/admin')
  return { ok: true }
}

export async function removeSuperAdmin(userId: string) {
  if (!(await esSuperAdmin())) return { error: 'no_autorizado' }
  const service = crearClienteServicio()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await (service.from('super_admins') as any).delete().eq('user_id', userId)
  revalidatePath('/admin')
  return { ok: true }
}
