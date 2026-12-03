'use client'
import { useEffect, useState, useTransition } from 'react'
import QRCode from 'react-qr-code'
import { usePedidoRealtime } from '../hooks/usePedidoRealtime'
import { Comanda } from '@/components/comanda'
import { Sello } from '@/components/sello'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { SubirComprobante } from './SubirComprobante'
import { FormFactura } from './FormFactura'
import { TarjetaSellos } from './TarjetaSellos'
import { getPagoIdPorPedido, getMotivoRechazoPedido } from '../actions/factura'
import { crearAviso } from '../actions/avisos'
import { mostrarToast } from '@/components/ui/toast'
import type { EstadoPedido, EstadoPago } from '@/components/comanda'

interface EstadoPedidoClienteProps {
  pedidoId: string
  mesaNumero: number
  mesaTipo: 'mesa' | 'mostrador'
  localId: string | null
  sesionId: string | null
  pagoIdInicial?: string
  necesitaFactura?: boolean
  whatsappNumero?: string | null
  banco?: string | null
  numeroCuenta?: string | null
  nombreCuenta?: string | null
  onNuevoPedido: () => void
}

const mensajeEstado: Record<EstadoPedido, string> = {
  enviado:        'Tu pedido llegó a cocina. Espera confirmación.',
  confirmado:     'Pedido confirmado. ¡Lo estamos preparando!',
  en_preparacion: 'En preparación. Ya casi está.',
  listo:          '¡Tu pedido está listo para retirar!',
  entregado:      'Pedido entregado. ¡Buen provecho!',
  anulado:        'Este pedido fue anulado.',
}

