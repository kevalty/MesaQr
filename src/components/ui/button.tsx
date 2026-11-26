'use client'

import { cn } from '@/lib/cn'
import { Loader2 } from 'lucide-react'
import type { ButtonHTMLAttributes } from 'react'

type Variante = 'primary' | 'secondary' | 'destructive' | 'ghost'
type Tamaño   = 'sm' | 'md' | 'lg'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: Variante
  tamaño?: Tamaño
  cargando?: boolean
}

const baseClases = [
  'inline-flex items-center justify-center gap-2',
  'font-body font-medium leading-none',
  'transition-colors duration-150',
  'focus-visible:outline-2 focus-visible:outline-offset-2',
  'disabled:pointer-events-none disabled:opacity-40',
  'cursor-pointer select-none',
].join(' ')

const variantes: Record<Variante, string> = {
  primary:     'bg-sello text-white hover:bg-[#2e29a3] active:bg-[#2520 8c] rounded-control min-h-11',
  secondary:   'bg-superficie text-tinta border border-borde hover:bg-papel active:bg-papel/80 rounded-control min-h-11',
  destructive: 'bg-atraso text-white hover:bg-[#951e14] active:bg-[#7a1810] rounded-control min-h-11',
  ghost:       'text-sello hover:bg-sello/8 active:bg-sello/12 rounded-control min-h-11',
}

const tamaños: Record<Tamaño, string> = {
  sm: 'px-4 py-2 text-sm',
  md: 'px-5 py-3 text-base',
  lg: 'px-6 py-4 text-lg',
}

export function Button({
  variante = 'primary',
  tamaño = 'md',
  cargando = false,
  disabled,
  children,
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      disabled={disabled ?? cargando}
      aria-busy={cargando}
      className={cn(baseClases, variantes[variante], tamaños[tamaño], className)}
    >
      {cargando && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  )
}
