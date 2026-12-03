'use client'
import { useState, useEffect } from 'react'
import { getClienteNavegador } from '@/lib/supabase/browser'

interface SesionState {
  sesionId: string | null
  mesaNumero: number | null
  mesaTipo: 'mesa' | 'mostrador' | null
  localId: string | null
  cargando: boolean
  error: string | null
}

const storageKey = (localSlug: string, token: string) => `sesion_v1_${localSlug}_${token}`

let _authPromise: Promise<void> | null = null
function ensureAnonSession(supabase: ReturnType<typeof getClienteNavegador>): Promise<void> {
  if (!_authPromise) {
    _authPromise = supabase.auth.getSession()
      .then(({ data: { session } }) => { if (!session) return supabase.auth.signInAnonymously().then(() => {}) })
      .catch(() => { _authPromise = null })
  }
  return _authPromise!
}

export function useSesion(localSlug: string, token: string) {
  const [estado, setEstado] = useState<SesionState>({
    sesionId: null, mesaNumero: null, mesaTipo: null, localId: null, cargando: true, error: null,
  })

  useEffect(() => {
    let cancelado = false
    const key = storageKey(localSlug, token)

    async function init() {
      const supabase = getClienteNavegador()
      await ensureAnonSession(supabase)
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        if (!cancelado) setEstado({ sesionId: null, mesaNumero: null, mesaTipo: null, localId: null, cargando: false, error: 'auth_error' })
        return
      }

      try {
        const guardado = localStorage.getItem(key)
        if (guardado) {
          const parsed = JSON.parse(guardado) as { sesion_id: string; mesa_numero: number; mesa_tipo?: string; local_id?: string; user_id?: string }
          if (parsed.user_id === session.user.id) {
            if (!cancelado) setEstado({
              sesionId: parsed.sesion_id,
              mesaNumero: parsed.mesa_numero,
              mesaTipo: (parsed.mesa_tipo as 'mesa' | 'mostrador') ?? 'mesa',
              localId: parsed.local_id ?? null,
              cargando: false, error: null,
            })
            return
          }
          localStorage.removeItem(key)
        }
      } catch { /* ignore */ }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase as any).rpc('unirse_mesa', {
        p_local_slug: localSlug,
        p_mesa_token: token,
      }) as { data: { sesion_id: string; mesa_numero: number; mesa_tipo: string; local_id: string } | null; error: { message: string } | null }

      if (error ?? !data) {
        if (!cancelado) setEstado({ sesionId: null, mesaNumero: null, mesaTipo: null, localId: null, cargando: false, error: error?.message ?? 'mesa_error' })
        return
      }

      try { localStorage.setItem(key, JSON.stringify({ ...data, user_id: session.user.id })) } catch { /* ignore */ }
      if (!cancelado) setEstado({
        sesionId: data!.sesion_id,
        mesaNumero: data!.mesa_numero,
        mesaTipo: (data!.mesa_tipo as 'mesa' | 'mostrador') ?? 'mesa',
        localId: data!.local_id,
        cargando: false, error: null,
      })
    }

    init()
    return () => { cancelado = true }
  }, [localSlug, token])

  return estado
}
