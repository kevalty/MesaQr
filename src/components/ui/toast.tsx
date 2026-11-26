'use client'

import { useEffect, useState, useCallback } from 'react'
import { CheckCircle, AlertCircle, Info, X } from 'lucide-react'
import { cn } from '@/lib/cn'

type ToastTipo = 'exito' | 'error' | 'info'

export interface ToastData {
  id: string
  mensaje: string
  tipo: ToastTipo
}

// Estado global mínimo para toasts imperativos
let _listeners: Array<(t: ToastData) => void> = []

export function mostrarToast(mensaje: string, tipo: ToastTipo = 'info') {
  const toast: ToastData = { id: crypto.randomUUID(), mensaje, tipo }
  _listeners.forEach(fn => fn(toast))
}

const iconos: Record<ToastTipo, typeof CheckCircle> = {
  exito: CheckCircle,
  error: AlertCircle,
  info:  Info,
}

const estilos: Record<ToastTipo, string> = {
  exito: 'border-listo/30 bg-listo/5 text-listo',
  error: 'border-atraso/30 bg-atraso/5 text-atraso',
  info:  'border-sello/30 bg-sello/5 text-sello',
}

function ToastItem({ toast, onRemove }: { toast: ToastData; onRemove: (id: string) => void }) {
  const Icono = iconos[toast.tipo]

  useEffect(() => {
    const timer = setTimeout(() => onRemove(toast.id), 4000)
    return () => clearTimeout(timer)
  }, [toast.id, onRemove])

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'flex items-start gap-3 rounded-control border p-4 shadow-flotante',
        'bg-superficie min-w-72 max-w-sm',
        estilos[toast.tipo],
      )}
    >
      <Icono className="h-5 w-5 mt-0.5 shrink-0" aria-hidden="true" />
      <p className="flex-1 text-sm text-tinta">{toast.mensaje}</p>
      <button
        onClick={() => onRemove(toast.id)}
        aria-label="Cerrar notificación"
        className="shrink-0 text-tinta-suave hover:text-tinta"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  )
}

export function Toaster() {
  const [toasts, setToasts] = useState<ToastData[]>([])

  const agregar = useCallback((t: ToastData) => {
    setToasts(prev => [...prev, t])
  }, [])

  const quitar = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }, [])

  useEffect(() => {
    _listeners.push(agregar)
    return () => { _listeners = _listeners.filter(fn => fn !== agregar) }
  }, [agregar])

  if (toasts.length === 0) return null

  return (
    <div
      aria-label="Notificaciones"
      className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 flex-col gap-2"
    >
      {toasts.map(t => (
        <ToastItem key={t.id} toast={t} onRemove={quitar} />
      ))}
    </div>
  )
}
