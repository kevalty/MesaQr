'use client'
import { useTransition } from 'react'
import { cn } from '@/lib/cn'
import { useReloj, formatearTiempo, nivelAlerta } from '../hooks/useReloj'
import { avanzarPedido } from '@/features/equipo/actions/pedido'
import { mostrarToast } from '@/components/ui/toast'
import type { PedidoDTO } from '@/server/dal/pedidos'

interface ComandaCocinaProps {
  pedido: PedidoDTO
  onActualizado: () => void
}

const coloresAlerta = {
  normal: { borde: 'border-cocina-listo/30', header: 'bg-cocina-listo/10', tiempo: 'text-cocina-listo' },
  aviso:  { borde: 'border-cocina-aviso/40', header: 'bg-cocina-aviso/10', tiempo: 'text-cocina-aviso' },
  atraso: { borde: 'border-cocina-atraso/50', header: 'bg-cocina-atraso/10', tiempo: 'text-cocina-atraso' },
}

export function ComandaCocina({ pedido, onActualizado }: ComandaCocinaProps) {
  const segundos = useReloj(pedido.confirmadoEn ?? pedido.creadoEn)
  const nivel = nivelAlerta(segundos)
  const colores = coloresAlerta[nivel]
  const [pending, startTransition] = useTransition()

  const empezando = pedido.estadoPedido === 'confirmado'

  function handleAvanzar() {
    const id = pedido.id
    const nuevoEstado = empezando ? 'en_preparacion' : 'listo'
    startTransition(async () => {
      const r = await avanzarPedido(id, nuevoEstado)
      if (!r.ok) { mostrarToast(r.error, 'error'); return }
      onActualizado()
    })
  }

  return (
    <article
      className={cn(
        'rounded-control border-2 overflow-hidden',
        colores.borde,
      )}
      aria-label={`Comanda ${pedido.codigoCorto}`}
    >
      {/* Header */}
      <div className={cn('flex items-center justify-between px-3 py-2', colores.header)}>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="tabular font-display text-2xl font-bold text-cocina-texto">
            {pedido.codigoCorto}
          </span>
          {pedido.mesaTipo === 'mostrador'
            ? <span className="text-xs font-bold px-2 py-0.5 rounded-pill bg-[#F59E0B]/20 text-[#F59E0B]">Mostrador</span>
            : pedido.mesaNumero
              ? <span className="text-sm text-cocina-suave">Mesa {pedido.mesaNumero}</span>
              : null
          }
        </div>
        <span className={cn('tabular text-lg font-mono font-semibold', colores.tiempo)}>
          {formatearTiempo(segundos)}
        </span>
      </div>

      {/* Items */}
      <div className="px-3 pt-2 pb-3 space-y-2">
        {pedido.items.map((item, i) => (
          <div key={i}>
            <p className="text-cocina-texto font-semibold" style={{ fontSize: '1.125rem', lineHeight: 1.3 }}>
              <span className="tabular text-cocina-suave">{item.cantidad}×</span>{' '}
              {item.nombre}
            </p>
            {item.modificadores.map((m, mi) => (
              <p key={mi} className="text-sm text-cocina-suave pl-5">{m}</p>
            ))}
            {item.nota && (
              <p className="text-sm text-cocina-aviso pl-5 font-medium">⚑ {item.nota}</p>
            )}
          </div>
        ))}
      </div>

      {/* Acción */}
      <div className="px-3 pb-3">
        <button
          onClick={handleAvanzar}
          disabled={pending}
          className={cn(
            'w-full py-4 rounded-control text-base font-bold transition-colors',
            'min-h-[64px]',  // spec: 64px táctil en cocina
            empezando
              ? 'bg-cocina-suave/20 text-cocina-texto hover:bg-cocina-suave/30'
              : 'bg-cocina-listo/20 text-cocina-listo hover:bg-cocina-listo/30',
          )}
        >
          {empezando ? 'Empezar' : 'Listo ✓'}
        </button>
      </div>
    </article>
  )
}
