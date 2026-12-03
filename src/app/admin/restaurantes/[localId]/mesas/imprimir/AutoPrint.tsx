'use client'
import { useEffect } from 'react'
export function AutoPrint() {
  useEffect(() => { setTimeout(() => window.print(), 400) }, [])
  return null
}
