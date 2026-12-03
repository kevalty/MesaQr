'use client'
import { useState, useTransition } from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { validarIdentificacion, type TipoId } from '@/lib/identificacion'
import { guardarDatosFactura } from '../actions/factura'
import { mostrarToast } from '@/components/ui/toast'

interface FormFacturaProps {
  pagoId: string
  onGuardado: (codigoQr: string) => void
}

const TIPOS: { id: TipoId; label: string }[] = [
  { id: 'cedula',    label: 'Cédula' },
  { id: 'ruc',       label: 'RUC' },
  { id: 'pasaporte', label: 'Pasaporte' },
]

export function FormFactura({ pagoId, onGuardado }: FormFacturaProps) {
  const [tipo,       setTipo]       = useState<TipoId>('cedula')
  const [numero,     setNumero]     = useState('')
  const [razon,      setRazon]      = useState('')
  const [correo,     setCorreo]     = useState('')
  const [direccion,  setDireccion]  = useState('')
  const [advertencia, setAdvertencia] = useState('')
  const [pending, startTransition]  = useTransition()

  function handleNumeroChange(val: string) {
    setNumero(val)
    if (val.length >= 5) {
      const r = validarIdentificacion(tipo, val)
      setAdvertencia(r.advertencia ?? '')
    } else {
      setAdvertencia('')
    }
  }

  function handleTipoChange(t: TipoId) {
    setTipo(t)
    setNumero('')
    setAdvertencia('')
  }

  function handleGuardar() {
    if (!numero.trim() || !razon.trim()) {
      mostrarToast('Número y razón social son requeridos', 'error')
      return
    }
    startTransition(async () => {
      const r = await guardarDatosFactura({ pagoId, tipoId: tipo, numeroId: numero, razonSocial: razon, correo, direccion })
      if (!r.ok) { mostrarToast(r.error, 'error'); return }
      mostrarToast('Datos de factura guardados', 'exito')
      onGuardado(r.codigoQr)
    })
  }

  return (
    <div className="space-y-4">
      {/* Tipo */}
      <div>
        <p className="text-sm font-medium text-tinta mb-2">Tipo de identificación</p>
        <div className="flex gap-2">
          {TIPOS.map(t => (
            <button
              key={t.id}
              onClick={() => handleTipoChange(t.id)}
              className={`flex-1 py-2 rounded-control border text-sm font-medium transition-colors ${
                tipo === t.id ? 'border-sello bg-sello/5 text-sello' : 'border-borde text-tinta-suave'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <Input
        label="Número de identificación"
        value={numero}
        onChange={e => handleNumeroChange(e.target.value)}
        placeholder={tipo === 'cedula' ? '1234567890' : tipo === 'ruc' ? '1234567890001' : 'AB123456'}
        hint={advertencia || undefined}
      />

      <Input
        label="Razón social"
        value={razon}
        onChange={e => setRazon(e.target.value)}
        placeholder="María García / Empresa S.A."
      />

      <Input
        label="Correo electrónico (opcional)"
        value={correo}
        onChange={e => setCorreo(e.target.value)}
        placeholder="correo@ejemplo.com"
        type="email"
      />

      <Input
        label="Dirección (opcional)"
        value={direccion}
        onChange={e => setDireccion(e.target.value)}
        placeholder="Calles y ciudad"
      />

      <Button variante="primary" className="w-full" onClick={handleGuardar} cargando={pending}>
        Guardar datos de factura
      </Button>
    </div>
  )
}
