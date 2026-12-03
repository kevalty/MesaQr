'use server'
import { revalidatePath } from 'next/cache'
import { createHash, randomBytes } from 'crypto'
import { crearClienteServicio } from '@/lib/supabase/service'
import { esSuperAdmin } from '@/server/dal/admin'

function mesasPath(localId: string) {
  revalidatePath(`/admin/restaurantes/${localId}/mesas`)
}

export async function crearMesa(localId: string, formData: FormData) {
  if (!(await esSuperAdmin())) return { error: 'no_autorizado' }
  const service = crearClienteServicio()
  const numero = parseInt(formData.get('numero') as string || '0')
  if (!numero || numero < 1) return { error: 'numero_invalido' }

  const urlToken = randomBytes(16).toString('hex')
  const tokenHash = createHash('sha256').update(urlToken).digest('hex')

  const { error } = await service.from('mesas').insert({
    local_id: localId,
    numero,
    tipo: 'mesa',
    token_hash: tokenHash,
    url_token:  urlToken,
    activa: true,
  })
  if (error) return { error: error.message }
  mesasPath(localId)
  return { ok: true }
}

export async function crearMostrador(localId: string) {
  if (!(await esSuperAdmin())) return { error: 'no_autorizado' }
  const service = crearClienteServicio()

  const urlToken = randomBytes(16).toString('hex')
  const tokenHash = createHash('sha256').update(urlToken).digest('hex')

  const { error } = await service.from('mesas').insert({
    local_id: localId,
    numero: 0,
    tipo: 'mostrador',
    token_hash: tokenHash,
    url_token:  urlToken,
    activa: true,
  })
  if (error) return { error: error.message }
  mesasPath(localId)
  return { ok: true }
}

export async function toggleMesaActiva(mesaId: string, localId: string, activa: boolean) {
  if (!(await esSuperAdmin())) return { error: 'no_autorizado' }
  const service = crearClienteServicio()
  await service.from('mesas').update({ activa }).eq('id', mesaId)
  mesasPath(localId)
  return { ok: true }
}
