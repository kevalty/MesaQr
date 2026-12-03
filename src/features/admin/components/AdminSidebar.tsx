'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { getClienteNavegador } from '@/lib/supabase/browser'
import { LayoutGrid, LogOut } from 'lucide-react'

const NAV = [
  { href: '/admin/restaurantes', label: 'Restaurantes', icon: LayoutGrid },
]

export function AdminSidebar() {
  const pathname = usePathname()

  async function salir() {
    await getClienteNavegador().auth.signOut()
    window.location.href = '/login'
  }

  return (
    <>
      {/* Sidebar desktop */}
      <aside className="hidden lg:flex flex-col w-56 min-h-dvh bg-admin-sidebar border-r border-white/6 shrink-0">
        <div className="px-5 py-6 border-b border-white/6">
          <span className="font-display font-bold text-admin-texto text-lg leading-none">Fideliza</span>
          <span className="font-display text-admin-morado-claro text-lg leading-none"> Mesa</span>
          <p className="text-xs text-admin-suave mt-0.5">Panel admin</p>
        </div>

        <nav className="flex-1 p-3 flex flex-col gap-1">
          {NAV.map(({ href, label, icon: Icon }) => {
            const activo = pathname.startsWith(href)
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                  activo
                    ? 'bg-admin-morado/20 text-admin-morado-claro font-medium'
                    : 'text-admin-suave hover:text-admin-texto hover:bg-white/4'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {label}
              </Link>
            )
          })}
        </nav>

        <div className="p-3 border-t border-white/6">
          <button
            onClick={salir}
            className="flex w-full items-center gap-3 px-3 py-2 rounded-lg text-sm text-admin-suave hover:text-admin-rojo hover:bg-admin-rojo/8 transition-colors"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            Salir
          </button>
        </div>
      </aside>

      {/* Top bar móvil */}
      <header className="lg:hidden fixed top-0 inset-x-0 z-20 bg-admin-sidebar border-b border-white/6 flex items-center gap-4 px-4 py-3">
        <span className="font-display font-bold text-admin-texto">Fideliza<span className="text-admin-morado-claro"> Mesa</span></span>
        <nav className="flex gap-2 ml-2 overflow-x-auto">
          {NAV.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className={`whitespace-nowrap text-sm px-3 py-1 rounded-full transition-colors ${
                pathname.startsWith(href)
                  ? 'bg-admin-morado/20 text-admin-morado-claro'
                  : 'text-admin-suave hover:text-admin-texto'
              }`}
            >
              {label}
            </Link>
          ))}
        </nav>
        <button onClick={salir} className="ml-auto text-admin-suave hover:text-admin-rojo">
          <LogOut className="h-4 w-4" />
        </button>
      </header>
    </>
  )
}
