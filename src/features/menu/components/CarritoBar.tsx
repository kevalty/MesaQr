'use client'
import { ShoppingCart } from 'lucide-react'
import { centavosADisplay } from '@/lib/dinero'

interface CarritoBarProps {
  cantidad: number
  total: number
  onClick: () => void
}

export function CarritoBar({ cantidad, total, onClick }: CarritoBarProps) {
  if (cantidad === 0) return null
  return (
    <div className="fixed bottom-0 inset-x-0 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <button
        onClick={onClick}
        className="w-full flex items-center justify-between gap-3 rounded-hoja bg-sello text-white px-5 py-4 shadow-flotante active:scale-[0.98] transition-transform"
      >
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20 text-xs font-bold tabular">
            {cantidad}
          </span>
          <ShoppingCart className="h-5 w-5" aria-hidden="true" />
        </div>
        <span className="font-display font-semibold">Ver carrito</span>
        <span className="tabular font-bold">{centavosADisplay(total)}</span>
      </button>
    </div>
  )
}
