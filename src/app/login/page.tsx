'use client'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { getClienteNavegador } from '@/lib/supabase/browser'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { MARCA } from '@/config/marca'

export default function PaginaLogin() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [pending, startTransition] = useTransition()

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    startTransition(async () => {
      try {
        const supabase = getClienteNavegador()
        const { error: err } = await supabase.auth.signInWithPassword({ email, password })
        if (err) { setError(err.message); return }
        router.push('/admin')
        router.refresh()
      } catch (e) {
        setError(String(e))
      }
    })
  }

  return (
    <main className="min-h-dvh flex items-center justify-center bg-papel px-4">
      <div className="w-full max-w-sm">
        <h1 className="font-display text-2xl font-bold text-tinta text-center mb-2">
          {MARCA.nombre}
        </h1>
        <p className="text-sm text-tinta-suave text-center mb-8">Acceso del equipo</p>

        <form onSubmit={handleSubmit} className="space-y-4 bg-superficie rounded-hoja p-6 shadow-flotante">
          <Input
            label="Correo electrónico"
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            autoComplete="email"
            required
          />
          <Input
            label="Contraseña"
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
          {error && <p role="alert" className="text-sm text-atraso">{error}</p>}
          <Button variante="primary" className="w-full" tamaño="lg" cargando={pending} type="submit">
            Ingresar
          </Button>
        </form>
      </div>
    </main>
  )
}
