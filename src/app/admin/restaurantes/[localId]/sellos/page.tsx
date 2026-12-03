import { notFound } from 'next/navigation'
import { getLocalAdminPorId } from '@/server/dal/admin'
import { updateSellosConfig } from '@/features/admin/actions/local'
import { act } from '@/features/admin/lib/act'

export default async function SellosPage({ params }: { params: Promise<{ localId: string }> }) {
  const { localId } = await params
  const local = await getLocalAdminPorId(localId)
  if (!local) notFound()

  const updateAction = updateSellosConfig.bind(null, localId)

  return (
    <div className="max-w-md">
      <form action={act(updateAction)} className="space-y-5">
        <Field label="Visitas para ganar premio">
          <input name="sellos_meta" type="number" required min={2} max={50}
            defaultValue={local.sellosMeta} className={input} />
          <p className="text-xs text-admin-suave mt-1">
            El cliente recibe un sello por cada visita completada.
          </p>
        </Field>

        <Field label="Descripción del premio">
          <input name="premio_descripcion" required placeholder="Bebida gratis"
            defaultValue={local.premioDescripcion} className={input} />
        </Field>

        <button type="submit" className={btnPrimary}>Guardar sellos</button>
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
