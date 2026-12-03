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
  whatsappNumero: string | null
  metodosPago: string[]
  sellosMeta: number
  premioDescripcion: string
  numeroCuenta: string | null
  nombreCuenta: string | null
  banco: string | null
}

const SELECT_LOCAL = `
  id, slug, nombre, color_primario, color_acento, logo_url, portada_url,
  modo_cobro, iva_bps, abierto, es_demo, whatsapp_numero,
  metodos_pago, sellos_meta, premio_descripcion,
  numero_cuenta, nombre_cuenta, banco
`

function mapLocal(data: Pick<LocalRow,
  'id'|'slug'|'nombre'|'color_primario'|'color_acento'|'logo_url'|'portada_url'|
  'modo_cobro'|'iva_bps'|'abierto'|'es_demo'|'whatsapp_numero'>
  & { metodos_pago?: string[]|null; sellos_meta?: number|null; premio_descripcion?: string|null;
      numero_cuenta?: string|null; nombre_cuenta?: string|null; banco?: string|null }
): LocalPublico {
  return {
    id: data.id, slug: data.slug, nombre: data.nombre,
    colorPrimario: data.color_primario, colorAcento: data.color_acento,
    logoUrl: data.logo_url, portadaUrl: data.portada_url,
    modoCobro: data.modo_cobro, ivaBps: data.iva_bps,
    abierto: data.abierto, esDemo: data.es_demo,
    whatsappNumero: data.whatsapp_numero,
    metodosPago:        data.metodos_pago        ?? ['efectivo', 'tarjeta', 'transferencia'],
    sellosMeta:         data.sellos_meta         ?? 10,
    premioDescripcion:  data.premio_descripcion  ?? 'Bebida gratis',
    numeroCuenta:       data.numero_cuenta       ?? null,
    nombreCuenta:       data.nombre_cuenta       ?? null,
    banco:              data.banco               ?? null,
  }
}

export async function getLocalPorId(id: string): Promise<LocalPublico | null> {
  const supabase = await crearClienteServidor()
  const { data, error } = await supabase
    .from('locales')
    .select(SELECT_LOCAL)
    .eq('id', id)
    .single()
  if (error || !data) return null
  return mapLocal(data as Parameters<typeof mapLocal>[0])
}

export async function getLocalPorSlug(slug: string): Promise<LocalPublico | null> {
  const supabase = await crearClienteServidor()
  const { data, error } = await supabase
    .from('locales')
    .select(SELECT_LOCAL)
    .eq('slug', slug)
    .eq('abierto', true)
    .single()
  if (error || !data) return null
  return mapLocal(data as Parameters<typeof mapLocal>[0])
}

export async function getMiMembership(): Promise<{ localId: string; rol: MiembroRow['rol'] } | null> {
  const supabase = await crearClienteServidor()
  const { data } = await supabase
    .from('miembros')
    .select('local_id, rol')
    .returns<Pick<MiembroRow, 'local_id' | 'rol'>[]>()
    .limit(1)
    .single()
  if (!data) return null
  return { localId: data.local_id, rol: data.rol }
}

export async function getMisMemberships(): Promise<{ localId: string; rol: MiembroRow['rol'] }[]> {
  const supabase = await crearClienteServidor()
  const { data } = await supabase
    .from('miembros')
    .select('local_id, rol')
    .returns<Pick<MiembroRow, 'local_id' | 'rol'>[]>()
  if (!data) return []
  return data.map(m => ({ localId: m.local_id, rol: m.rol }))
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
