'use client'
import { useEffect } from 'react'

export function AutoPrint() {
  useEffect(() => { setTimeout(() => window.print(), 400) }, [])
  return null
}

export function PrintButton({ className }: { className?: string }) {
  return (
    <button onClick={() => window.print()} className={className}>
      Imprimir
    </button>
  )
}
