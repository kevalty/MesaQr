import { getLocalAdminPorId, getMetricasHoy } from '@/server/dal/admin'
import { MetricCard } from '@/features/admin/components/MetricCard'
import { centavosADisplay } from '@/lib/dinero'
import { notFound } from 'next/navigation'

export default async function LocalResumenPage({ params }: { params: Promise<{ localId: string }> }) {
  const { localId } = await params
  const [local, metricas] = await Promise.all([
    getLocalAdminPorId(localId),
    getMetricasHoy(localId),
  ])
  if (!local) notFound()

  return (
    <div className="max-w-3xl space-y-8">
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <MetricCard
          titulo="Pedidos hoy"
          valor={metricas.pedidosHoy}
          subtitulo="excluye anulados"
          color="morado"
        />
        <MetricCard
          titulo="Ingresos hoy"
          valor={centavosADisplay(metricas.ingresosHoyCentavos)}
          subtitulo="pagos confirmados"
          color="verde"
        />
        <MetricCard
          titulo="Estado"
          valor={local.abierto ? 'Abierto' : 'Cerrado'}
          color={local.abierto ? 'verde' : 'amarillo'}
        />
      </div>

      <div className="bg-admin-tarjeta border border-white/8 rounded-xl p-5 space-y-3">
        <h2 className="text-sm font-semibold text-admin-texto">Configuración rápida</h2>
        <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
          <Detail label="Modo cobro"   value={local.modoCobro} />
          <Detail label="IVA"          value={`${local.ivaBps / 100}%`} />
          <Detail label="Métodos pago" value={local.metodosPago.join(', ') || '—'} />
          <Detail label="WhatsApp"     value={local.whatsappNumero ?? '—'} />
          <Detail label="Sellos meta"  value={`${local.sellosMeta} visitas`} />
          <Detail label="Premio"       value={local.premioDescripcion} />
        </div>
      </div>
    </div>
  )
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span className="text-admin-suave">{label}: </span>
      <span className="text-admin-texto">{value}</span>
    </div>
  )
}
