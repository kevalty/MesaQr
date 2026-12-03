'use client'
import { useState, useTransition } from 'react'
import { Sheet } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { centavosADisplay } from '@/lib/dinero'
import { crearPedido } from '../actions/pedido'
import { iniciarPagoTransferencia } from '../actions/transferencia'
import type { ItemCarrito } from '../hooks/useCarrito'

type MetodoPago = 'efectivo' | 'tarjeta' | 'transferencia'

interface ConfirmarPedidoProps {
  abierta: boolean
  onCerrar: () => void
  items: ItemCarrito[]
  total: number
  sesionId: string
  localId: string
  metodosHabilitados?: string[]
  onPedidoCreado: (pedidoId: string, pagoId?: string, necesitaFactura?: boolean) => void
}

const TODOS_METODOS: { id: MetodoPago; label: string; desc: string }[] = [
  { id: 'efectivo',      label: 'Efectivo',      desc: 'Paga en caja al retirar' },
  { id: 'tarjeta',       label: 'Tarjeta',        desc: 'Paga en caja al retirar' },
  { id: 'transferencia', label: 'Transferencia',  desc: 'Sube tu comprobante aquí' },
]

export function ConfirmarPedido({ abierta, onCerrar, items, total, sesionId, localId, metodosHabilitados, onPedidoCreado }: ConfirmarPedidoProps) {
  const metodos = metodosHabilitados
    ? TODOS_METODOS.filter(m => metodosHabilitados.includes(m.id))
    : TODOS_METODOS

  const [nombre,          setNombre]          = useState('')
  const [metodo,          setMetodo]          = useState<MetodoPago>(metodos[0]?.id ?? 'efectivo')
  const [necesitaFactura, setNecesitaFactura] = useState(false)
  const [errorMsg,        setErrorMsg]        = useState('')
  const [pending, startTransition]            = useTransition()

  async function handleEnviar() {
    if (!nombre.trim()) { setErrorMsg('Ingresa tu nombre'); return }
    setErrorMsg('')

    startTransition(async () => {
      const result = await crearPedido({
        sesionId,
        nombreCliente: nombre.trim(),
        items: items.map(i => ({
          producto_id: i.productoId,
          cantidad: i.cantidad,
          modificadores_ids: i.modificadorIds,
          nota: i.nota || undefined,
        })),
        claveIdempotencia: crypto.randomUUID(),
      })

      if ('error' in result) {
        setErrorMsg('No se pudo enviar el pedido. Inténtalo de nuevo.')
        return
      }

      const { pedidoId } = result

      if (metodo === 'transferencia') {
        const r = await iniciarPagoTransferencia(pedidoId, localId)
        if (!r.ok) {
          setErrorMsg('Error al iniciar el pago. Inténtalo de nuevo.')
          return
        }
        onPedidoCreado(pedidoId, r.pagoId, necesitaFactura)
      } else {
        onPedidoCreado(pedidoId, undefined, necesitaFactura)
      }
    })
  }

  return (
    <Sheet abierta={abierta} onCerrar={onCerrar} titulo="Confirmar pedido">
      <div className="mb-6">
        <p className="text-sm text-tinta-suave mb-4">Total a pagar</p>
        <p className="tabular font-display text-3xl font-bold text-tinta">{centavosADisplay(total)}</p>
      </div>

      <div className="mb-6">
        <Input
          label="Tu nombre"
          placeholder="María García"
          value={nombre}
          onChange={e => setNombre(e.target.value)}
          error={errorMsg && !nombre.trim() ? errorMsg : undefined}
          autoComplete="given-name"
        />
      </div>

      {metodos.length > 0 && (
        <div className="mb-5">
          <p className="text-sm font-medium text-tinta mb-3">Método de pago</p>
          <div className="space-y-2">
            {metodos.map(m => (
              <label
                key={m.id}
                className={`flex items-center gap-3 p-4 rounded-control border cursor-pointer transition-colors ${
                  metodo === m.id ? 'border-sello bg-sello/5' : 'border-borde bg-papel hover:bg-superficie'
                }`}
              >
                <input
                  type="radio"
                  name="metodo-pago"
                  value={m.id}
                  checked={metodo === m.id}
                  onChange={() => setMetodo(m.id)}
                  className="accent-sello w-4 h-4"
                />
                <div>
                  <p className="font-medium text-tinta">{m.label}</p>
                  <p className="text-xs text-tinta-suave">{m.desc}</p>
                </div>
              </label>
            ))}
          </div>
        </div>
      )}

      <label className="flex items-center gap-3 mb-6 cursor-pointer">
        <input
          type="checkbox"
          checked={necesitaFactura}
          onChange={e => setNecesitaFactura(e.target.checked)}
          className="accent-sello w-4 h-4"
        />
        <span className="text-sm text-tinta">Necesito factura</span>
      </label>

      {errorMsg && nombre.trim() && (
        <p role="alert" className="text-sm text-atraso mb-4">{errorMsg}</p>
      )}

      <Button variante="primary" className="w-full" tamaño="lg" onClick={handleEnviar} cargando={pending}>
        {metodo === 'transferencia' ? 'Continuar a pago' : 'Enviar pedido'}
      </Button>
    </Sheet>
  )
}
