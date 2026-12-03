import { connection } from 'next/server'
import { Suspense } from 'react'
import Link from 'next/link'
import { Plus, Circle } from 'lucide-react'
import { getLocalesAdmin, getSuperAdmins } from '@/server/dal/admin'
import { addSuperAdmin, removeSuperAdmin } from '@/features/admin/actions/local'
import { act } from '@/features/admin/lib/act'

async function RestaurantesContent() {
  await connection()
  const [locales, superAdmins] = await Promise.all([getLocalesAdmin(), getSuperAdmins()])

  async function agregarForm(formData: FormData) {
    'use server'
    const email = (formData.get('email') as string ?? '').trim()
    await addSuperAdmin(email)
  }

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-10">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-display text-admin-texto">Restaurantes</h1>
          <p className="text-sm text-admin-suave mt-0.5">{locales.length} locales registrados</p>
        </div>
        <Link
          href="/admin/restaurantes/nuevo"
          className="flex items-center gap-2 px-4 py-2 bg-admin-morado hover:bg-admin-morado/80 text-white text-sm font-medium rounded-lg transition-colors"
        >
          <Plus className="h-4 w-4" /> Nuevo restaurante
        </Link>
      </div>

      {locales.length === 0 ? (
        <div className="text-center py-16 text-admin-suave text-sm">
          No hay restaurantes. Crea el primero.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {locales.map(local => (
            <Link
              key={local.id}
              href={`/admin/restaurantes/${local.id}`}
              className="group bg-admin-tarjeta border border-white/8 rounded-xl overflow-hidden hover:border-admin-morado/40 transition-colors"
            >
              <div
                className="h-20 relative"
                style={{ background: local.portadaUrl ? undefined : local.colorPrimario }}
              >
                {local.portadaUrl && (
                  <img src={local.portadaUrl} alt="" className="w-full h-full object-cover" />
                )}
                {local.logoUrl && (
                  <img
                    src={local.logoUrl}
                    alt={local.nombre}
                    className="absolute bottom-2 left-3 h-10 w-10 rounded-lg object-cover border-2 border-white/20 bg-white"
                  />
                )}
                {local.esDemo && (
                  <span className="absolute top-2 right-2 text-[10px] px-2 py-0.5 bg-black/50 rounded-full text-white">
                    Demo
                  </span>
                )}
              </div>
              <div className="p-4">
                <div className="flex items-center gap-2">
                  <h2 className="font-semibold text-admin-texto group-hover:text-admin-morado-claro transition-colors">
                    {local.nombre}
                  </h2>
                  <Circle
                    className={`h-2 w-2 fill-current shrink-0 ${local.abierto ? 'text-admin-verde' : 'text-admin-suave'}`}
                  />
                </div>
                <p className="text-xs text-admin-suave mt-0.5">/{local.slug}</p>
              </div>
            </Link>
          ))}
        </div>
      )}

      <section className="border-t border-white/8 pt-8">
        <h2 className="text-lg font-semibold text-admin-texto mb-4">Super admins</h2>
        <ul className="space-y-2 mb-4">
          {superAdmins.map(sa => (
            <li key={sa.userId} className="flex items-center justify-between bg-admin-tarjeta border border-white/8 rounded-lg px-4 py-3">
              <span className="text-sm text-admin-texto">{sa.email ?? sa.userId}</span>
              <form action={act(removeSuperAdmin.bind(null, sa.userId))}>
                <button type="submit" className="text-xs text-admin-rojo hover:underline">
                  Quitar
                </button>
              </form>
            </li>
          ))}
        </ul>
        <form action={agregarForm} className="flex gap-3">
          <input
            type="text"
            name="email"
            placeholder="email@ejemplo.com"
            className="flex-1 bg-admin-tarjeta border border-white/10 rounded-lg px-3 py-2 text-sm text-admin-texto placeholder:text-admin-suave focus:outline-none focus:border-admin-morado"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-admin-morado hover:bg-admin-morado/80 text-white text-sm font-medium rounded-lg transition-colors"
          >
            Agregar
          </button>
        </form>
      </section>
    </div>
  )
}

export default function RestaurantesPage() {
  return (
    <Suspense>
      <RestaurantesContent />
    </Suspense>
  )
}
