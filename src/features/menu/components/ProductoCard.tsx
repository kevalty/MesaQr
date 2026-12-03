'use client'
import Image from 'next/image'
import { cn } from '@/lib/cn'
import { centavosADisplay } from '@/lib/dinero'
import { Chip } from '@/components/ui/chip'
import type { ProductoDTO } from '@/server/dal/menu'

interface ProductoCardProps {
  producto: ProductoDTO
  onClick: () => void
}

export function ProductoCard({ producto, onClick }: ProductoCardProps) {
  return (
    <button
      onClick={onClick}
      disabled={!producto.disponible}
      className={cn(
        'w-full text-left rounded-hoja bg-superficie shadow-sm',
        'flex gap-3 p-3 transition-opacity active:scale-[0.98]',
        !producto.disponible && 'opacity-40',
      )}
    >
      {producto.fotoUrl && (
        <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-control">
          <Image
            src={producto.fotoUrl}
            alt=""
            fill
            className="object-cover"
            sizes="80px"
          />
        </div>
      )}
      <div className="flex flex-1 flex-col gap-1 min-w-0">
        <span className="font-display font-semibold text-tinta line-clamp-2 text-base">
          {producto.nombre}
        </span>
        {producto.descripcion && (
          <span className="text-xs text-tinta-suave line-clamp-2">
            {producto.descripcion}
          </span>
        )}
        {producto.etiquetas.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-auto pt-1">
            {producto.etiquetas.map(e => (
              <Chip key={e} variante="neutro">{e}</Chip>
            ))}
          </div>
        )}
      </div>
      <div className="shrink-0 self-end pb-0.5">
        <span className="tabular font-display font-bold text-tinta">
          {centavosADisplay(producto.precioCentavos)}
        </span>
      </div>
    </button>
  )
}
