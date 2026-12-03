import { notFound } from 'next/navigation'
import { getLocalAdminPorId, getMenuAdmin } from '@/server/dal/admin'
import {
  crearCategoria, updateCategoria, deleteCategoria,
  crearProducto, updateProducto, toggleProductoDisponible, uploadFotoProducto,
  crearGrupoModificador, crearModificador, deleteModificador, deleteGrupoModificador,
} from '@/features/admin/actions/menu'
import { ImageUpload } from '@/features/admin/components/ImageUpload'
import { act } from '@/features/admin/lib/act'
import { centavosADisplay } from '@/lib/dinero'
import { ChevronDown } from 'lucide-react'

export default async function MenuPage({ params }: { params: Promise<{ localId: string }> }) {
  const { localId } = await params
  const [local, categorias] = await Promise.all([
    getLocalAdminPorId(localId),
    getMenuAdmin(localId),
  ])
  if (!local) notFound()

  return (
    <div className="max-w-2xl space-y-6">
      {/* Crear categoría */}
      <form action={act(crearCategoria.bind(null, localId))} className="flex gap-3">
        <input name="nombre" required placeholder="Nueva categoría" className={`${input} flex-1`} />
        <button type="submit" className="px-4 py-2 bg-admin-morado hover:bg-admin-morado/80 text-white text-sm font-semibold rounded-xl transition-colors">
          + Categoría
        </button>
      </form>

      {categorias.length === 0 && (
        <p className="text-sm text-admin-suave">Sin categorías. Crea la primera.</p>
      )}

      {categorias.map(cat => (
        <details key={cat.id} className="bg-admin-tarjeta border border-white/8 rounded-xl overflow-hidden" open>
          <summary className="flex items-center justify-between px-4 py-3 cursor-pointer select-none hover:bg-white/4 transition-colors list-none">
            <span className="font-semibold text-admin-texto">{cat.nombre}</span>
            <div className="flex items-center gap-3">
              <span className="text-xs text-admin-suave">{cat.productos.length} productos</span>
              <ChevronDown className="h-4 w-4 text-admin-suave" />
            </div>
          </summary>

          <div className="px-4 pb-4 space-y-4 border-t border-white/6">
            {/* Editar / eliminar categoría */}
            <div className="flex gap-2 pt-3">
              <form action={act(updateCategoria.bind(null, cat.id, localId))} className="flex gap-2 flex-1">
                <input name="nombre" required defaultValue={cat.nombre} className={`${input} flex-1 py-1.5 text-xs`} />
                <input name="orden" type="number" defaultValue={cat.orden} className={`${input} w-16 py-1.5 text-xs`} />
                <button type="submit" className="text-xs px-3 py-1.5 bg-white/8 hover:bg-white/12 rounded-lg text-admin-suave transition-colors">
                  Guardar
                </button>
              </form>
              <form action={act(deleteCategoria.bind(null, cat.id, localId))}>
                <button type="submit" className="text-xs px-3 py-1.5 hover:bg-admin-rojo/10 rounded-lg text-admin-rojo transition-colors">
                  Eliminar
                </button>
              </form>
            </div>

            {/* Productos */}
            {cat.productos.map(prod => (
              <details key={prod.id} className="bg-admin-fondo/40 border border-white/6 rounded-lg" open={false}>
                <summary className="flex items-center justify-between px-3 py-2 cursor-pointer select-none hover:bg-white/4 transition-colors list-none">
                  <div className="flex items-center gap-2 min-w-0">
                    {prod.fotoUrl && (
                      <img src={prod.fotoUrl} alt="" className="h-7 w-7 rounded object-cover shrink-0" />
                    )}
                    <span className="text-sm text-admin-texto truncate">{prod.nombre}</span>
                    {!prod.disponible && (
                      <span className="text-[10px] px-1.5 py-0.5 bg-admin-rojo/20 text-admin-rojo rounded">Off</span>
                    )}
                  </div>
                  <span className="text-sm text-admin-suave shrink-0 ml-2">
                    {centavosADisplay(prod.precioCentavos)}
                  </span>
                </summary>

                <div className="px-3 pb-3 space-y-3 border-t border-white/6 pt-3">
                  {/* Toggle disponible */}
                  <form action={act(toggleProductoDisponible.bind(null, prod.id, localId, !prod.disponible))}>
                    <button type="submit" className={`text-xs px-2 py-1 rounded transition-colors ${prod.disponible ? 'bg-admin-verde/10 text-admin-verde hover:bg-admin-verde/20' : 'bg-admin-rojo/10 text-admin-rojo hover:bg-admin-rojo/20'}`}>
                      {prod.disponible ? '✓ Disponible' : '✗ No disponible'}
                    </button>
                  </form>

                  {/* Editar producto */}
                  <form action={act(updateProducto.bind(null, prod.id, localId))} className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <input name="nombre" required defaultValue={prod.nombre} placeholder="Nombre" className={`${input} text-xs py-1.5`} />
                      <input name="precio_centavos" type="number" required min={0} step="0.01" defaultValue={(prod.precioCentavos / 100).toFixed(2)} placeholder="Precio ($)" className={`${input} text-xs py-1.5`} />
                    </div>
                    <input name="descripcion" defaultValue={prod.descripcion ?? ''} placeholder="Descripción (opcional)" className={`${input} w-full text-xs py-1.5`} />
                    <label className="flex items-center gap-1.5 text-xs text-admin-suave cursor-pointer">
                      <input type="checkbox" name="mas_pedido" defaultChecked={prod.masPedido} />
                      Más pedido
                    </label>
                    <button type="submit" className="text-xs px-3 py-1.5 bg-admin-morado/20 hover:bg-admin-morado/30 text-admin-morado-claro rounded-lg transition-colors">
                      Guardar producto
                    </button>
                  </form>

                  {/* Foto */}
                  <div>
                    <p className="text-xs text-admin-suave mb-1.5">Foto</p>
                    <ImageUpload accion={uploadFotoProducto.bind(null, prod.id, localId)} label="foto" actualUrl={prod.fotoUrl} />
                  </div>

                  {/* Grupos de modificadores */}
                  {prod.grupos.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs text-admin-suave">Modificadores</p>
                      {prod.grupos.map(grupo => (
                        <div key={grupo.id} className="border border-white/6 rounded-lg p-2 space-y-1.5">
                          <div className="flex items-center justify-between">
                            <p className="text-xs font-medium text-admin-texto">{grupo.nombre}</p>
                            <div className="flex items-center gap-2 text-[10px] text-admin-suave">
                              <span>min:{grupo.min} max:{grupo.max}</span>
                              <form action={act(deleteGrupoModificador.bind(null, grupo.id, localId))}>
                                <button type="submit" className="text-admin-rojo hover:underline">Eliminar grupo</button>
                              </form>
                            </div>
                          </div>
                          {grupo.modificadores.map(mod => (
                            <div key={mod.id} className="flex items-center justify-between text-xs text-admin-suave">
                              <span>{mod.nombre} {mod.extraCentavos > 0 && `+${centavosADisplay(mod.extraCentavos)}`}</span>
                              <form action={act(deleteModificador.bind(null, mod.id, localId))}>
                                <button type="submit" className="text-admin-rojo/60 hover:text-admin-rojo">×</button>
                              </form>
                            </div>
                          ))}
                          <form action={act(crearModificador.bind(null, grupo.id, localId))} className="flex gap-1.5 pt-1">
                            <input name="nombre" required placeholder="Opción" className={`${input} text-[11px] py-1 flex-1`} />
                            <input name="extra_centavos" type="number" defaultValue={0} min={0} className={`${input} text-[11px] py-1 w-20`} />
                            <button type="submit" className="text-[11px] px-2 py-1 bg-white/6 hover:bg-white/10 rounded text-admin-suave transition-colors">+</button>
                          </form>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Agregar grupo modificador */}
                  <form action={act(crearGrupoModificador.bind(null, prod.id, localId))} className="space-y-1.5 border-t border-white/6 pt-2">
                    <p className="text-[11px] text-admin-suave">Nuevo grupo de modificadores</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      <input name="nombre" required placeholder="Ej: Término de cocción" className={`${input} text-[11px] py-1`} />
                      <div className="flex gap-1">
                        <input name="min" type="number" defaultValue={0} min={0} placeholder="Min" className={`${input} text-[11px] py-1 w-14`} />
                        <input name="max" type="number" defaultValue={1} min={1} placeholder="Max" className={`${input} text-[11px] py-1 w-14`} />
                      </div>
                    </div>
                    <label className="flex items-center gap-1.5 text-[11px] text-admin-suave cursor-pointer">
                      <input type="checkbox" name="obligatorio" />
                      Obligatorio
                    </label>
                    <button type="submit" className="text-[11px] px-3 py-1 bg-white/6 hover:bg-white/10 rounded text-admin-suave transition-colors">
                      + Agregar grupo
                    </button>
                  </form>
                </div>
              </details>
            ))}

            {/* Crear producto */}
            <form action={act(crearProducto.bind(null, localId, cat.id))} className="space-y-2 border-t border-white/6 pt-3">
              <p className="text-xs text-admin-suave">Nuevo producto en {cat.nombre}</p>
              <div className="grid grid-cols-2 gap-2">
                <input name="nombre" required placeholder="Nombre del producto" className={`${input} text-xs py-1.5`} />
                <input name="precio_centavos" type="number" required min={0} defaultValue={0} placeholder="Precio (centavos)" className={`${input} text-xs py-1.5`} />
              </div>
              <input name="descripcion" placeholder="Descripción (opcional)" className={`${input} w-full text-xs py-1.5`} />
              <button type="submit" className="text-xs px-3 py-1.5 bg-admin-morado/20 hover:bg-admin-morado/30 text-admin-morado-claro rounded-lg transition-colors">
                + Agregar producto
              </button>
            </form>
          </div>
        </details>
      ))}
    </div>
  )
}

const input = 'bg-admin-fondo/60 border border-white/10 rounded-lg px-2.5 py-2 text-sm text-admin-texto placeholder:text-admin-suave/60 focus:outline-none focus:border-admin-morado'
