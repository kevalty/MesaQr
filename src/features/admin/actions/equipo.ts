'use server'
import { revalidatePath } from 'next/cache'
import { crearClienteServicio } from '@/lib/supabase/service'
import { esSuperAdmin } from '@/server/dal/admin'

function equipoPath(localId: string) {
  revalidatePath(`/admin/restaurantes/${localId}/equipo`)
}

export async function invitarMiembro(localId: string, formData: FormData) {
  if (!(await esSuperAdmin())) return { error: 'no_autorizado' }
  const service = crearClienteServicio()

  const email = (formData.get('email') as string).trim().toLowerCase()
  const rol   = (formData.get('rol')   as string)

  if (!email || !['admin','cajero','cocina','mesero'].includes(rol)) {
    return { error: 'datos_invalidos' }
  }

  // Buscar si ya tiene cuenta
  const { data: { users } } = await service.auth.admin.listUsers()
  let userId: string

  const existente = users.find(u => u.email === email)
  if (existente) {
    userId = existente.id
  } else {
    // Invitar por email (Supabase envía el correo)
    const { data, error } = await service.auth.admin.inviteUserByEmail(email, {
      redirectTo: `${process.env.NEXT_PUBLIC_APP_URL ?? ''}/login`,
    })
    if (error || !data.user) return { error: error?.message ?? 'error_invitacion' }
    userId = data.user.id
  }

  const { error } = await service.from('miembros').insert({
    user_id: userId, local_id: localId, rol,
  })
  if (error) return { error: error.message }

  equipoPath(localId)
  return { ok: true }
}

export async function cambiarRol(miembroId: string, localId: string, rol: string) {
  if (!(await esSuperAdmin())) return { error: 'no_autorizado' }
  if (!['admin','cajero','cocina','mesero'].includes(rol)) return { error: 'rol_invalido' }
  const service = crearClienteServicio()
  await service.from('miembros').update({ rol }).eq('id', miembroId)
  equipoPath(localId)
  return { ok: true }
}

export async function removerMiembro(miembroId: string, localId: string) {
  if (!(await esSuperAdmin())) return { error: 'no_autorizado' }
  const service = crearClienteServicio()
  await service.from('miembros').delete().eq('id', miembroId)
  equipoPath(localId)
  return { ok: true }
}
