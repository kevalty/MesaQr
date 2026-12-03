import 'server-only'
import { crearClienteServicio } from '@/lib/supabase/service'
import { crearClienteServidor } from '@/lib/supabase/server'

export interface LocalAdmin {
  id: string; slug: string; nombre: string
  colorPrimario: string; colorAcento: string
  logoUrl: string | null; portadaUrl: string | null
  modoCobro: string; ivaBps: number; topeConsumidorFinal: number
  abierto: boolean; esDemo: boolean; whatsappNumero: string | null
  metodosPago: string[]; sellosMeta: number; premioDescripcion: string
  numeroCuenta: string | null; nombreCuenta: string | null; banco: string | null
  creadoEn: string
}

export interface MesaAdmin {
  id: string; numero: number; tipo: 'mesa' | 'mostrador'
  urlToken: string | null; activa: boolean; creadoEn: string
}

export interface MiembroAdmin {
  id: string; userId: string; rol: string; creadoEn: string
  email: string | null; nombre: string | null
}

export interface CategoriaAdmin {
  id: string; nombre: string; orden: number
  productos: ProductoAdmin[]
}

export interface ProductoAdmin {
  id: string; nombre: string; descripcion: string | null
  precioCentavos: number; fotoUrl: string | null
  disponible: boolean; masPedido: boolean; orden: number
  etiquetas: string[]
  grupos: GrupoAdmin[]
}

export interface GrupoAdmin {
  id: string; nombre: string; min: number; max: number; obligatorio: boolean
  modificadores: ModificadorAdmin[]
}

export interface ModificadorAdmin {
  id: string; nombre: string; extraCentavos: number; disponible: boolean
}

export interface MetricasHoy {
  pedidosHoy: number
  ingresosHoyCentavos: number
}

export interface SuperAdmin {
  userId: string; creadoEn: string; email: string | null
}

// ── Verificar si el usuario actual es super admin ──────────────
export async function esSuperAdmin(): Promise<boolean> {
  const supabase = await crearClienteServidor()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return false
  const service = crearClienteServicio()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data } = await (service.from('super_admins') as any).select('user_id').eq('user_id', user.id).single()
  return !!data
}

// ── Listar todos los locales ───────────────────────────────────
export async function getLocalesAdmin(): Promise<LocalAdmin[]> {
  const service = crearClienteServicio()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (service.from('locales') as any).select(`
    id, slug, nombre, color_primario, color_acento, logo_url, portada_url,
    modo_cobro, iva_bps, tope_consumidor_final, abierto, es_demo, whatsapp_numero,
    metodos_pago, sellos_meta, premio_descripcion,
    numero_cuenta, nombre_cuenta, banco, creado_en
  `).order('creado_en', { ascending: false }) as { data: any[] | null, error: unknown }  // eslint-disable-line @typescript-eslint/no-explicit-any
  if (error || !data) return []
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return data.map((r: any) => ({
    id: r.id, slug: r.slug, nombre: r.nombre,
    colorPrimario: r.color_primario, colorAcento: r.color_acento,
    logoUrl: r.logo_url, portadaUrl: r.portada_url,
    modoCobro: r.modo_cobro, ivaBps: r.iva_bps,
    topeConsumidorFinal: r.tope_consumidor_final,
    abierto: r.abierto, esDemo: r.es_demo,
    whatsappNumero: r.whatsapp_numero,
    metodosPago:        (r.metodos_pago        as string[]) ?? ['efectivo','tarjeta','transferencia'],
    sellosMeta:         (r.sellos_meta         as number)   ?? 10,
    premioDescripcion:  (r.premio_descripcion  as string)   ?? 'Bebida gratis',
    numeroCuenta:       (r.numero_cuenta       as string|null) ?? null,
    nombreCuenta:       (r.nombre_cuenta       as string|null) ?? null,
    banco:              (r.banco               as string|null) ?? null,
    creadoEn:           r.creado_en,
  }))
}

// ── Obtener local por id (admin) ───────────────────────────────
export async function getLocalAdminPorId(id: string): Promise<LocalAdmin | null> {
  const service = crearClienteServicio()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (service.from('locales') as any).select(`
    id, slug, nombre, color_primario, color_acento, logo_url, portada_url,
    modo_cobro, iva_bps, tope_consumidor_final, abierto, es_demo, whatsapp_numero,
    metodos_pago, sellos_meta, premio_descripcion,
    numero_cuenta, nombre_cuenta, banco, creado_en
  `).eq('id', id).single() as { data: any | null, error: unknown }  // eslint-disable-line @typescript-eslint/no-explicit-any
  if (error || !data) return null
  return {
    id: data.id, slug: data.slug, nombre: data.nombre,
    colorPrimario: data.color_primario, colorAcento: data.color_acento,
    logoUrl: data.logo_url, portadaUrl: data.portada_url,
    modoCobro: data.modo_cobro, ivaBps: data.iva_bps,
    topeConsumidorFinal: data.tope_consumidor_final,
    abierto: data.abierto, esDemo: data.es_demo,
    whatsappNumero: data.whatsapp_numero,
    metodosPago:       (data.metodos_pago       as string[])   ?? ['efectivo','tarjeta','transferencia'],
    sellosMeta:        (data.sellos_meta        as number)     ?? 10,
    premioDescripcion: (data.premio_descripcion as string)     ?? 'Bebida gratis',
    numeroCuenta:      (data.numero_cuenta      as string|null) ?? null,
    nombreCuenta:      (data.nombre_cuenta      as string|null) ?? null,
    banco:             (data.banco              as string|null) ?? null,
    creadoEn: data.creado_en,
  }
}

