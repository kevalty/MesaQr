'use client'
import { Sheet } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { centavosADisplay } from '@/lib/dinero'
import type { ItemCarrito } from '../hooks/useCarrito'

interface CarritoSheetProps {
  abierta: boolean
  onCerrar: () => void
  items: ItemCarrito[]
  total: number
  onCambiarCantidad: (idx: number, delta: number) => void
  onConfirmar: () => void
  cargando?: boolean
}

export function CarritoSheet({ abierta, onCerrar, items, total, onCambiarCantidad, onConfirmar, cargando }: CarritoSheetProps) {
  return (
    <Sheet abierta={abierta} onCerrar={onCerrar} titulo="Tu pedido">
      {items.length === 0 ? (
        <p className="text-center text-tinta-suave py-8">El carrito está vacío</p>
      ) : (
        <>
          <ul className="space-y-4 mb-6">
            {items.map((item, idx) => (
              <li key={idx} className="flex gap-3">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-tinta">{item.nombre}</p>
                  {item.modificadoresTexto.map((m, i) => (
                    <p key={i} className="text-xs text-tinta-suave">{m}</p>
                  ))}
                  {item.nota && (
                    <p className="text-xs text-aviso italic">"{item.nota}"</p>
                  )}
                  <p className="tabular text-sm text-tinta-suave mt-0.5">
                    {centavosADisplay(item.precioCentavos)} c/u
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => onCambiarCantidad(idx, -1)}
                    className="h-8 w-8 flex items-center justify-center rounded-full border border-borde text-tinta-suave hover:text-tinta hover:border-tinta transition-colors"
                    aria-label="Quitar uno"
                  >
                    −
                  </button>
                  <span className="tabular w-5 text-center font-semibold text-tinta">{item.cantidad}</span>
                  <button
                    onClick={() => onCambiarCantidad(idx, 1)}
                    className="h-8 w-8 flex items-center justify-center rounded-full border border-borde text-tinta-suave hover:text-tinta hover:border-tinta transition-colors"
                    aria-label="Agregar uno"
                  >
                    +
                  </button>
                </div>
                <div className="shrink-0 self-center w-16 text-right">
                  <span className="tabular font-semibold text-tinta">
                    {centavosADisplay(item.precioCentavos * item.cantidad)}
                  </span>
                </div>
              </li>
            ))}
          </ul>

          <div className="flex justify-between items-center border-t border-borde/50 pt-4 mb-6">
            <span className="font-medium text-tinta-suave">Total</span>
            <span className="tabular font-display text-xl font-bold text-tinta">{centavosADisplay(total)}</span>
          </div>

          <Button variante="primary" className="w-full" tamaño="lg" onClick={onConfirmar} cargando={cargando}>
            Continuar con el pedido
          </Button>
        </>
      )}
    </Sheet>
  )
}
