import 'server-only'
import { crearClienteServidor } from '@/lib/supabase/server'
import type { Database } from '@/lib/supabase/types'

type LocalRow = Database['public']['Tables']['locales']['Row']
type MiembroRow = Database['public']['Tables']['miembros']['Row']

export interface LocalPublico {
  id: string
  slug: string
  nombre: string
  colorPrimario: string
  colorAcento: string
  logoUrl: string | null
  portadaUrl: string | null
  modoCobro: 'paga_antes' | 'cuenta_abierta'
  ivaBps: number
  abierto: boolean
  esDemo: boolean
}

export async function getLocalPorSlug(slug: string): Promise<LocalPublico | null> {
  const supabase = await crearClienteServidor()
  const { data, error } = await supabase
    .from('locales')
    .select('id, slug, nombre, color_primario, color_acento, logo_url, portada_url, modo_cobro, iva_bps, abierto, es_demo')
    .eq('slug', slug)
    .eq('abierto', true)
    .returns<Pick<LocalRow, 'id'|'slug'|'nombre'|'color_primario'|'color_acento'|'logo_url'|'portada_url'|'modo_cobro'|'iva_bps'|'abierto'|'es_demo'>[]>()
    .single()

  if (error || !data) return null

  return {
    id:            data.id,
    slug:          data.slug,
    nombre:        data.nombre,
    colorPrimario: data.color_primario,
    colorAcento:   data.color_acento,
    logoUrl:       data.logo_url,
    portadaUrl:    data.portada_url,
    modoCobro:     data.modo_cobro,
    ivaBps:        data.iva_bps,
    abierto:       data.abierto,
    esDemo:        data.es_demo,
  }
}

export async function getRolMiembro(localId: string): Promise<MiembroRow['rol'] | null> {
  const supabase = await crearClienteServidor()
  const { data } = await supabase
    .from('miembros')
    .select('rol')
    .eq('local_id', localId)
    .returns<Pick<MiembroRow, 'rol'>[]>()
    .single()
  return data?.rol ?? null
}
