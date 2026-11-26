import { cn } from '@/lib/cn'

interface SkeletonProps {
  className?: string
}

export function Skeleton({ className }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'animate-pulse rounded-control bg-tinta-suave/10',
        className,
      )}
    />
  )
}

export function SkeletonProducto() {
  return (
    <div className="flex gap-3 p-4" aria-hidden="true">
      <div className="flex-1 space-y-2">
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-1/3" />
      </div>
      <Skeleton className="h-20 w-20 shrink-0 rounded-control" />
    </div>
  )
}

export function SkeletonComanda() {
  return (
    <div className="rounded-comanda border border-borde bg-superficie p-5 space-y-3" aria-hidden="true">
      <div className="flex justify-between">
        <Skeleton className="h-6 w-16" />
        <Skeleton className="h-5 w-20" />
      </div>
      <Skeleton className="h-px w-full" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-3/4" />
      <div className="flex justify-between pt-1">
        <Skeleton className="h-5 w-12" />
        <Skeleton className="h-5 w-16" />
      </div>
    </div>
  )
}
