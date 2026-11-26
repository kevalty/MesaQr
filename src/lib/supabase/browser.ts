'use client'

import { createBrowserClient } from '@supabase/ssr'
import type { Database } from './types'

// Singleton: una sola instancia por pestaña
let _cliente: ReturnType<typeof createBrowserClient<Database>> | null = null

export function getClienteNavegador() {
  if (!_cliente) {
    _cliente = createBrowserClient<Database>(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
    )
  }
  return _cliente
}
