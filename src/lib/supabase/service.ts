import 'server-only'
import { createClient } from '@supabase/supabase-js'
import type { Database } from './types'

export function crearClienteServicio() {
  const url    = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const secret = process.env.SUPABASE_SECRET_KEY!
  return createClient<Database>(url, secret, { auth: { persistSession: false } })
}
