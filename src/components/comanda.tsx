import { cn } from '@/lib/cn'
import { Chip } from './ui/chip'
import { centavosADisplay } from '@/lib/dinero'

export type EstadoPedido = 'enviado' | 'confirmado' | 'en_preparacion' | 'listo' | 'entregado' | 'anulado'
export type EstadoPago   = 'pendiente' | 'en_revision' | 'pagado' | 'rechazado'

export interface ItemComanda {
  nombre: string
  cantidad: number
  precioCentavos: number
  modificadores?: string[]
  nota?: string
}

interface ComandaProps {
  codigo: string               // ej. "A-27"
  mesa: string                 // ej. "Mesa 4"
  estadoPedido: EstadoPedido
  estadoPago: EstadoPago
  items: ItemComanda[]
  totalCentavos: number
  className?: string
  children?: React.ReactNode   // área para <Sello>
}

const etiquetasEstado: Record<EstadoPedido, { texto: string; variante: Parameters<typeof Chip>[0]['variante'] }> = {
  enviado:        { texto: 'Recibido',      variante: 'neutro'  },
  confirmado:     { texto: 'Confirmado',    variante: 'default' },
  en_preparacion: { texto: 'En preparación',variante: 'aviso'   },
  listo:          { texto: 'Listo',         variante: 'listo'   },
  entregado:      { texto: 'Entregado',     variante: 'listo'   },
  anulado:        { texto: 'Anulado',       variante: 'atraso'  },
}

export function Comanda({
  codigo,
  mesa,
  estadoPedido,
  estadoPago,
  items,
  totalCentavos,
  className,
  children,
}: ComandaProps) {
  const { texto, variante } = etiquetasEstado[estadoPedido]
  const pagado = estadoPago === 'pagado'

  return (
    <article
      aria-label={`Comanda ${codigo}, ${mesa}`}
      className={cn(
        'relative rounded-comanda border border-borde bg-superficie',
        'px-5 py-4 shadow-sm',
        estadoPedido === 'anulado' && 'opacity-60',
        className,
      )}
    >
      {/* Cabecera */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <span
            className="tabular font-display text-2xl font-bold text-tinta"
            aria-label={`Código ${codigo}`}
          >
            {codigo}
          </span>
          <p className="text-sm text-tinta-suave mt-0.5">{mesa}</p>
        </div>
        <Chip variante={variante}>{texto}</Chip>
      </div>

      {/* Separador perforado */}
      <div className="perforation my-4" aria-hidden="true" />

      {/* Ítems */}
      <ul className="space-y-2.5" aria-label="Ítems del pedido">
        {items.map((item, i) => (
          <li key={i} className="text-sm">
            <div className="flex justify-between gap-2">
              <span className="text-tinta">
                <span className="tabular font-medium">{item.cantidad}×</span>{' '}
                {item.nombre}
              </span>
              <span className="tabular text-tinta shrink-0">
                {centavosADisplay(item.precioCentavos * item.cantidad)}
              </span>
            </div>
            {item.modificadores?.map((m, mi) => (
              <p key={mi} className="text-xs text-tinta-suave pl-5">{m}</p>
            ))}
            {item.nota && (
              <p className="text-xs text-aviso pl-5 italic">"{item.nota}"</p>
            )}
          </li>
        ))}
      </ul>

      {/* Total */}
      <div className="mt-4 flex justify-between border-t border-borde/50 pt-3">
        <span className="font-medium text-tinta-suave text-sm">Total</span>
        <span className="tabular font-display text-lg font-bold text-tinta">
          {centavosADisplay(totalCentavos)}
        </span>
      </div>

      {/* Área del sello — lo llena <Sello> cuando corresponde */}
      {(pagado || children) && (
        <div
          aria-label={pagado ? 'Pago confirmado' : undefined}
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
        >
          {children}
        </div>
      )}
    </article>
  )
}
