'use client'
import { cn } from '@/lib/cn'
import { centavosADisplay } from '@/lib/dinero'
import type { PedidoDTO } from '@/server/dal/pedidos'

interface ComandaCajaProps {
  pedido: PedidoDTO
  seleccionada: boolean
  onClick: () => void
}

export function ComandaCaja({ pedido, seleccionada, onClick }: ComandaCajaProps) {
  const hora = new Date(pedido.creadoEn).toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' })

  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full text-left rounded-control border p-3 transition-colors',
        seleccionada
          ? 'border-sello bg-sello/5'
          : 'border-borde bg-superficie hover:bg-papel',
      )}
    >
      <div className="flex items-start justify-between gap-2 mb-1">
        <span className="tabular font-display text-lg font-bold text-tinta leading-none">
          {pedido.codigoCorto}
        </span>
        <span className="tabular font-semibold text-tinta text-sm">{centavosADisplay(pedido.totalCentavos)}</span>
      </div>
      <p className="text-xs text-tinta-suave">
        {pedido.mesaTipo === 'mostrador'
          ? 'Mostrador · '
          : pedido.mesaNumero
            ? `Mesa ${pedido.mesaNumero} · `
            : ''
        }{pedido.items.length} ítem{pedido.items.length !== 1 && 's'} · {hora}
      </p>
    </button>
  )
}
