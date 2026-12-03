import type { Metadata } from 'next'
import { Bricolage_Grotesque, Atkinson_Hyperlegible_Next } from 'next/font/google'
import { Toaster } from '@/components/ui/toast'
import './globals.css'

const bricolage = Bricolage_Grotesque({
  variable: '--font-bricolage',
  subsets: ['latin'],
  display: 'swap',
})

const atkinson = Atkinson_Hyperlegible_Next({
  variable: '--font-atkinson',
  subsets: ['latin'],
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'Fideliza Mesa',
  description: 'Pedido por QR, caja, cocina y sellos de fidelidad',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${bricolage.variable} ${atkinson.variable}`}>
      <body>{children}<Toaster /></body>
    </html>
  )
}
