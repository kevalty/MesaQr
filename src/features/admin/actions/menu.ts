'use server'
import { revalidatePath } from 'next/cache'
import { crearClienteServicio } from '@/lib/supabase/service'
import { esSuperAdmin } from '@/server/dal/admin'

function menuPath(localId: string) {
  revalidatePath(`/admin/restaurantes/${localId}/menu`)
}

export async function crearCategoria(localId: string, formData: FormData) {
  if (!(await esSuperAdmin())) return { error: 'no_autorizado' }
  const service = crearClienteServicio()
  const nombre = (formData.get('nombre') as string).trim()
  if (!nombre) return { error: 'nombre_requerido' }

  const { data: existing } = await service.from('categorias').select('orden').eq('local_id', localId).order('orden', { ascending: false }).limit(1).single()
  const orden = (existing?.orden ?? 0) + 1

  const { error } = await service.from('categorias').insert({ local_id: localId, nombre, orden })
  if (error) return { error: error.message }
  menuPath(localId)
  return { ok: true }
}

export async function updateCategoria(categoriaId: string, localId: string, formData: FormData) {
  if (!(await esSuperAdmin())) return { error: 'no_autorizado' }
  const service = crearClienteServicio()
  const { error } = await service.from('categorias').update({
    nombre: (formData.get('nombre') as string).trim(),
    orden:  parseInt(formData.get('orden') as string || '0'),
  }).eq('id', categoriaId)
  if (error) return { error: error.message }
  menuPath(localId)
  return { ok: true }
}

export async function deleteCategoria(categoriaId: string, localId: string) {
  if (!(await esSuperAdmin())) return { error: 'no_autorizado' }
  const service = crearClienteServicio()
  const { error } = await service.from('categorias').delete().eq('id', categoriaId)
  if (error) return { error: error.message }
  menuPath(localId)
  return { ok: true }
}

export async function crearProducto(localId: string, categoriaId: string, formData: FormData) {
  if (!(await esSuperAdmin())) return { error: 'no_autorizado' }
  const service = crearClienteServicio()

  const nombre = (formData.get('nombre') as string).trim()
  if (!nombre) return { error: 'nombre_requerido' }

  const { data: existing } = await service.from('productos').select('orden').eq('categoria_id', categoriaId).order('orden', { ascending: false }).limit(1).single()
  const orden = (existing?.orden ?? 0) + 1

  const { error } = await service.from('productos').insert({
    local_id: localId,
    categoria_id: categoriaId,
    nombre,
    descripcion:    (formData.get('descripcion') as string).trim() || null,
    precio_centavos: Math.round(parseFloat(formData.get('precio_centavos') as string || '0') * 100),
    disponible:     formData.get('disponible') !== 'off',
    mas_pedido:     formData.get('mas_pedido') === 'on',
    orden,
  })
  if (error) return { error: error.message }
  menuPath(localId)
  return { ok: true }
}

export async function updateProducto(productoId: string, localId: string, formData: FormData) {
  if (!(await esSuperAdmin())) return { error: 'no_autorizado' }
  const service = crearClienteServicio()
  const { error } = await service.from('productos').update({
    nombre:          (formData.get('nombre') as string).trim(),
    descripcion:     (formData.get('descripcion') as string).trim() || null,
    precio_centavos: Math.round(parseFloat(formData.get('precio_centavos') as string || '0') * 100),
    disponible:      formData.get('disponible') !== 'off',
    mas_pedido:      formData.get('mas_pedido') === 'on',
  }).eq('id', productoId)
  if (error) return { error: error.message }
  menuPath(localId)
  return { ok: true }
}

export async function toggleProductoDisponible(productoId: string, localId: string, disponible: boolean) {
  if (!(await esSuperAdmin())) return { error: 'no_autorizado' }
  const service = crearClienteServicio()
  await service.from('productos').update({ disponible }).eq('id', productoId)
  menuPath(localId)
  return { ok: true }
}

export async function uploadFotoProducto(productoId: string, localId: string, formData: FormData) {
  if (!(await esSuperAdmin())) return { error: 'no_autorizado' }
  const service = crearClienteServicio()

  const file = formData.get('archivo') as File | null
  if (!file || file.size === 0) return { error: 'archivo_requerido' }

  const ext = file.name.split('.').pop()?.toLowerCase() ?? 'jpg'
  const path = `${localId}/${productoId}.${ext}`
  const buffer = Buffer.from(await file.arrayBuffer())

  const { error: uploadError } = await service.storage
    .from('productos')
    .upload(path, buffer, { contentType: file.type, upsert: true })

  if (uploadError) return { error: uploadError.message }

  const { data: { publicUrl } } = service.storage.from('productos').getPublicUrl(path)
  await service.from('productos').update({ foto_url: publicUrl }).eq('id', productoId)
  menuPath(localId)
  return { ok: true, url: publicUrl }
}

export async function crearGrupoModificador(productoId: string, localId: string, formData: FormData) {
  if (!(await esSuperAdmin())) return { error: 'no_autorizado' }
  const service = crearClienteServicio()
  const { error } = await service.from('grupos_modificadores').insert({
    local_id: localId,
    producto_id: productoId,
    nombre:      (formData.get('nombre') as string).trim(),
    min:         parseInt(formData.get('min') as string || '0'),
    max:         parseInt(formData.get('max') as string || '1'),
    obligatorio: formData.get('obligatorio') === 'on',
  })
  if (error) return { error: error.message }
  menuPath(localId)
  return { ok: true }
}

export async function crearModificador(grupoId: string, localId: string, formData: FormData) {
  if (!(await esSuperAdmin())) return { error: 'no_autorizado' }
  const service = crearClienteServicio()
  const { error } = await service.from('modificadores').insert({
    local_id:      localId,
    grupo_id:      grupoId,
    nombre:        (formData.get('nombre') as string).trim(),
    extra_centavos: parseInt(formData.get('extra_centavos') as string || '0'),
  })
  if (error) return { error: error.message }
  menuPath(localId)
  return { ok: true }
}

export async function deleteModificador(modId: string, localId: string) {
  if (!(await esSuperAdmin())) return { error: 'no_autorizado' }
  const service = crearClienteServicio()
  await service.from('modificadores').delete().eq('id', modId)
  menuPath(localId)
  return { ok: true }
}

export async function deleteGrupoModificador(grupoId: string, localId: string) {
  if (!(await esSuperAdmin())) return { error: 'no_autorizado' }
  const service = crearClienteServicio()
  await service.from('grupos_modificadores').delete().eq('id', grupoId)
  menuPath(localId)
  return { ok: true }
}
