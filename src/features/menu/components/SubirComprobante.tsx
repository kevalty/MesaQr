'use client'
import { useRef, useState, useTransition } from 'react'
import { Sheet } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { centavosADisplay } from '@/lib/dinero'
import { subirComprobante } from '../actions/transferencia'
import { mostrarToast } from '@/components/ui/toast'

interface SubirComprobanteProps {
  abierta: boolean
  onCerrar: () => void
  onSubido: () => void
  pedidoId: string
  localId: string
  pagoId: string
  codigoCorto: string
  totalCentavos: number
  whatsappNumero?: string | null
  banco?: string | null
  numeroCuenta?: string | null
  nombreCuenta?: string | null
}

export function SubirComprobante({
  abierta, onCerrar, onSubido,
  pedidoId, localId, pagoId, codigoCorto, totalCentavos, whatsappNumero,
  banco, numeroCuenta, nombreCuenta,
}: SubirComprobanteProps) {
  const inputRef   = useRef<HTMLInputElement>(null)
  const [preview,   setPreview]      = useState<string | null>(null)
  const [archivo,   setArchivo]      = useState<File | null>(null)
  const [copiado,   setCopiado]      = useState(false)
  const [errorMsg,  setErrorMsg]     = useState<string | null>(null)
  const [pending, startTransition]   = useTransition()

  function handleArchivo(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (!f) return
    setArchivo(f)
    setPreview(URL.createObjectURL(f))
  }

  function handleEjemplo() {
    // Genera un "comprobante" como PNG en canvas — claramente marcado EJEMPLO
    const canvas  = document.createElement('canvas')
    canvas.width  = 480; canvas.height = 320
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#f8f4ee'
    ctx.fillRect(0, 0, 480, 320)
    ctx.strokeStyle = '#e0c090'; ctx.lineWidth = 4
    ctx.strokeRect(8, 8, 464, 304)
    ctx.fillStyle = '#c0392b'; ctx.font = 'bold 48px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('EJEMPLO', 240, 70)
    ctx.fillStyle = '#555'; ctx.font = '20px sans-serif'
    ctx.fillText('Este comprobante es de demostración', 240, 110)
    ctx.fillText(`Pedido: ${codigoCorto}`, 240, 150)
    ctx.fillText(`Monto: ${centavosADisplay(totalCentavos)}`, 240, 185)
    ctx.fillText(new Date().toLocaleString('es-EC'), 240, 220)
    ctx.fillStyle = '#c0392b'; ctx.font = 'bold 22px sans-serif'
    ctx.fillText('NO ES UN COMPROBANTE REAL', 240, 265)

    canvas.toBlob(blob => {
      if (!blob) return
      const file = new File([blob], 'ejemplo.png', { type: 'image/png' })
      setArchivo(file)
      setPreview(URL.createObjectURL(blob))
    }, 'image/png')
  }

  function handleCopiar() {
    navigator.clipboard.writeText(numeroCuenta ?? '').then(() => {
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2000)
    })
  }

  function handleSubir() {
    if (!archivo) return
    setErrorMsg(null)
    startTransition(async () => {
      const fd = new FormData()
      fd.append('pedidoId', pedidoId)
      fd.append('localId',  localId)
      fd.append('pagoId',   pagoId)
      fd.append('archivo',  archivo)
      const r = await subirComprobante(fd)
      if (!r.ok) {
        const msg = r.error === 'comprobante_duplicado'
          ? 'Esta imagen ya se usó en otro pedido'
          : 'Error al subir. Intenta con otra imagen.'
        setErrorMsg(msg)
        return
      }
      mostrarToast('Comprobante enviado', 'exito')
      onSubido()
    })
  }

  return (
    <Sheet abierta={abierta} onCerrar={onCerrar} titulo="Pagar por transferencia">
      {/* Datos bancarios */}
      <div className="bg-superficie rounded-control p-4 mb-5 space-y-1 border border-borde/50">
        <p className="text-xs text-tinta-suave font-medium uppercase tracking-wide">Transferir a</p>
        {banco ? (
          <p className="font-semibold text-tinta">{banco}</p>
        ) : null}
        {numeroCuenta ? (
          <div className="flex items-center justify-between pt-1">
            <p className="tabular font-mono text-lg font-bold text-tinta">{numeroCuenta}</p>
            <button
              onClick={handleCopiar}
              className="text-xs text-sello font-medium px-2 py-1 rounded border border-sello/30 hover:bg-sello/5"
            >
              {copiado ? '¡Copiado!' : 'Copiar'}
            </button>
          </div>
        ) : null}
        {nombreCuenta ? (
          <p className="text-xs text-tinta-suave">Titular: {nombreCuenta}</p>
        ) : null}
        {!banco && !numeroCuenta && (
          <p className="text-sm text-tinta-suave">Consulta los datos bancarios con el restaurante.</p>
        )}
        <p className="tabular font-semibold text-tinta pt-1">
          Monto: {centavosADisplay(totalCentavos)}
        </p>
      </div>

      {/* Upload */}
      <p className="text-sm font-medium text-tinta mb-3">Sube tu comprobante</p>

      {preview ? (
        <div className="mb-4">
          <img src={preview} alt="Vista previa" className="w-full rounded-control object-contain max-h-56 border border-borde/40" />
          <button
            onClick={() => { setPreview(null); setArchivo(null); if (inputRef.current) inputRef.current.value = '' }}
            className="mt-2 text-xs text-atraso"
          >
            Cambiar imagen
          </button>
        </div>
      ) : (
        <div className="mb-4 space-y-2">
          <button
            onClick={() => inputRef.current?.click()}
            className="w-full border-2 border-dashed border-borde rounded-control py-8 text-tinta-suave text-sm hover:border-sello/50 hover:text-sello transition-colors"
          >
            Tomar foto o elegir de galería
          </button>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={handleArchivo}
          />
          <button
            onClick={handleEjemplo}
            className="w-full text-xs text-tinta-suave underline py-1"
          >
            Usar comprobante de ejemplo (demo)
          </button>
        </div>
      )}

      <Button
        variante="primary"
        className="w-full mb-3"
        tamaño="lg"
        onClick={handleSubir}
        disabled={!archivo}
        cargando={pending}
      >
        Enviar comprobante
      </Button>
      {errorMsg && (
        <p className="text-sm text-atraso text-center mb-3">{errorMsg}</p>
      )}

      {whatsappNumero && (
        <a
          href={`https://wa.me/${whatsappNumero}?text=${encodeURIComponent(`Comprobante pedido ${codigoCorto}`)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="block text-center text-sm text-tinta-suave underline"
        >
          Enviar por WhatsApp
        </a>
      )}
    </Sheet>
  )
}
