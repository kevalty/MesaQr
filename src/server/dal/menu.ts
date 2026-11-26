import 'server-only'
import { crearClienteServidor } from '@/lib/supabase/server'

// Tipos de la forma cruda que devuelve el join anidado
interface ModRaw { id: string; nombre: string; extra_centavos: number; disponible: boolean }
interface GrupoRaw { id: string; nombre: string; min: number; max: number; obligatorio: boolean; modificadores: ModRaw[] }
interface ProductoRaw {
  id: string; nombre: string; descripcion: string | null
  precio_centavos: number; foto_url: string | null
  etiquetas: string[]; disponible: boolean; mas_pedido: boolean; orden: number
  grupos_modificadores: GrupoRaw[]
}
interface CatRaw { id: string; nombre: string; orden: number; productos: ProductoRaw[] }

export interface ModificadorDTO { id: string; nombre: string; extraCentavos: number; disponible: boolean }
export interface GrupoModificadoresDTO { id: string; nombre: string; min: number; max: number; obligatorio: boolean; modificadores: ModificadorDTO[] }
export interface ProductoDTO { id: string; nombre: string; descripcion: string | null; precioCentavos: number; fotoUrl: string | null; etiquetas: string[]; disponible: boolean; masPedido: boolean; grupos: GrupoModificadoresDTO[] }
export interface CategoriaDTO { id: string; nombre: string; orden: number; productos: ProductoDTO[] }

export async function getMenuLocal(localId: string): Promise<CategoriaDTO[]> {
  const supabase = await crearClienteServidor()

  const { data: cats, error } = await supabase
    .from('categorias')
    .select(`
      id, nombre, orden,
      productos (
        id, nombre, descripcion, precio_centavos, foto_url, etiquetas, disponible, mas_pedido, orden,
        grupos_modificadores (
          id, nombre, min, max, obligatorio,
          modificadores ( id, nombre, extra_centavos, disponible )
        )
      )
    `)
    .eq('local_id', localId)
    .order('orden')
    .returns<CatRaw[]>()

  if (error || !cats) return []

  return cats.map(cat => ({
    id:     cat.id,
    nombre: cat.nombre,
    orden:  cat.orden,
    productos: cat.productos
      .sort((a, b) => a.orden - b.orden)
      .map(p => ({
        id:             p.id,
        nombre:         p.nombre,
        descripcion:    p.descripcion,
        precioCentavos: p.precio_centavos,
        fotoUrl:        p.foto_url,
        etiquetas:      p.etiquetas ?? [],
        disponible:     p.disponible,
        masPedido:      p.mas_pedido,
        grupos: p.grupos_modificadores.map(g => ({
          id:          g.id,
          nombre:      g.nombre,
          min:         g.min,
          max:         g.max,
          obligatorio: g.obligatorio,
          modificadores: g.modificadores
            .filter(m => m.disponible)
            .map(m => ({
              id:            m.id,
              nombre:        m.nombre,
              extraCentavos: m.extra_centavos,
              disponible:    m.disponible,
            })),
        })),
      })),
  }))
}
