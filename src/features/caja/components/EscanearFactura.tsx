'use client'
import { useState, useTransition } from 'react'
import { Sheet } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { getDatosFacturaPorCodigo, marcarFacturado } from '@/features/equipo/actions/pedido'
import { mostrarToast } from '@/components/ui/toast'

interface EscanearFacturaProps {
  abierta: boolean
  onCerrar: () => void
}

type DatosFactura = {
  tipo_id: string; numero_id: string; razon_social: string
  correo: string | null; direccion: string | null
  facturado_en: string | null; codigo_qr: string
}

export function EscanearFactura({ abierta, onCerrar }: EscanearFacturaProps) {
  const [codigo,  setCodigo]  = useState('')
  const [datos,   setDatos]   = useState<DatosFactura | null>(null)
  const [errorMsg, setErrorMsg] = useState('')
  const [pending, startTransition] = useTransition()

  function handleBuscar() {
    if (!codigo.trim()) return
    startTransition(async () => {
      setErrorMsg('')
      const r = await getDatosFacturaPorCodigo(codigo.trim())
      if (!r.ok) { setErrorMsg('Código no encontrado'); return }
      setDatos(r.datos)
    })
  }

  function handleCopiar(valor: string) {
    navigator.clipboard.writeText(valor).then(() => mostrarToast('Copiado', 'exito'))
  }

  function handleCopiarTodo() {
    if (!datos) return
    const texto = [
      `Tipo: ${datos.tipo_id.toUpperCase()}`,
      `Número: ${datos.numero_id}`,
      `Razón social: ${datos.razon_social}`,
      datos.correo    ? `Correo: ${datos.correo}`    : '',
      datos.direccion ? `Dirección: ${datos.direccion}` : '',
    ].filter(Boolean).join('\n')
    navigator.clipboard.writeText(texto).then(() => mostrarToast('Datos copiados', 'exito'))
  }

  function handleMarcarFacturado() {
    if (!datos) return
    const d = datos
    startTransition(async () => {
      const r = await marcarFacturado(d.codigo_qr)
      if (!r.ok) { mostrarToast(r.error, 'error'); return }
      setDatos({ ...d, facturado_en: new Date().toISOString() })
      mostrarToast('Marcado como facturado', 'exito')
    })
  }

  function handleCerrar() {
    setCodigo(''); setDatos(null); setErrorMsg('')
    onCerrar()
  }

  return (
    <Sheet abierta={abierta} onCerrar={handleCerrar} titulo="Datos de factura">
      {!datos ? (
        <div className="space-y-4">
          <Input
            label="Código de factura del cliente"
            value={codigo}
            onChange={e => setCodigo(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') handleBuscar() }}
            placeholder="a1b2c3d4e5f6…"
            error={errorMsg || undefined}
          />
          <Button variante="primary" className="w-full" onClick={handleBuscar} cargando={pending}>
            Buscar
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Campos */}
          {[
            { label: 'Tipo',         valor: datos.tipo_id.toUpperCase() },
            { label: 'Número',       valor: datos.numero_id },
            { label: 'Razón social', valor: datos.razon_social },
            { label: 'Correo',       valor: datos.correo },
            { label: 'Dirección',    valor: datos.direccion },
          ].map(({ label, valor }) => valor ? (
            <div key={label} className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-tinta-suave">{label}</p>
                <p className="text-sm font-medium text-tinta">{valor}</p>
              </div>
              <button
                onClick={() => handleCopiar(valor)}
                className="text-xs text-sello shrink-0 mt-1"
              >
                Copiar
              </button>
            </div>
          ) : null)}

          <div className="flex gap-2 pt-2">
            <Button variante="secondary" className="flex-1" onClick={handleCopiarTodo}>
              Copiar todo
            </Button>
            {!datos.facturado_en ? (
              <Button variante="primary" className="flex-1" onClick={handleMarcarFacturado} cargando={pending}>
                Marcar facturado
              </Button>
            ) : (
              <span className="flex-1 text-center text-xs text-tinta-suave self-center">✓ Facturado</span>
            )}
          </div>

          <button onClick={() => { setDatos(null); setCodigo('') }} className="text-xs text-tinta-suave w-full">
            Buscar otro
          </button>
        </div>
      )}
    </Sheet>
  )
}
