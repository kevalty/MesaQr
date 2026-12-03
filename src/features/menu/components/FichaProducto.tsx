'use client'
import { useState, useEffect } from 'react'
import Image from 'next/image'
import { Sheet } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { centavosADisplay } from '@/lib/dinero'
import type { ProductoDTO, GrupoModificadoresDTO } from '@/server/dal/menu'
import type { ItemCarrito } from '../hooks/useCarrito'

interface FichaProductoProps {
  producto: ProductoDTO | null
  onCerrar: () => void
  onAgregar: (item: ItemCarrito) => void
}

export function FichaProducto({ producto, onCerrar, onAgregar }: FichaProductoProps) {
  const [selecciones, setSelecciones] = useState<Record<string, string[]>>({})
  const [cantidad, setCantidad] = useState(1)
  const [nota, setNota] = useState('')

  // Reset when product changes
  useEffect(() => {
    if (producto) { setSelecciones({}); setCantidad(1); setNota('') }
  }, [producto?.id])

  if (!producto) return null

  const extraCentavos = Object.values(selecciones).flat().reduce((sum, modId) => {
    for (const grupo of producto.grupos) {
      const mod = grupo.modificadores.find(m => m.id === modId)
      if (mod) return sum + mod.extraCentavos
    }
    return sum
  }, 0)
  const precioCentavos = producto.precioCentavos + extraCentavos

  const cumpleObligatorios = producto.grupos
    .filter(g => g.obligatorio)
    .every(g => (selecciones[g.id]?.length ?? 0) >= g.min)

  function toggleMod(grupo: GrupoModificadoresDTO, modId: string) {
    setSelecciones(prev => {
      const actual = prev[grupo.id] ?? []
      if (actual.includes(modId)) return { ...prev, [grupo.id]: actual.filter(id => id !== modId) }
      if (grupo.max === 1) return { ...prev, [grupo.id]: [modId] }
      if (actual.length < grupo.max) return { ...prev, [grupo.id]: [...actual, modId] }
      return prev
    })
  }

  function handleAgregar() {
    if (!producto) return
    const modificadorIds = Object.values(selecciones).flat()
    const modificadoresTexto = modificadorIds.map(id => {
      for (const grupo of producto.grupos) {
        const mod = grupo.modificadores.find(m => m.id === id)
        if (mod) return mod.nombre
      }
      return id
    })
    onAgregar({ productoId: producto.id, nombre: producto.nombre, precioCentavos, cantidad, modificadorIds, modificadoresTexto, nota: nota.trim() })
    onCerrar()
  }

  return (
    <Sheet abierta={!!producto} onCerrar={onCerrar} titulo={producto.nombre}>
      {producto.fotoUrl && (
        <div className="relative -mx-5 h-48 mb-6 -mt-2">
          <Image src={producto.fotoUrl} alt="" fill className="object-cover" sizes="100vw" />
        </div>
      )}
      {producto.descripcion && (
        <p className="text-tinta-suave mb-6">{producto.descripcion}</p>
      )}

      {producto.grupos.map(grupo => (
        <div key={grupo.id} className="mb-6">
          <div className="flex items-baseline gap-2 mb-3">
            <h3 className="font-display font-semibold text-tinta">{grupo.nombre}</h3>
            <span className="text-xs text-tinta-suave">
              {grupo.obligatorio ? 'Requerido' : 'Opcional'}
              {grupo.max > 1 && ` · máx ${grupo.max}`}
            </span>
          </div>
          <div className="space-y-2">
            {grupo.modificadores.map(mod => {
              const seleccionado = (selecciones[grupo.id] ?? []).includes(mod.id)
              return (
                <label
                  key={mod.id}
                  className="flex items-center justify-between gap-3 cursor-pointer p-3 rounded-control border border-borde bg-papel hover:bg-superficie transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <input
                      type={grupo.max === 1 ? 'radio' : 'checkbox'}
                      name={`grupo-${grupo.id}`}
                      checked={seleccionado}
                      onChange={() => toggleMod(grupo, mod.id)}
                      className="accent-sello w-4 h-4"
                    />
                    <span className="text-tinta">{mod.nombre}</span>
                  </div>
                  {mod.extraCentavos > 0 && (
                    <span className="tabular text-sm text-tinta-suave">+{centavosADisplay(mod.extraCentavos)}</span>
                  )}
                </label>
              )
            })}
          </div>
        </div>
      ))}

      <div className="mb-6">
        <label className="block text-sm font-medium text-tinta mb-2">Nota para cocina (opcional)</label>
        <textarea
          value={nota}
          onChange={e => setNota(e.target.value.slice(0, 140))}
          placeholder="Sin cebolla, extra salsa…"
          rows={2}
          className="w-full rounded-control border border-borde bg-papel p-3 text-base text-tinta placeholder:text-tinta-suave/60 focus-visible:outline-2 focus-visible:outline-sello resize-none"
        />
      </div>

      <div className="flex items-center gap-3">
        <div className="flex items-center rounded-control border border-borde bg-papel">
          <button onClick={() => setCantidad(c => Math.max(1, c - 1))} className="h-11 w-11 flex items-center justify-center text-xl text-tinta-suave hover:text-tinta" aria-label="Reducir">−</button>
          <span className="tabular w-6 text-center font-semibold text-tinta">{cantidad}</span>
          <button onClick={() => setCantidad(c => Math.min(50, c + 1))} className="h-11 w-11 flex items-center justify-center text-xl text-tinta-suave hover:text-tinta" aria-label="Aumentar">+</button>
        </div>
        <Button variante="primary" className="flex-1" onClick={handleAgregar} disabled={!cumpleObligatorios}>
          Agregar · {centavosADisplay(precioCentavos * cantidad)}
        </Button>
      </div>
    </Sheet>
  )
}
