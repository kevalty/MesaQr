'use client'
import { useState, useEffect } from 'react'

// Returns elapsed seconds since `desde` ISO string, updating every 10s
export function useReloj(desde: string) {
  const [segundos, setSegundos] = useState(() =>
    Math.floor((Date.now() - new Date(desde).getTime()) / 1000)
  )

  useEffect(() => {
    const timer = setInterval(() => {
      setSegundos(Math.floor((Date.now() - new Date(desde).getTime()) / 1000))
    }, 10_000)
    return () => clearInterval(timer)
  }, [desde])

  return segundos
}

export function formatearTiempo(segundos: number) {
  const m = Math.floor(segundos / 60)
  const s = segundos % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

// < 8 min = normal, 8–14 = aviso, >= 15 = atraso
export function nivelAlerta(segundos: number): 'normal' | 'aviso' | 'atraso' {
  const m = segundos / 60
  if (m >= 15) return 'atraso'
  if (m >= 8)  return 'aviso'
  return 'normal'
}
