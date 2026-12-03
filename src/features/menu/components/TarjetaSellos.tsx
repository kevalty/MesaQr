'use client'
import { useState, useTransition, useEffect } from 'react'
import { Sheet } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { getTarjetaCliente, registrarClienteConConsentimiento } from '../actions/sellos'
import { mostrarToast } from '@/components/ui/toast'

const TOTAL_SELLOS = 8

interface TarjetaSellosProps {
  localId: string
}

export function TarjetaSellos({ localId }: TarjetaSellosProps) {
  // undefined = cargando; null = no tiene tarjeta; string = tiene tarjeta
  const [tarjetaId,  setTarjetaId]          = useState<string | null | undefined>(undefined)
  const [totalSellos, setTotalSellos]        = useState(0)
  const [walletAbierto, setWalletAbierto]   = useState(false)
  const [consentAbierto, setConsentAbierto] = useState(false)
  const [telefono, setTelefono]             = useState('')
  const [nombre,   setNombre]               = useState('')
  const [pending, startTransition]          = useTransition()

  useEffect(() => {
    getTarjetaCliente(localId).then(r => {
      if (r.ok) { setTarjetaId(r.tarjetaId); setTotalSellos(r.totalSellos) }
    })
  }, [localId])

  function handleRegistrar() {
    if (!telefono.trim()) { mostrarToast('Ingresa tu teléfono', 'error'); return }
    startTransition(async () => {
      const r = await registrarClienteConConsentimiento(localId, telefono, nombre)
      if (!r.ok) { mostrarToast(r.error, 'error'); return }
      setTarjetaId(r.tarjetaId)
      setTotalSellos(r.totalSellos)
      setConsentAbierto(false)
      mostrarToast('¡Registrado!', 'exito')
    })
  }

  if (tarjetaId === undefined) return null  // cargando

  if (!tarjetaId) {
    return (
      <div className="rounded-control border border-borde/40 p-4 text-center space-y-3">
        <p className="text-sm font-medium text-tinta">Acumula sellos y gana premios</p>
        <p className="text-xs text-tinta-suave">Regístra tu teléfono para empezar a acumular</p>
        <Button variante="secondary" className="w-full" onClick={() => setConsentAbierto(true)}>
          Acumular sellos
        </Button>

        <Sheet abierta={consentAbierto} onCerrar={() => setConsentAbierto(false)} titulo="Acumular sellos">
          <div className="space-y-4">
            <p className="text-sm text-tinta-suave">
              Tu teléfono identifica tu tarjeta en este local. Solo se usa para los sellos.
            </p>
            <Input label="Teléfono" value={telefono} onChange={e => setTelefono(e.target.value)}
              placeholder="0991234567" type="tel" />
            <Input label="Nombre (opcional)" value={nombre} onChange={e => setNombre(e.target.value)}
              placeholder="María García" />
            <p className="text-xs text-tinta-suave">
              Al continuar, aceptas guardar tu teléfono para el programa de sellos.
            </p>
            <Button variante="primary" className="w-full" onClick={handleRegistrar} cargando={pending}>
              Registrarme
            </Button>
          </div>
        </Sheet>
      </div>
    )
  }

  const llenos = Math.min(totalSellos, TOTAL_SELLOS)

  return (
    <div className="rounded-control border border-sello/30 bg-sello/5 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <p className="font-medium text-tinta text-sm">Mis sellos</p>
        <p className="tabular text-sm font-semibold text-sello">{llenos} de {TOTAL_SELLOS}</p>
      </div>

      {/* Círculos de sellos */}
      <div className="flex gap-2 flex-wrap">
        {Array.from({ length: TOTAL_SELLOS }).map((_, i) => (
          <div
            key={i}
            className={`w-8 h-8 rounded-full border-2 flex items-center justify-center text-sm transition-all ${
              i < llenos
                ? 'border-sello bg-sello text-white'
                : 'border-borde/40 bg-papel text-transparent'
            }`}
          >
            ✓
          </div>
        ))}
      </div>

      {llenos >= TOTAL_SELLOS && (
        <p className="text-xs font-semibold text-sello">🎉 ¡Tarjeta completa! Muéstrala en caja para tu premio.</p>
      )}

      <button
        onClick={() => setWalletAbierto(true)}
        className="text-xs text-tinta-suave underline"
      >
        Agregar a mi Wallet
      </button>

      <Sheet abierta={walletAbierto} onCerrar={() => setWalletAbierto(false)} titulo="Wallet">
        <div className="text-center py-8 space-y-3">
          <p className="text-4xl">💳</p>
          <p className="font-semibold text-tinta">Simulado en la demo</p>
          <p className="text-sm text-tinta-suave">
            En el piloto real, tus sellos se guardarán automáticamente en Apple Wallet o Google Wallet.
          </p>
        </div>
      </Sheet>
    </div>
  )
}
