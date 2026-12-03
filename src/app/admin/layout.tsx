import { connection } from 'next/server'
import { redirect } from 'next/navigation'
import { esSuperAdmin } from '@/server/dal/admin'
import { AdminSidebar } from '@/features/admin/components/AdminSidebar'
import { Suspense } from 'react'
import type { ReactNode } from 'react'

async function AuthGuard({ children }: { children: ReactNode }) {
  await connection()
  if (!(await esSuperAdmin())) redirect('/login')
  return <>{children}</>
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense>
      <AuthGuard>
        <div className="flex min-h-dvh bg-admin-fondo text-admin-texto">
          <AdminSidebar />
          <main className="flex-1 overflow-auto lg:min-h-dvh pt-14 lg:pt-0">
            {children}
          </main>
        </div>
      </AuthGuard>
    </Suspense>
  )
}
