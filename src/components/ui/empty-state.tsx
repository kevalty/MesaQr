import type { LucideIcon } from 'lucide-react'
import { Button } from './button'

interface EmptyStateProps {
  icono: LucideIcon
  titulo: string
  descripcion: string
  accion?: {
    etiqueta: string
    onClick: () => void
  }
}

export function EmptyState({ icono: Icono, titulo, descripcion, accion }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-16 px-6 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-tinta-suave/10">
        <Icono className="h-7 w-7 text-tinta-suave" aria-hidden="true" />
      </div>
      <div className="space-y-1">
        <p className="font-display text-lg font-semibold text-tinta">{titulo}</p>
        <p className="text-sm text-tinta-suave">{descripcion}</p>
      </div>
      {accion && (
        <Button variante="secondary" onClick={accion.onClick}>{accion.etiqueta}</Button>
      )}
    </div>
  )
}
