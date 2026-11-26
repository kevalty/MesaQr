import { cn } from '@/lib/cn'

type ChipVariante = 'default' | 'listo' | 'aviso' | 'atraso' | 'sello' | 'neutro'

interface ChipProps {
  variante?: ChipVariante
  children: React.ReactNode
  className?: string
}

const variantes: Record<ChipVariante, string> = {
  default: 'bg-sello/10 text-sello',
  listo:   'bg-listo/10 text-listo',
  aviso:   'bg-aviso/10 text-aviso',
  atraso:  'bg-atraso/10 text-atraso',
  sello:   'bg-sello text-white',
  neutro:  'bg-tinta-suave/10 text-tinta-suave',
}

export function Chip({ variante = 'default', children, className }: ChipProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-pill px-2.5 py-1',
        'text-xs font-medium leading-none',
        variantes[variante],
        className,
      )}
    >
      {children}
    </span>
  )
}
