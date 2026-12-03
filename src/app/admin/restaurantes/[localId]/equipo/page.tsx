import { notFound } from 'next/navigation'
import { getMiembrosAdmin, getLocalAdminPorId } from '@/server/dal/admin'
import { invitarMiembro, cambiarRol, removerMiembro } from '@/features/admin/actions/equipo'
import { act } from '@/features/admin/lib/act'

const ROLES = ['admin', 'cajero', 'cocina', 'mesero']

export default async function EquipoPage({ params }: { params: Promise<{ localId: string }> }) {
  const { localId } = await params
  const [local, miembros] = await Promise.all([
    getLocalAdminPorId(localId),
    getMiembrosAdmin(localId),
  ])
  if (!local) notFound()

  const invitarAction = invitarMiembro.bind(null, localId)

  return (
    <div className="max-w-xl space-y-8">
      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-admin-suave uppercase tracking-wider">
          Miembros ({miembros.length})
        </h2>
        {miembros.length === 0 && (
          <p className="text-sm text-admin-suave">Sin miembros aún.</p>
        )}
        {miembros.map(m => {
          async function changeRol(fd: FormData) {
            'use server'
            const rol = fd.get('rol') as string
            await cambiarRol(m.id, localId, rol)
          }
          async function quitar() {
            'use server'
            await removerMiembro(m.id, localId)
          }
          return (
            <div key={m.id} className="flex items-center gap-3 bg-admin-tarjeta border border-white/8 rounded-xl px-4 py-3">
              <div className="flex-1 min-w-0">
                <p className="text-sm text-admin-texto truncate">{m.email ?? m.userId}</p>
                {m.nombre && <p className="text-xs text-admin-suave">{m.nombre}</p>}
              </div>

              <form action={changeRol} className="flex items-center gap-2">
                <select
                  name="rol"
                  defaultValue={m.rol}
                  className="bg-admin-fondo border border-white/10 rounded-lg px-2 py-1 text-xs text-admin-texto"
                >
                  {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
                <button type="submit" className="text-xs text-admin-morado-claro hover:underline">
                  Cambiar
                </button>
              </form>

              <form action={quitar}>
                <button type="submit" className="text-xs text-admin-rojo hover:underline">
                  Quitar
                </button>
              </form>
            </div>
          )
        })}
      </div>

      <div className="border-t border-white/8 pt-6 space-y-4">
        <h2 className="text-sm font-semibold text-admin-suave uppercase tracking-wider">Invitar miembro</h2>
        <form action={act(invitarAction)} className="space-y-4">
          <Field label="Email">
            <input name="email" type="email" required placeholder="correo@ejemplo.com" className={input} />
          </Field>
          <Field label="Rol">
            <select name="rol" defaultValue="cajero" className={input}>
              {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </Field>
          <button type="submit" className={btnPrimary}>Enviar invitación</button>
        </form>
      </div>
    </div>
  )
}

const input     = 'w-full bg-admin-tarjeta border border-white/10 rounded-lg px-3 py-2.5 text-sm text-admin-texto placeholder:text-admin-suave focus:outline-none focus:border-admin-morado'
const btnPrimary = 'w-full py-2.5 bg-admin-morado hover:bg-admin-morado/80 text-white font-semibold text-sm rounded-xl transition-colors'

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs text-admin-suave">{label}</label>
      {children}
    </div>
  )
}
