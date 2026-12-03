'use client'
import { useState } from 'react'
import { getClienteNavegador } from '@/lib/supabase/browser'
import { usePedidosRealtime } from '@/features/equipo/hooks/usePedidosRealtime'
import { ComandaCaja } from './ComandaCaja'
import { DetallePedido } from './DetallePedido'
import { PanelAvisos } from './PanelAvisos'
import { EscanearFactura } from './EscanearFactura'
import { SkeletonComanda } from '@/components/ui/skeleton'
import type { PedidoDTO } from '@/server/dal/pedidos'

interface PanelCajaProps { localId: string; localNombre: string }

const COLUMNAS = [
  { id: 'por-cobrar',   titulo: 'Por cobrar',   estados: ['enviado'] },
  { id: 'en-cocina',    titulo: 'En cocina',     estados: ['confirmado', 'en_preparacion'] },
  { id: 'listos',       titulo: 'Listos',        estados: ['listo'] },
]

const TODOS_ESTADOS = COLUMNAS.flatMap(c => c.estados)

export function PanelCaja({ localId, localNombre }: PanelCajaProps) {
  const { pedidos, cargando, recargar } = usePedidosRealtime(localId, TODOS_ESTADOS)
  const [pedidoSeleccionado, setPedidoSeleccionado] = useState<PedidoDTO | null>(null)
  const [facturaAbierta, setFacturaAbierta]         = useState(false)

  // Always show fresh data in the detail sheet when pedidos updates via realtime
  const pedidoVivo = pedidoSeleccionado
    ? (pedidos.find(p => p.id === pedidoSeleccionado.id) ?? pedidoSeleccionado)
    : null

  function porEstado(estados: string[]) {
    return pedidos.filter(p => estados.includes(p.estadoPedido))
  }

  return (
    <div className="min-h-dvh bg-papel flex flex-col">
      {/* Header */}
      <header className="bg-superficie border-b border-borde/40 px-4 py-3 flex items-center justify-between gap-3 sticky top-0 z-10">
        <div>
          <h1 className="font-display font-bold text-tinta leading-none">{localNombre}</h1>
          <p className="text-xs text-tinta-suave">Caja</p>
        </div>
        <div className="flex items-center gap-3 text-xs text-tinta-suave">
          <button onClick={() => setFacturaAbierta(true)} className="text-sello font-medium">
            Factura
          </button>
          <span className="tabular">{pedidos.length} pedido{pedidos.length !== 1 && 's'}</span>
          <button
            onClick={async () => { await getClienteNavegador().auth.signOut(); window.location.href = '/login' }}
            className="text-tinta-suave/60 hover:text-atraso"
          >
            Salir
          </button>
        </div>
      </header>

      {/* Avisos de mesa */}
      <PanelAvisos localId={localId} />

      {/* Columnas — siempre 3, scroll horizontal en móvil */}
      <div className="flex-1 overflow-x-auto">
        <div className="grid h-full" style={{ gridTemplateColumns: 'repeat(3, minmax(260px, 1fr))' }}>
          {COLUMNAS.map((col, i) => {
            const items = porEstado(col.estados)
            return (
              <div
                key={col.id}
                className={`flex flex-col border-r border-borde/40 last:border-r-0 ${i === 0 ? 'bg-aviso/3' : ''}`}
              >
                {/* Cabecera columna */}
                <div className="px-3 py-2.5 border-b border-borde/40 flex items-center gap-2 bg-superficie/60">
                  <span className="font-semibold text-sm text-tinta">{col.titulo}</span>
                  {items.length > 0 && (
                    <span className="tabular min-w-5 h-5 flex items-center justify-center rounded-full bg-sello text-white text-xs font-bold px-1.5">
                      {items.length}
                    </span>
                  )}
                </div>

                {/* Pedidos */}
                <div className="flex-1 p-2 space-y-2 overflow-y-auto">
                  {cargando
                    ? [1, 2].map(k => <SkeletonComanda key={k} />)
                    : items.length === 0
                      ? <p className="text-xs text-tinta-suave/50 text-center pt-6">Sin pedidos</p>
                      : items.map(p => (
                          <ComandaCaja
                            key={p.id}
                            pedido={p}
                            seleccionada={pedidoSeleccionado?.id === p.id}
                            onClick={() => setPedidoSeleccionado(p)}
                          />
                        ))
                  }
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <DetallePedido
        pedido={pedidoVivo}
        onCerrar={() => setPedidoSeleccionado(null)}
        onActualizado={() => { void recargar(); setPedidoSeleccionado(null) }}
      />

      <EscanearFactura abierta={facturaAbierta} onCerrar={() => setFacturaAbierta(false)} />
    </div>
  )
}