export function EstadoPedidoCliente({
  pedidoId, mesaNumero, mesaTipo, localId, sesionId,
  pagoIdInicial, necesitaFactura, whatsappNumero,
  banco, numeroCuenta, nombreCuenta,
  onNuevoPedido,
}: EstadoPedidoClienteProps) {
  const { pedido, cargando } = usePedidoRealtime(pedidoId)
  const [pagoId,         setPagoId]         = useState<string | null>(pagoIdInicial ?? null)
  const [codigoQr,       setCodigoQr]       = useState<string | null>(null)
  const [motivoRechazo,  setMotivoRechazo]  = useState<string | null>(null)
  const [subiendo,       setSubiendo]       = useState(false)
  const [uploadKey,      setUploadKey]      = useState(0)
  const [facturaAbierta, setFacturaAbierta] = useState(false)
  const [pendingAviso, startAvisoTransition] = useTransition()

  // Load persisted factura code from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(`factura_v1_${pedidoId}`)
      if (saved) setCodigoQr(saved)
    } catch { /* ignore */ }
  }, [pedidoId])

  function guardarCodigoQr(qr: string) {
    try { localStorage.setItem(`factura_v1_${pedidoId}`, qr) } catch { /* ignore */ }
    setCodigoQr(qr)
  }

  // If we arrived without pagoId but need it (factura or already rejected)
  useEffect(() => {
    if (!pedido || pagoId) return
    if (pedido.estadoPago === 'rechazado' || (necesitaFactura && pedido.estadoPago === 'pagado')) {
      getPagoIdPorPedido(pedidoId).then(r => {
        if (r.ok && r.pagoId) setPagoId(r.pagoId)
      })
    }
  }, [pedido, pagoId, pedidoId, necesitaFactura])

  // Fetch rejection reason when payment is rejected
  useEffect(() => {
    if (pedido?.estadoPago !== 'rechazado' || motivoRechazo) return
    getMotivoRechazoPedido(pedidoId).then(r => {
      if (r.ok) setMotivoRechazo(r.motivo)
    })
  }, [pedido?.estadoPago, pedidoId, motivoRechazo])

  function handleAviso(tipo: 'llamar_mesero' | 'pedir_cuenta') {
    if (!sesionId || !localId) return
    startAvisoTransition(async () => {
      const r = await crearAviso(sesionId, localId, tipo)
      if (r.ok) mostrarToast(tipo === 'llamar_mesero' ? 'Mesero avisado' : 'Cuenta solicitada', 'exito')
      else mostrarToast(r.error, 'error')
    })
  }

  if (cargando) {
    return (
      <div className="p-4 space-y-3">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-48 w-full" />
      </div>
    )
  }

  if (!pedido) {
    return (
      <div className="p-4 text-center text-tinta-suave">
        No se pudo cargar el pedido.
      </div>
    )
  }

  const pagado    = pedido.estadoPago === 'pagado'
  const terminado = pedido.estadoPedido === 'entregado' || pedido.estadoPedido === 'anulado'
  const necesitaComprobante = pedido.estadoPago === 'pendiente' && !!pagoId
  const rechazado = pedido.estadoPago === 'rechazado'

  return (
    <div className="p-4 space-y-4">
      <p className="text-sm text-tinta-suave text-center px-4">
        {mensajeEstado[pedido.estadoPedido as EstadoPedido]}
      </p>

      {/* Estado de pago — transferencia */}
      {pedido.estadoPago === 'en_revision' && (
        <div className="rounded-control bg-aviso/10 border border-aviso/30 px-4 py-3 text-sm text-tinta text-center">
          Comprobante enviado. Esperando confirmación de caja.
        </div>
      )}

      {rechazado && (
        <div className="rounded-control bg-atraso/10 border border-atraso/30 px-4 py-3 space-y-1">
          <p className="text-sm font-semibold text-atraso">Comprobante rechazado</p>
          {motivoRechazo && (
            <p className="text-xs text-tinta-suave">{motivoRechazo}</p>
          )}
          {pagoId && (
            <button
              onClick={() => setSubiendo(true)}
              className="text-sm text-sello underline font-medium"
            >
              Subir nuevo comprobante
            </button>
          )}
        </div>
      )}

      <Comanda
        codigo={pedido.codigoCorto}
        mesa={mesaTipo === 'mostrador' ? 'Mostrador · Para llevar' : `Mesa ${mesaNumero}`}
        estadoPedido={pedido.estadoPedido as EstadoPedido}
        estadoPago={pedido.estadoPago as EstadoPago}
        items={pedido.items.map(i => ({
          nombre: i.nombre,
          cantidad: i.cantidad,
          precioCentavos: i.precioCentavos,
          modificadores: i.modificadores,
          nota: i.nota ?? undefined,
        }))}
        totalCentavos={pedido.totalCentavos}
      >
        {pagado && <Sello />}
      </Comanda>

      {/* Subir comprobante (transferencia, primer intento) */}
      {necesitaComprobante && !rechazado && (
        <Button variante="primary" className="w-full" onClick={() => setSubiendo(true)}>
          Subir comprobante de pago
        </Button>
      )}

      {/* Factura QR — ya guardada */}
      {codigoQr && (
        <div className="rounded-control border border-borde/40 p-4 text-center space-y-3">
          <p className="text-xs font-mono tracking-widest text-tinta-suave">Código factura</p>
          <div className="flex justify-center">
            <QRCode value={codigoQr} size={160} />
          </div>
          <p className="tabular font-mono text-xs text-tinta-suave break-all">{codigoQr}</p>
          <p className="text-xs text-tinta-suave">Muéstralo en caja · Este comprobante no es una factura</p>
        </div>
      )}

      {/* Formulario de factura */}
      {necesitaFactura && pagado && !codigoQr && pagoId && (
        <div className="space-y-3">
          {!facturaAbierta ? (
            <Button variante="secondary" className="w-full" onClick={() => setFacturaAbierta(true)}>
              Ingresar datos de factura
            </Button>
          ) : (
            <div className="border-t border-borde/40 pt-4">
              <p className="font-medium text-tinta mb-4">Datos de factura</p>
              <FormFactura pagoId={pagoId} onGuardado={qr => { guardarCodigoQr(qr); setFacturaAbierta(false) }} />
            </div>
          )}
        </div>
      )}

      {/* Sellos */}
      {pagado && localId && (
        <TarjetaSellos localId={localId} />
      )}

      {/* Avisos de mesa — solo para mesas, no mostrador */}
      {!terminado && sesionId && localId && mesaTipo === 'mesa' && (
        <div className="flex gap-3">
          <Button
            variante="secondary"
            className="flex-1"
            onClick={() => handleAviso('llamar_mesero')}
            cargando={pendingAviso}
          >
            Llamar mesero
          </Button>
          <Button
            variante="secondary"
            className="flex-1"
            onClick={() => handleAviso('pedir_cuenta')}
            cargando={pendingAviso}
          >
            Pedir la cuenta
          </Button>
        </div>
      )}

      {terminado && (
        <Button variante="secondary" className="w-full" onClick={onNuevoPedido}>
          Hacer otro pedido
        </Button>
      )}

      {/* Sheet subir comprobante */}
      {pagoId && localId && (
        <SubirComprobante
          key={uploadKey}
          abierta={subiendo}
          onCerrar={() => setSubiendo(false)}
          onSubido={() => { setSubiendo(false); setUploadKey(k => k + 1) }}
          pedidoId={pedidoId}
          localId={localId}
          pagoId={pagoId}
          codigoCorto={pedido.codigoCorto}
          totalCentavos={pedido.totalCentavos}
          whatsappNumero={whatsappNumero}
          banco={banco}
          numeroCuenta={numeroCuenta}
          nombreCuenta={nombreCuenta}
        />
      )}
    </div>
  )
}
