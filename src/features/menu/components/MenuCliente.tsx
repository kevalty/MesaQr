'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { WifiOff } from 'lucide-react'
import { useSesion } from '../hooks/useSesion'
import { useCarrito } from '../hooks/useCarrito'
import { ProductoCard } from './ProductoCard'
import { FichaProducto } from './FichaProducto'
import { CarritoBar } from './CarritoBar'
import { CarritoSheet } from './CarritoSheet'
import { ConfirmarPedido } from './ConfirmarPedido'
import { SkeletonProducto } from '@/components/ui/skeleton'
import { EmptyState } from '@/components/ui/empty-state'
import type { CategoriaDTO, ProductoDTO } from '@/server/dal/menu'
import type { LocalPublico } from '@/server/dal/locales'

interface MenuClienteProps {
  local: LocalPublico
  categorias: CategoriaDTO[]
  token: string
}

export function MenuCliente({ local, categorias, token }: MenuClienteProps) {
  const router = useRouter()
  const sesion = useSesion(local.slug, token)
  const carrito = useCarrito(local.slug, token)

  const [productoAbierto, setProductoAbierto] = useState<ProductoDTO | null>(null)
  const [carritoAbierto, setCarritoAbierto] = useState(false)
  const [confirmarAbierto, setConfirmarAbierto] = useState(false)

  const masPedidos = categorias.flatMap(c => c.productos).filter(p => p.masPedido && p.disponible)

  if (sesion.error) {
    return (
      <EmptyState
        icono={WifiOff}
        titulo="Mesa no disponible"
        descripcion="Este enlace ya no es válido o el local está cerrado."
      />
    )
  }

  return (
    <>
      {/* Cabecera */}
      <header className="sticky top-0 z-10 bg-superficie/95 backdrop-blur-sm border-b border-borde/40 px-4 py-3">
        <div className="flex items-center gap-3">
          {local.logoUrl && (
            <Image src={local.logoUrl} alt="" width={32} height={32} className="rounded-full object-cover" />
          )}
          <div>
            <h1 className="font-display font-bold text-tinta leading-none">{local.nombre}</h1>
            {sesion.mesaTipo === 'mostrador'
              ? <p className="text-xs text-tinta-suave">Mostrador · Para llevar</p>
              : sesion.mesaNumero
                ? <p className="text-xs text-tinta-suave">Mesa {sesion.mesaNumero}</p>
                : null
            }
          </div>
        </div>
      </header>

      <main className="pb-28">
        {/* Más pedidos */}
        {masPedidos.length > 0 && (
          <section className="px-4 pt-4 pb-2">
            <h2 className="font-display font-semibold text-tinta mb-3">Lo más pedido</h2>
            <div className="space-y-2">
              {masPedidos.slice(0, 4).map(p => (
                <ProductoCard key={p.id} producto={p} onClick={() => setProductoAbierto(p)} />
              ))}
            </div>
          </section>
        )}

        {/* Categorías */}
        {categorias.map(cat => (
          <section key={cat.id} id={`cat-${cat.id}`} className="px-4 pt-5 pb-2">
            <h2 className="font-display font-semibold text-tinta mb-3">{cat.nombre}</h2>
            <div className="space-y-2">
              {cat.productos.map(p => (
                <ProductoCard key={p.id} producto={p} onClick={() => setProductoAbierto(p)} />
              ))}
            </div>
          </section>
        ))}

        {categorias.length === 0 && !sesion.cargando && (
          <div className="px-4 pt-8 space-y-2">
            {[...Array(4)].map((_, i) => <SkeletonProducto key={i} />)}
          </div>
        )}
      </main>

      {/* Sheets */}
      <FichaProducto
        producto={productoAbierto}
        onCerrar={() => setProductoAbierto(null)}
        onAgregar={item => { carrito.agregarItem(item); setProductoAbierto(null) }}
      />

      <CarritoSheet
        abierta={carritoAbierto}
        onCerrar={() => setCarritoAbierto(false)}
        items={carrito.items}
        total={carrito.total}
        onCambiarCantidad={carrito.cambiarCantidad}
        onConfirmar={() => { setCarritoAbierto(false); setConfirmarAbierto(true) }}
      />

      {sesion.sesionId && (
        <ConfirmarPedido
          abierta={confirmarAbierto}
          onCerrar={() => setConfirmarAbierto(false)}
          items={carrito.items}
          total={carrito.total}
          sesionId={sesion.sesionId}
          localId={sesion.localId ?? local.id}
          metodosHabilitados={local.metodosPago}
          onPedidoCreado={(pedidoId, pagoId, necesitaFactura) => {
            carrito.limpiar()
            setConfirmarAbierto(false)
            const params = new URLSearchParams()
            if (pagoId)         params.set('pago', pagoId)
            if (necesitaFactura) params.set('factura', '1')
            const qs = params.toString()
            router.push(`/m/${local.slug}/${token}/estado/${pedidoId}${qs ? `?${qs}` : ''}`)
          }}
        />
      )}

      {/* Carrito flotante */}
      <CarritoBar
        cantidad={carrito.cantidad}
        total={carrito.total}
        onClick={() => {
          if (!sesion.sesionId && !sesion.cargando) return
          setCarritoAbierto(true)
        }}
      />
    </>
  )
}
