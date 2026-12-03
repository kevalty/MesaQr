'use client'
import { useState, useEffect, useCallback } from 'react'

export interface ItemCarrito {
  productoId: string
  nombre: string
  precioCentavos: number
  cantidad: number
  modificadorIds: string[]
  modificadoresTexto: string[]
  nota: string
}

const storageKey = (localSlug: string, token: string) => `carrito_v1_${localSlug}_${token}`

function leer(key: string): ItemCarrito[] {
  try { return JSON.parse(localStorage.getItem(key) ?? '[]') as ItemCarrito[] } catch { return [] }
}
function guardar(key: string, items: ItemCarrito[]) {
  try { localStorage.setItem(key, JSON.stringify(items)) } catch { /* ignore */ }
}

export function useCarrito(localSlug: string, token: string) {
  const key = storageKey(localSlug, token)
  const [items, setItems] = useState<ItemCarrito[]>([])

  useEffect(() => { setItems(leer(key)) }, [key])

  const agregarItem = useCallback((item: Omit<ItemCarrito, 'cantidad'> & { cantidad?: number }) => {
    const cantidad = item.cantidad ?? 1
    setItems(prev => {
      const idx = prev.findIndex(
        i => i.productoId === item.productoId &&
          JSON.stringify([...i.modificadorIds].sort()) === JSON.stringify([...item.modificadorIds].sort()) &&
          i.nota === item.nota
      )
      const siguiente = idx >= 0
        ? prev.map((i, x) => x === idx ? { ...i, cantidad: i.cantidad + cantidad } : i)
        : [...prev, { ...item, cantidad }]
      guardar(key, siguiente)
      return siguiente
    })
  }, [key])

  const cambiarCantidad = useCallback((idx: number, delta: number) => {
    setItems(prev => {
      const siguiente = prev
        .map((i, x) => x === idx ? { ...i, cantidad: i.cantidad + delta } : i)
        .filter(i => i.cantidad > 0)
      guardar(key, siguiente)
      return siguiente
    })
  }, [key])

  const limpiar = useCallback(() => {
    setItems([])
    try { localStorage.removeItem(key) } catch { /* ignore */ }
  }, [key])

  const total = items.reduce((s, i) => s + i.precioCentavos * i.cantidad, 0)
  const cantidad = items.reduce((s, i) => s + i.cantidad, 0)

  return { items, agregarItem, cambiarCantidad, limpiar, total, cantidad }
}
