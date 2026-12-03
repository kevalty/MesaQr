'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const TABS = [
  { key: '',               label: 'Resumen'       },
  { key: '/configuracion', label: 'Configuración' },
  { key: '/pagos',         label: 'Pagos'         },
  { key: '/menu',          label: 'Menú'          },
  { key: '/mesas',         label: 'Mesas / QR'    },
  { key: '/equipo',        label: 'Equipo'        },
  { key: '/sellos',        label: 'Sellos'        },
]

export function LocalNav({ localId }: { localId: string }) {
  const pathname  = usePathname()
  const base      = `/admin/restaurantes/${localId}`

  return (
    <nav className="flex gap-1 overflow-x-auto pb-px">
      {TABS.map(tab => {
        const href    = base + tab.key
        const activo  = tab.key === '' ? pathname === base : pathname.startsWith(href)
        return (
          <Link
            key={tab.key}
            href={href}
            className={`whitespace-nowrap px-4 py-2 text-sm rounded-t-lg transition-colors ${
              activo
                ? 'bg-admin-tarjeta text-admin-texto font-semibold'
                : 'text-admin-suave hover:text-admin-texto hover:bg-white/4'
            }`}
          >
            {tab.label}
          </Link>
        )
      })}
    </nav>
  )
}
