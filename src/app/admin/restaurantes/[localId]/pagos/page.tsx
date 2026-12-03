import { notFound } from 'next/navigation'
import { getLocalAdminPorId } from '@/server/dal/admin'
import { updatePagosConfig } from '@/features/admin/actions/local'
import { act } from '@/features/admin/lib/act'

const METODOS = [
  { key: 'efectivo',      label: 'Efectivo' },
  { key: 'tarjeta',       label: 'Tarjeta' },
  { key: 'transferencia', label: 'Transferencia' },
]

export default async function PagosPage({ params }: { params: Promise<{ localId: string }> }) {
  const { localId } = await params
  const local = await getLocalAdminPorId(localId)
  if (!local) notFound()

  const updateAction = updatePagosConfig.bind(null, localId)

  return (
    <div className="max-w-xl">
      <form action={act(updateAction)} className="space-y-5">
        <Field label="Modo de cobro">
          <select name="modo_cobro" defaultValue={local.modoCobro} className={input}>
            <option value="paga_antes">Paga antes (cerrada antes de preparar)</option>
            <option value="cuenta_abierta">Cuenta abierta (paga al final)</option>
          </select>
        </Field>

        <fieldset className="space-y-2">
          <legend className="text-xs font-medium text-admin-suave uppercase tracking-wider mb-1.5">
            Métodos de pago habilitados
          </legend>
          {METODOS.map(m => (
            <label key={m.key} className="flex items-center gap-3 text-sm text-admin-texto cursor-pointer">
              <input
                type="checkbox"
                name={m.key}
                value="on"
                defaultChecked={local.metodosPago.includes(m.key)}
                className="rounded"
              />
              {m.label}
            </label>
          ))}
        </fieldset>

        <Field label="IVA (puntos base · 1500 = 15%)">
          <input name="iva_bps" type="number" required min={0} max={3000}
            defaultValue={local.ivaBps} className={input} />
        </Field>

        <Field label="Tope consumidor final (centavos)">
          <input name="tope_consumidor_final" type="number" required min={0}
            defaultValue={local.topeConsumidorFinal < 10000 ? 500000 : local.topeConsumidorFinal} className={input} />
          <p className="text-xs text-admin-suave mt-1">
            Monto máximo sin datos de factura. Ecuador: $5.000 = 500000 centavos.
          </p>
        </Field>

        <div className="border-t border-white/8 pt-5 space-y-5">
          <p className="text-xs text-admin-suave uppercase tracking-wider font-medium">
            Datos para transferencia (opcionales)
          </p>
          <Field label="Banco">
            <input name="banco" placeholder="Banco Pichincha" defaultValue={local.banco ?? ''} className={input} />
          </Field>
          <Field label="Número de cuenta">
            <input name="numero_cuenta" placeholder="2200000000" defaultValue={local.numeroCuenta ?? ''} className={input} />
          </Field>
          <Field label="Nombre de cuenta">
            <input name="nombre_cuenta" placeholder="El Hornero S.A." defaultValue={local.nombreCuenta ?? ''} className={input} />
          </Field>
        </div>

        <button type="submit" className={btnPrimary}>Guardar pagos</button>
      </form>
    </div>
  )
}

const input     = 'w-full bg-admin-tarjeta border border-white/10 rounded-lg px-3 py-2.5 text-sm text-admin-texto placeholder:text-admin-suave focus:outline-none focus:border-admin-morado'
const btnPrimary = 'w-full py-2.5 bg-admin-morado hover:bg-admin-morado/80 text-white font-semibold text-sm rounded-xl transition-colors'

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-medium text-admin-suave uppercase tracking-wider">{label}</label>
      {children}
    </div>
  )
}