// ── Métricas del día ───────────────────────────────────────────
export async function getMetricasHoy(localId: string): Promise<MetricasHoy> {
  const service = crearClienteServicio()
  const hoy = new Date()
  hoy.setHours(0, 0, 0, 0)

  const { data: pedidos } = await service
    .from('pedidos')
    .select('id')
    .eq('local_id', localId)
    .neq('estado_pedido', 'anulado')
    .gte('creado_en', hoy.toISOString())

  const { data: pagos } = await service
    .from('pagos')
    .select('monto_centavos')
    .eq('local_id', localId)
    .eq('estado', 'pagado')
    .gte('creado_en', hoy.toISOString())

  return {
    pedidosHoy:          pedidos?.length ?? 0,
    ingresosHoyCentavos: pagos?.reduce((s, p) => s + (p.monto_centavos as number), 0) ?? 0,
  }
}

// ── Mesas ──────────────────────────────────────────────────────
export async function getMesasAdmin(localId: string): Promise<MesaAdmin[]> {
  const service = crearClienteServicio()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (service.from('mesas') as any)
    .select('id, numero, tipo, url_token, activa, creado_en')
    .eq('local_id', localId)
    .order('tipo')
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .order('numero') as { data: any[] | null, error: unknown }
  if (error || !data) return []
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return data.map((m: any) => ({
    id: m.id, numero: m.numero as number,
    tipo: (m.tipo as 'mesa' | 'mostrador') ?? 'mesa',
    urlToken:  (m.url_token as string|null) ?? null,
    activa:    m.activa,
    creadoEn:  m.creado_en,
  }))
}

// ── Equipo ─────────────────────────────────────────────────────
export async function getMiembrosAdmin(localId: string): Promise<MiembroAdmin[]> {
  const service = crearClienteServicio()
  const { data, error } = await service
    .from('miembros')
    .select('id, user_id, rol, creado_en')
    .eq('local_id', localId)
    .order('creado_en')
  if (error || !data) return []

  // Obtener emails de auth.users vía service role
  const { data: { users } } = await service.auth.admin.listUsers()
  const userMap = new Map(users.map(u => [u.id, { email: u.email ?? null, nombre: u.user_metadata?.nombre as string | null ?? null }]))

  return data.map(m => ({
    id: m.id, userId: m.user_id, rol: m.rol, creadoEn: m.creado_en,
    email:  userMap.get(m.user_id)?.email  ?? null,
    nombre: userMap.get(m.user_id)?.nombre ?? null,
  }))
}

// ── Menú completo (admin) ──────────────────────────────────────
export async function getMenuAdmin(localId: string): Promise<CategoriaAdmin[]> {
  const service = crearClienteServicio()
  const { data, error } = await service
    .from('categorias')
    .select(`
      id, nombre, orden,
      productos (
        id, nombre, descripcion, precio_centavos, foto_url,
        disponible, mas_pedido, orden, etiquetas,
        grupos_modificadores (
          id, nombre, min, max, obligatorio,
          modificadores ( id, nombre, extra_centavos, disponible )
        )
      )
    `)
    .eq('local_id', localId)
    .order('orden')

  if (error || !data) return []

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data as any[]).map((cat: any) => ({
    id: cat.id, nombre: cat.nombre, orden: cat.orden,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    productos: (cat.productos as any[]).sort((a: any, b: any) => a.orden - b.orden).map((p: any) => ({
      id: p.id, nombre: p.nombre, descripcion: p.descripcion,
      precioCentavos: p.precio_centavos, fotoUrl: p.foto_url,
      disponible: p.disponible, masPedido: p.mas_pedido, orden: p.orden,
      etiquetas: p.etiquetas ?? [],
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      grupos: (p.grupos_modificadores as any[]).map((g: any) => ({
        id: g.id, nombre: g.nombre, min: g.min, max: g.max, obligatorio: g.obligatorio,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        modificadores: (g.modificadores as any[]).map((m: any) => ({
          id: m.id, nombre: m.nombre, extraCentavos: m.extra_centavos, disponible: m.disponible,
        })),
      })),
    })),
  }))
}

// ── Super admins ───────────────────────────────────────────────
export async function getSuperAdmins(): Promise<SuperAdmin[]> {
  const service = crearClienteServicio()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (service.from('super_admins') as any).select('user_id, creado_en').order('creado_en') as { data: any[] | null, error: unknown }
  if (error || !data) return []
  const { data: { users } } = await service.auth.admin.listUsers()
  const emailMap = new Map(users.map(u => [u.id, u.email ?? null]))
  return data.map(r => ({
    userId: r.user_id, creadoEn: r.creado_en,
    email: emailMap.get(r.user_id) ?? null,
  }))
}
