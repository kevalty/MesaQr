import { notFound } from 'next/navigation'
import { getMesasAdmin, getLocalAdminPorId } from '@/server/dal/admin'
import { MesaQR } from '@/features/admin/components/MesaQR'
import { AutoPrint } from './AutoPrint'

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? ''

export default async function ImprimirPage({ params }: { params: Promise<{ localId: string }> }) {
  const { localId } = await params
  const [local, mesas] = await Promise.all([
    getLocalAdminPorId(localId),
    getMesasAdmin(localId),
  ])
  if (!local) notFound()

  const activaConToken = mesas.filter(m => m.activa && m.urlToken)

  return (
    <>
      <AutoPrint />
      {/* Ocultar todo lo demás al imprimir */}
      <style>{`
        @media print {
          body > * { display: none !important; }
          #qr-print-grid { display: grid !important; }
        }
      `}</style>
      <div className="p-4 print:p-0">
        <div className="mb-4 flex items-center gap-4 print:hidden">
          <h1 className="text-xl font-bold text-admin-texto">{local.nombre} — QRs para imprimir</h1>
          <button
            onClick={() => window.print()}
            className="px-4 py-2 bg-admin-morado text-white text-sm rounded-lg"
          >
            Imprimir
          </button>
        </div>
        <div
          id="qr-print-grid"
          className="grid grid-cols-3 md:grid-cols-4 gap-4 print:grid print:grid-cols-4 print:gap-6"
        >
          {activaConToken.map(mesa => (
            <MesaQR
              key={mesa.id}
              url={`${APP_URL}/m/${local.slug}/${mesa.urlToken}`}
              label={mesa.tipo === 'mostrador' ? 'Mostrador' : `Mesa ${mesa.numero}`}
            />
          ))}
        </div>
      </div>
    </>
  )
}
