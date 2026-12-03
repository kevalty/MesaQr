'use client'
import { useState, useTransition } from 'react'
import { Sheet } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Comanda } from '@/components/comanda'
import { Input } from '@/components/ui/input'
import { centavosADisplay } from '@/lib/dinero'
import { cobrarPedido, anularPedido, avanzarPedido } from '@/features/equipo/actions/pedido'
import { VisorComprobante } from './VisorComprobante'
import { mostrarToast } from '@/components/ui/toast'
import type { PedidoDTO } from '@/server/dal/pedidos'
import type { EstadoPedido, EstadoPago } from '@/components/comanda'

interface DetallePedidoProps {
  pedido: PedidoDTO | null
  onCerrar: () => void
  onActualizado: () => void
}

export function DetallePedido({ pedido, onCerrar, onActualizado }: DetallePedidoProps) {
  const [metodo, setMetodo] = useState<'efectivo' | 'tarjeta'>('efectivo')
  const [motivoAnular, setMotivoAnular] = useState('')
  const [confirmandoAnular, setConfirmandoAnular] = useState(false)
  const [pending, startTransition] = useTransition()

  if (!pedido) return null

  const puedeEntregarse    = pedido.estadoPedido === 'listo'
  const tieneComprobante   = pedido.estadoPago === 'en_revision'
  const puedeCobrar        = pedido.estadoPedido === 'enviado' && !tieneComprobante

  function handleCobrar() {
    const p = pedido; if (!p) return
    startTransition(async () => {
      const r = await cobrarPedido(p.id, metodo)
      if (!r.ok) { mostrarToast(r.error, 'error'); return }
      mostrarToast('Pago confirmado', 'exito')
      onActualizado()
      onCerrar()
    })
  }

  function handleEntregar() {
    const p = pedido; if (!p) return
    startTransition(async () => {
      const r = await avanzarPedido(p.id, 'entregado')
      if (!r.ok) { mostrarToast(r.error, 'error'); return }
      mostrarToast('Pedido entregado', 'exito')
      onActualizado()
      onCerrar()
    })
  }

  function handleAnular() {
    const p = pedido; if (!p || !motivoAnular.trim()) return
    startTransition(async () => {
      const r = await anularPedido(p.id, motivoAnular.trim())
      if (!r.ok) { mostrarToast(r.error, 'error'); return }
      mostrarToast('Pedido anulado', 'exito')
      setConfirmandoAnular(false)
      setMotivoAnular('')
      onActualizado()
      onCerrar()
    })
  }

  const efectivoVuelto = metodo === 'efectivo'
    ? [500, 1000, 2000].filter(b => b > pedido.totalCentavos)
    : []

  return (
    <Sheet abierta={!!pedido} onCerrar={onCerrar} titulo={`Pedido ${pedido.codigoCorto}`}>
      <Comanda
        codigo={pedido.codigoCorto}
        mesa={pedido.mesaNumero ? `Mesa ${pedido.mesaNumero}` : `Pedido ${pedido.codigoCorto}`}
        estadoPedido={pedido.estadoPedido as EstadoPedido}
        estadoPago={pedido.estadoPago as EstadoPago}
        items={pedido.items.map(i => ({
          nombre: i.nombre, cantidad: i.cantidad, precioCentavos: i.precioCentavos,
          modificadores: i.modificadores, nota: i.nota ?? undefined,
        }))}
        totalCentavos={pedido.totalCentavos}
        className="mb-5"
      />

      {/* Comprobante de transferencia */}
      {tieneComprobante && (
        <VisorComprobante
          pedidoId={pedido.id}
          totalCentavos={pedido.totalCentavos}
          onActualizado={() => { onActualizado(); onCerrar() }}
        />
      )}

      {/* Cobrar */}
      {puedeCobrar && (
        <div className="space-y-3 mb-5">
          <p className="font-medium text-tinta">Método de pago</p>
          <div className="flex gap-2">
            {(['efectivo', 'tarjeta'] as const).map(m => (
              <button
                key={m}
                onClick={() => setMetodo(m)}
                className={`flex-1 py-2.5 rounded-control border text-sm font-medium capitalize transition-colors ${
                  metodo === m ? 'border-sello bg-sello/5 text-sello' : 'border-borde text-tinta-suave hover:border-tinta'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
          {metodo === 'efectivo' && efectivoVuelto.length > 0 && (
            <div className="text-xs text-tinta-suave">
              Vuelto:&nbsp;
              {efectivoVuelto.map(b => (
                <span key={b} className="tabular mr-2">
                  ${(b/100).toFixed(2)} → {centavosADisplay(b - pedido.totalCentavos)}
                </span>
              ))}
            </div>
          )}
          <Button variante="primary" className="w-full" tamaño="lg" onClick={handleCobrar} cargando={pending}>
            Confirmar pago · {centavosADisplay(pedido.totalCentavos)}
          </Button>
        </div>
      )}

      {/* Entregar */}
      {puedeEntregarse && (
        <Button variante="primary" className="w-full mb-5" tamaño="lg" onClick={handleEntregar} cargando={pending}>
          Marcar entregado
        </Button>
      )}

      {/* Anular */}
      {!confirmandoAnular ? (
        <Button variante="ghost" className="w-full text-atraso hover:bg-atraso/5" onClick={() => setConfirmandoAnular(true)}>
          Anular pedido
        </Button>
      ) : (
        <div className="space-y-3 border-t border-borde/50 pt-4">
          <Input
            label="Motivo de anulación"
            value={motivoAnular}
            onChange={e => setMotivoAnular(e.target.value)}
            placeholder="Producto agotado, error del cliente…"
          />
          <div className="flex gap-2">
            <Button variante="secondary" className="flex-1" onClick={() => { setConfirmandoAnular(false); setMotivoAnular('') }}>
              Cancelar
            </Button>
            <Button variante="destructive" className="flex-1" onClick={handleAnular} cargando={pending} disabled={!motivoAnular.trim()}>
              Confirmar anulación
            </Button>
          </div>
        </div>
      )}
    </Sheet>
  )
}
