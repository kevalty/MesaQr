'use client'
import { useState, useEffect, useTransition } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { centavosADisplay } from '@/lib/dinero'
import { getPagoActivoCaja, confirmarPago, rechazarPago } from '@/features/equipo/actions/pedido'
import { getComprobanteUrl } from '@/features/menu/actions/transferencia'
import { mostrarToast } from '@/components/ui/toast'

interface VisorComprobanteProps {
  pedidoId: string
  totalCentavos: number
  onActualizado: () => void
}

export function VisorComprobante({ pedidoId, totalCentavos, onActualizado }: VisorComprobanteProps) {
  const [pago,         setPago]         = useState<{ pagoId: string; motivo: string | null; ruta: string | null } | null>(null)
  const [imageUrl,     setImageUrl]     = useState<string | null>(null)
  const [verificado,   setVerificado]   = useState(false)
  const [rechazando,   setRechazando]   = useState(false)
  const [motivo,       setMotivo]       = useState('')
  const [zoom,         setZoom]         = useState(false)
  const [pending, startTransition]      = useTransition()

  useEffect(() => {
    getPagoActivoCaja(pedidoId).then(r => {
      if (!r.ok || !r.pago?.pago_id) return
      setPago({ pagoId: r.pago.pago_id, motivo: r.pago.motivo_rechazo, ruta: r.pago.comprobante_ruta })
      if (r.pago.comprobante_ruta) {
        getComprobanteUrl(r.pago.comprobante_ruta).then(urlR => {
          if (urlR.ok) setImageUrl(urlR.url)
        })
      }
    })
  }, [pedidoId])

  if (!pago) return null

  function handleConfirmar() {
    if (!verificado || !pago) return
    const p = pago
    startTransition(async () => {
      const r = await confirmarPago(p.pagoId)
      if (!r.ok) { mostrarToast(r.error, 'error'); return }
      mostrarToast('Pago confirmado', 'exito')
      onActualizado()
    })
  }

  function handleRechazar() {
    if (!motivo.trim() || !pago) return
    const p = pago
    startTransition(async () => {
      const r = await rechazarPago(p.pagoId, motivo.trim())
      if (!r.ok) { mostrarToast(r.error, 'error'); return }
      mostrarToast('Comprobante rechazado', 'exito')
      setRechazando(false)
      onActualizado()
    })
  }

  return (
    <div className="border-t border-borde/40 pt-4 space-y-4">
      <p className="font-medium text-tinta text-sm">Comprobante de transferencia</p>

      <div className="rounded-control bg-tinta/5 p-3 text-center">
        <p className="text-xs text-tinta-suave">Monto esperado</p>
        <p className="tabular font-display text-2xl font-bold text-tinta">{centavosADisplay(totalCentavos)}</p>
      </div>

      {imageUrl ? (
        <div className="relative cursor-zoom-in" onClick={() => setZoom(z => !z)}>
          <img
            src={imageUrl}
            alt="Comprobante"
            className={`w-full rounded-control object-contain border border-borde/40 transition-transform ${zoom ? 'scale-150 origin-top' : ''}`}
            style={{ maxHeight: zoom ? 'none' : '200px' }}
          />
          <p className="text-xs text-tinta-suave text-center mt-1">{zoom ? 'Toca para reducir' : 'Toca para ampliar'}</p>
        </div>
      ) : (
        <div className="rounded-control border border-borde/40 py-6 text-center text-sm text-tinta-suave">
          Cargando imagen...
        </div>
      )}

      {/* Verificación obligatoria */}
      <label className="flex items-start gap-3 cursor-pointer">
        <input
          type="checkbox"
          checked={verificado}
          onChange={e => setVerificado(e.target.checked)}
          className="accent-sello w-4 h-4 mt-0.5"
        />
        <span className="text-sm text-tinta">Vi el dinero en la cuenta</span>
      </label>

      <Button
        variante="primary"
        className="w-full"
        onClick={handleConfirmar}
        disabled={!verificado}
        cargando={pending}
      >
        Confirmar pago
      </Button>

      {!rechazando ? (
        <button onClick={() => setRechazando(true)} className="w-full text-sm text-atraso py-2">
          Rechazar comprobante
        </button>
      ) : (
        <div className="space-y-3 border border-atraso/30 rounded-control p-3">
          <Input
            label="Motivo del rechazo (el cliente lo verá)"
            value={motivo}
            onChange={e => setMotivo(e.target.value)}
            placeholder="Monto incorrecto, imagen ilegible…"
          />
          <div className="flex gap-2">
            <Button variante="secondary" className="flex-1" onClick={() => { setRechazando(false); setMotivo('') }}>
              Cancelar
            </Button>
            <Button variante="destructive" className="flex-1" onClick={handleRechazar} cargando={pending} disabled={!motivo.trim()}>
              Rechazar
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
