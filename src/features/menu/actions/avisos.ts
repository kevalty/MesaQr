'use server'
import { crearClienteServidor } from '@/lib/supabase/server'

export async function crearAviso(sesionId: string, localId: string, tipo: 'llamar_mesero' | 'pedir_cuenta') {
  const supabase = await crearClienteServidor()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await (supabase as any).from('avisos').insert({ sesion_id: sesionId, local_id: localId, tipo })
  if (error) return { ok: false as const, error: error.message }
  return { ok: true as const }
}
