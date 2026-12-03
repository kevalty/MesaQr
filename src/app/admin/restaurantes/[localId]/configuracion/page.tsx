import { notFound } from 'next/navigation'
import { getLocalAdminPorId } from '@/server/dal/admin'
import { updateLocalConfig, uploadImagen } from '@/features/admin/actions/local'
import { ImageUpload } from '@/features/admin/components/ImageUpload'
import { act } from '@/features/admin/lib/act'

export default async function ConfiguracionPage({ params }: { params: Promise<{ localId: string }> }) {
  const { localId } = await params
  const local = await getLocalAdminPorId(localId)
  if (!local) notFound()

  const updateAction = updateLocalConfig.bind(null, localId)
  const logoAction    = uploadImagen.bind(null, localId, 'logos')
  const portadaAction = uploadImagen.bind(null, localId, 'portadas')

  return (
    <div className="max-w-xl space-y-8">
      <form action={act(updateAction)} className="space-y-5">
        <h2 className="text-sm font-semibold text-admin-suave uppercase tracking-wider">General</h2>

        <Field label="Nombre">
          <input name="nombre" required defaultValue={local.nombre} className={input} />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Color primario">
            <input name="color_primario" type="color" defaultValue={local.colorPrimario}
              className="h-10 w-full rounded-lg cursor-pointer border border-white/10 bg-transparent" />
          </Field>
          <Field label="Color acento">
            <input name="color_acento" type="color" defaultValue={local.colorAcento}
              className="h-10 w-full rounded-lg cursor-pointer border border-white/10 bg-transparent" />
          </Field>
        </div>
        <Field label="WhatsApp (número + código país)">
          <input name="whatsapp_numero" type="tel" placeholder="+593991234567"
            defaultValue={local.whatsappNumero ?? ''} className={input} />
        </Field>
        <div className="flex gap-6">
          <label className="flex items-center gap-2 text-sm text-admin-suave cursor-pointer">
            <input type="checkbox" name="abierto" defaultChecked={local.abierto} className="rounded" />
            Abierto
          </label>
          <label className="flex items-center gap-2 text-sm text-admin-suave cursor-pointer">
            <input type="checkbox" name="es_demo" defaultChecked={local.esDemo} className="rounded" />
            Demo
          </label>
        </div>

        <button type="submit" className={btnPrimary}>Guardar cambios</button>
      </form>

      <div className="border-t border-white/8 pt-6 space-y-5">
        <h2 className="text-sm font-semibold text-admin-suave uppercase tracking-wider">Imágenes</h2>
        <Field label="Logo">
          <ImageUpload accion={logoAction} label="logo" actualUrl={local.logoUrl} />
        </Field>
        <Field label="Portada">
          <ImageUpload accion={portadaAction} label="portada" actualUrl={local.portadaUrl} />
        </Field>
      </div>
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
