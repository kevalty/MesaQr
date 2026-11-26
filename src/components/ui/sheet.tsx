'use client'

import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import { cn } from '@/lib/cn'

interface SheetProps {
  abierta: boolean
  onCerrar: () => void
  titulo: string
  children: React.ReactNode
  className?: string
}

export function Sheet({ abierta, onCerrar, titulo, children, className }: SheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (abierta && !dialog.open) dialog.showModal()
    if (!abierta && dialog.open) dialog.close()
  }, [abierta])

  // Sincronizar si el usuario cierra con Escape (nativo del <dialog>)
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    const handler = () => onCerrar()
    dialog.addEventListener('cancel', handler)
    return () => dialog.removeEventListener('cancel', handler)
  }, [onCerrar])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="sheet-titulo"
      className={cn(
        // Posición: ocupa todo el ancho, pegado al fondo
        'fixed inset-x-0 bottom-0 top-auto m-0 w-full max-w-none',
        // Forma: redondo arriba
        'rounded-t-hoja bg-superficie',
        'shadow-hoja',
        // Animación: el <dialog> empieza oculto; usamos @starting-style si disponible
        'max-h-[90dvh] overflow-y-auto',
        'p-0',
        className,
      )}
    >
      {/* Pastilla de arrastre (decorativa) */}
      <div aria-hidden="true" className="mx-auto mt-3 h-1 w-10 rounded-pill bg-borde/50" />

      {/* Cabecera */}
      <div className="flex items-center justify-between px-5 py-4">
        <h2
          id="sheet-titulo"
          className="font-display text-lg font-semibold text-tinta"
        >
          {titulo}
        </h2>
        <button
          onClick={onCerrar}
          aria-label="Cerrar"
          className="flex h-11 w-11 items-center justify-center rounded-full text-tinta-suave hover:bg-papel active:bg-borde/20 transition-colors"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* Contenido */}
      <div className="px-5 pb-8">{children}</div>
    </dialog>
  )
}
