'use client'
import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { crearLocal } from '@/features/admin/actions/local'

export default function NuevoRestaurantePage() {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    startTransition(async () => {
      const result = await crearLocal(fd)
      if ('localId' in result && result.localId) {
        router.push(`/admin/restaurantes/${result.localId}/configuracion`)
      }
    })
  }

  return (
    <div className="p-6 max-w-xl mx-auto">
      <div className="flex items-center gap-3 mb-8">
        <Link href="/admin/restaurantes" className="text-admin-suave hover:text-admin-texto">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-2xl font-bold font-display text-admin-texto">Nuevo restaurante</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <Field label="Nombre del local">
          <input name="nombre" required placeholder="El Hornero" className={input} />
        </Field>
        <Field label="Slug (URL)">
          <input name="slug" required placeholder="el-hornero" pattern="[a-z0-9\-]+" className={input} />
          <p className="text-xs text-admin-suave mt-1">Solo minúsculas, números y guiones</p>
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Color primario">
            <input name="color_primario" type="color" defaultValue="#A8261B" className="h-10 w-full rounded-lg cursor-pointer border border-white/10 bg-transparent" />
          </Field>
          <Field label="Color acento">
            <input name="color_acento" type="color" defaultValue="#F2B705" className="h-10 w-full rounded-lg cursor-pointer border border-white/10 bg-transparent" />
          </Field>
        </div>
        <Field label="Modo de cobro">
          <select name="modo_cobro" defaultValue="paga_antes" className={input}>
            <option value="paga_antes">Paga antes</option>
            <option value="cuenta_abierta">Cuenta abierta</option>
          </select>
        </Field>
        <Field label="IVA (puntos base, 1500 = 15%)">
          <input name="iva_bps" type="number" defaultValue={1500} min={0} max={3000} className={input} />
        </Field>
        <label className="flex items-center gap-3 text-sm text-admin-suave cursor-pointer">
          <input type="checkbox" name="es_demo" className="rounded" />
          Marcar como demo
        </label>

        <button
          type="submit"
          disabled={pending}
          className="w-full py-3 bg-admin-morado hover:bg-admin-morado/80 disabled:opacity-40 text-white font-semibold rounded-xl transition-colors"
        >
          {pending ? 'Creando…' : 'Crear restaurante'}
        </button>
      </form>
    </div>
  )
}

const input = 'w-full bg-admin-tarjeta border border-white/10 rounded-lg px-3 py-2.5 text-sm text-admin-texto placeholder:text-admin-suave focus:outline-none focus:border-admin-morado'

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-medium text-admin-suave uppercase tracking-wider">{label}</label>
      {children}
    </div>
  )
}
