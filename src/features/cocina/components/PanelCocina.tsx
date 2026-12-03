'use client'
import { useEffect } from 'react'
import { getClienteNavegador } from '@/lib/supabase/browser'
import { usePedidosRealtime } from '@/features/equipo/hooks/usePedidosRealtime'
import { ComandaCocina } from './ComandaCocina'
import { SkeletonComanda } from '@/components/ui/skeleton'

interface PanelCocinaProps { localId: string; localNombre: string }

const ESTADOS_COCINA = ['confirmado', 'en_preparacion']

export function PanelCocina({ localId, localNombre }: PanelCocinaProps) {
  const { pedidos, cargando, recargar } = usePedidosRealtime(localId, ESTADOS_COCINA)

  // Wake Lock: mantener pantalla encendida
  useEffect(() => {
    if (!('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | null = null
    async function adquirir() {
      try { lock = await navigator.wakeLock.request('screen') } catch { /* ignore */ }
    }
    adquirir()
    const onVisible = () => document.visibilityState === 'visible' && adquirir()
    document.addEventListener('visibilitychange', onVisible)
    return () => { document.removeEventListener('visibilitychange', onVisible); lock?.release() }
  }, [])

  const nuevos     = pedidos.filter(p => p.estadoPedido === 'confirmado')
  const enProceso  = pedidos.filter(p => p.estadoPedido === 'en_preparacion')

  return (
    <div className="min-h-dvh bg-cocina-fondo text-cocina-texto flex flex-col">
      {/* Header */}
      <header className="bg-cocina-tarjeta border-b border-white/5 px-4 py-3 flex items-center justify-between sticky top-0 z-10">
        <div>
          <h1 className="font-display font-bold text-cocina-texto leading-none">{localNombre}</h1>
          <p className="text-xs text-cocina-suave">Cocina</p>
        </div>
        <div className="flex items-center gap-3 text-xs">
          {nuevos.length > 0 && (
            <span className="tabular px-2 py-1 rounded-pill bg-cocina-aviso/20 text-cocina-aviso font-semibold">
              {nuevos.length} nuevo{nuevos.length !== 1 && 's'}
            </span>
          )}
          <span className="text-cocina-suave">
            {enProceso.length} en curso
          </span>
          <button
            onClick={async () => { await getClienteNavegador().auth.signOut(); window.location.href = '/login' }}
            className="text-cocina-suave/50 hover:text-cocina-atraso"
          >
            Salir
          </button>
        </div>
      </header>

      <main className="flex-1 p-3">
        {cargando ? (
          <div className="space-y-3">
            {[1, 2, 3].map(k => <SkeletonComanda key={k} />)}
          </div>
        ) : pedidos.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-[60vh] gap-2 text-center">
            <p className="font-display font-semibold text-cocina-suave text-lg">Sin pedidos</p>
            <p className="text-sm text-cocina-suave/60">Los pedidos confirmados aparecerán aquí</p>
          </div>
        ) : (
          <>
            {/* Nuevos primero */}
            {nuevos.length > 0 && (
              <section className="mb-4">
                <p className="text-xs font-semibold text-cocina-aviso uppercase tracking-wide mb-2 px-1">
                  Nuevos · {nuevos.length}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {nuevos.map(p => (
                    <ComandaCocina key={p.id} pedido={p} onActualizado={() => void recargar()} />
                  ))}
                </div>
              </section>
            )}

            {/* En proceso */}
            {enProceso.length > 0 && (
              <section>
                {nuevos.length > 0 && (
                  <p className="text-xs font-semibold text-cocina-suave uppercase tracking-wide mb-2 px-1">
                    En preparación · {enProceso.length}
                  </p>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {enProceso.map(p => (
                    <ComandaCocina key={p.id} pedido={p} onActualizado={() => void recargar()} />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  )
}
