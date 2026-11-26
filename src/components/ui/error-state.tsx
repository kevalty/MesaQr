import { AlertCircle } from 'lucide-react'
import { Button } from './button'

interface ErrorStateProps {
  mensaje?: string
  onReintentar?: () => void
}

export function ErrorState({
  mensaje = 'Algo salió mal.',
  onReintentar,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center gap-4 py-16 px-6 text-center"
    >
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-atraso/10">
        <AlertCircle className="h-7 w-7 text-atraso" aria-hidden="true" />
      </div>
      <div className="space-y-1">
        <p className="font-display text-lg font-semibold text-tinta">Hubo un error</p>
        <p className="text-sm text-tinta-suave">{mensaje}</p>
      </div>
      {onReintentar && (
        <Button variante="secondary" onClick={onReintentar}>Reintentar</Button>
      )}
    </div>
  )
}
