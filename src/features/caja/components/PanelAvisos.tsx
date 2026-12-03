'use client'
import { useTransition } from 'react'
import { useAvisosRealtime } from '../hooks/useAvisosRealtime'
import { atenderAviso } from '@/features/equipo/actions/pedido'
import { mostrarToast } from '@/components/ui/toast'

const labelTipo = {
  llamar_mesero: 'Llamar mesero',
  pedir_cuenta:  'Pedir cuenta',
  otro:          'Aviso',
}

interface PanelAvisosProps {
  localId: string
}

export function PanelAvisos({ localId }: PanelAvisosProps) {
  const { avisos, recargar } = useAvisosRealtime(localId)
  const [pending, startTransition] = useTransition()

  if (avisos.length === 0) return null

  function handleAtender(avisoId: string) {
    startTransition(async () => {
      const r = await atenderAviso(avisoId)
      if (!r.ok) { mostrarToast(r.error, 'error'); return }
      recargar()
    })
  }

  return (
    <div className="border-b border-borde/40 bg-aviso/5 px-4 py-3 space-y-2">
      <p className="text-xs font-semibold text-aviso uppercase tracking-wide">
        Avisos ({avisos.length})
      </p>
      {avisos.map(a => (
        <div key={a.id} className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-tinta">{labelTipo[a.tipo]}</p>
            <p className="text-xs text-tinta-suave">
              {a.mesaNumero ? `Mesa ${a.mesaNumero} · ` : ''}
              {new Date(a.creado_en).toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' })}
            </p>
          </div>
          <button
            onClick={() => handleAtender(a.id)}
            disabled={pending}
            className="text-xs font-medium text-sello border border-sello/30 px-3 py-1.5 rounded-control hover:bg-sello/5 disabled:opacity-50"
          >
            Atendido
          </button>
        </div>
      ))}
    </div>
  )
}
