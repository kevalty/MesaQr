'use client'
import { useState, useEffect, useCallback } from 'react'
import { getClienteNavegador } from '@/lib/supabase/browser'
import type { RealtimeChannel } from '@supabase/supabase-js'

interface AvisoDTO {
  id: string
  tipo: 'llamar_mesero' | 'pedir_cuenta' | 'otro'
  sesion_id: string
  creado_en: string
  mesaNumero?: number
}

type AvisoRaw = {
  id: string; tipo: AvisoDTO['tipo']; sesion_id: string; creado_en: string
  sesiones_mesa: { mesas: { numero: number; tipo: string } | null } | null
}

export function useAvisosRealtime(localId: string) {
  const [avisos, setAvisos] = useState<AvisoDTO[]>([])

  const cargar = useCallback(async () => {
    const supabase = getClienteNavegador()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data } = await (supabase as any)
      .from('avisos')
      .select('id, tipo, sesion_id, creado_en, sesiones_mesa ( mesas ( numero, tipo ) )')
      .eq('local_id', localId)
      .is('atendido_en', null)
      .order('creado_en', { ascending: true }) as { data: AvisoRaw[] | null }
    setAvisos((data ?? []).map(a => ({
      id: a.id, tipo: a.tipo, sesion_id: a.sesion_id, creado_en: a.creado_en,
      mesaNumero: a.sesiones_mesa?.mesas?.tipo === 'mostrador' ? undefined : (a.sesiones_mesa?.mesas?.numero ?? undefined),
    })))
  }, [localId])

  useEffect(() => {
    let vivo = true
    let canal: RealtimeChannel | null = null
    const supabase = getClienteNavegador()

    cargar()

    void (async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!vivo) return
      if (session) await supabase.realtime.setAuth(session.access_token)
      if (!vivo) return
      canal = supabase
        .channel(`local:${localId}:avisos`)
        .on('postgres_changes', {
          event: '*', schema: 'public', table: 'avisos', filter: `local_id=eq.${localId}`,
        }, () => void cargar())
        .subscribe()
    })()

    return () => { vivo = false; if (canal) void supabase.removeChannel(canal) }
  }, [localId, cargar])

  return { avisos, recargar: cargar }
}
