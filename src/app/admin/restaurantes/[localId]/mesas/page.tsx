import Link from 'next/link'
import { Printer } from 'lucide-react'
import { notFound } from 'next/navigation'
import { getMesasAdmin, getLocalAdminPorId } from '@/server/dal/admin'
import { crearMesa, crearMostrador, toggleMesaActiva } from '@/features/admin/actions/mesas'
import { MesaQR } from '@/features/admin/components/MesaQR'
import { act } from '@/features/admin/lib/act'

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? ''

export default async function MesasPage({ params }: { params: Promise<{ localId: string }> }) {
  const { localId } = await params
  const [local, mesas] = await Promise.all([
    getLocalAdminPorId(localId),
    getMesasAdmin(localId),
  ])
  if (!local) notFound()

  const tieneMostrador = mesas.some(m => m.tipo === 'mostrador')
  const mesasOnly      = mesas.filter(m => m.tipo === 'mesa')
  const mostrador      = mesas.find(m => m.tipo === 'mostrador')

  const crearMesaAction     = crearMesa.bind(null, localId)
  const crearMostradorAction = crearMostrador.bind(null, localId)

  return (
    <div className="max-w-3xl space-y-8">
      {/* Acciones */}
      <div className="flex flex-wrap items-center gap-3">
        <form action={act(crearMesaAction)} className="flex items-center gap-2">
          <input
            name="numero"
            type="number"
            min={1}
            max={99}
            required
            placeholder="Nro."
            className="w-20 bg-admin-tarjeta border border-white/10 rounded-lg px-2.5 py-1.5 text-sm text-admin-texto placeholder:text-admin-suave focus:outline-none focus:border-admin-morado"
          />
          <button type="submit" className="px-3 py-1.5 bg-admin-morado hover:bg-admin-morado/80 text-white text-sm rounded-lg transition-colors">
            + Mesa
          </button>
        </form>

        {!tieneMostrador && (
          <form action={act(crearMostradorAction)}>
            <button type="submit" className="px-3 py-1.5 bg-admin-amarillo/20 hover:bg-admin-amarillo/30 text-admin-amarillo text-sm rounded-lg transition-colors">
              + Mostrador
            </button>
          </form>
        )}

        {mesas.length > 0 && (
          <Link
            href={`/admin/restaurantes/${localId}/mesas/imprimir`}
            className="ml-auto flex items-center gap-2 px-3 py-1.5 border border-white/10 hover:border-white/20 text-admin-suave hover:text-admin-texto text-sm rounded-lg transition-colors"
          >
            <Printer className="h-4 w-4" /> Imprimir QRs
          </Link>
        )}
      </div>

      {/* Mostrador */}
      {mostrador && (
        <div>
          <h2 className="text-xs font-semibold text-admin-suave uppercase tracking-wider mb-3">Mostrador</h2>
          <MesaRow
            mesa={mostrador}
            url={mostrador.urlToken ? `${APP_URL}/m/${local.slug}/${mostrador.urlToken}` : ''}
            localId={localId}
          />
        </div>
      )}

      {/* Mesas */}
      <div>
        <h2 className="text-xs font-semibold text-admin-suave uppercase tracking-wider mb-3">
          Mesas ({mesasOnly.length})
        </h2>
        {mesasOnly.length === 0 && (
          <p className="text-sm text-admin-suave">Sin mesas. Crea la primera arriba.</p>
        )}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {mesasOnly.map(mesa => (
            <MesaRow
              key={mesa.id}
              mesa={mesa}
              url={mesa.urlToken ? `${APP_URL}/m/${local.slug}/${mesa.urlToken}` : ''}
              localId={localId}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

type Mesa = Awaited<ReturnType<typeof getMesasAdmin>>[number]

function MesaRow({ mesa, url, localId }: { mesa: Mesa; url: string; localId: string }) {
  async function toggle() {
    'use server'
    await toggleMesaActiva(mesa.id, localId, !mesa.activa)
  }
  const label = mesa.tipo === 'mostrador' ? 'Mostrador' : `Mesa ${mesa.numero}`
  return (
    <div className={`bg-admin-tarjeta border rounded-xl p-4 flex flex-col items-center gap-3 transition-opacity ${mesa.activa ? 'border-white/8' : 'border-white/4 opacity-50'}`}>
      {url ? (
        <MesaQR url={url} label={label} compact />
      ) : (
        <div className="h-28 flex items-center justify-center text-xs text-admin-suave">Sin token</div>
      )}
      <div className="text-center">
        <p className="text-sm font-medium text-admin-texto">{label}</p>
        <form action={toggle} className="mt-1">
          <button type="submit" className={`text-xs hover:underline ${mesa.activa ? 'text-admin-suave' : 'text-admin-verde'}`}>
            {mesa.activa ? 'Desactivar' : 'Activar'}
          </button>
        </form>
      </div>
    </div>
  )
}
