import { connection } from 'next/server'
import { redirect } from 'next/navigation'
import { crearClienteServidor } from '@/lib/supabase/server'
import { Suspense } from 'react'
import type { ReactNode } from 'react'

interface Props { children: ReactNode }

async function AuthGuard({ children }: Props) {
  await connection()
  const supabase = await crearClienteServidor()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')
  return <>{children}</>
}

export default function LayoutEquipo({ children }: Props) {
  return (
    <Suspense>
      <AuthGuard>{children}</AuthGuard>
    </Suspense>
  )
}
