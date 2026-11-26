import 'server-only'
import { createClient } from '@supabase/supabase-js'
import type { Database } from './types'

// Cliente de servicio: solo para seed, reset de demo y cálculo de sha256
// NUNCA exponer en rutas del cliente
export function getClienteAdmin() {
  return createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!,
    { auth: { persistSession: false } }
  )
}
