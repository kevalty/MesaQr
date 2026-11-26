'use client'

import { motion, useReducedMotion } from 'motion/react'
import { CheckCircle } from 'lucide-react'
import { cn } from '@/lib/cn'

type TipoSello = 'pagado' | 'listo' | 'entregado'

interface SelloProps {
  tipo?: TipoSello
  className?: string
}

const configs: Record<TipoSello, { texto: string; color: string; borde: string }> = {
  pagado:    { texto: 'PAGADO',    color: 'text-sello',   borde: 'border-sello'   },
  listo:     { texto: 'LISTO',     color: 'text-listo',   borde: 'border-listo'   },
  entregado: { texto: 'ENTREGADO', color: 'text-listo',   borde: 'border-listo'   },
}

export function Sello({ tipo = 'pagado', className }: SelloProps) {
  const reduced = useReducedMotion()
  const { texto, color, borde } = configs[tipo]

  return (
    <motion.div
      role="img"
      aria-label={texto}
      initial={
        reduced
          ? { opacity: 0 }
          : { opacity: 0, scale: 1.15, rotate: 12, y: -10 }
      }
      animate={
        reduced
          ? { opacity: 1 }
          : { opacity: 1, scale: 1, rotate: -3, y: 0 }
      }
      transition={
        reduced
          ? { duration: 0.2 }
          : { duration: 0.35, ease: [0.34, 1.56, 0.64, 1] }
      }
      className={cn(
        'flex flex-col items-center justify-center gap-1',
        'rounded-control border-4 px-5 py-3',
        'bg-superficie/80 backdrop-blur-sm',
        color,
        borde,
        className,
      )}
    >
      <CheckCircle className="h-6 w-6" aria-hidden="true" />
      <span className="font-display text-xl font-black tracking-widest">
        {texto}
      </span>
    </motion.div>
  )
}
