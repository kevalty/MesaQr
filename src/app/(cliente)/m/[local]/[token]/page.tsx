import { getLocalPorSlug, getMenuLocal } from '@/server/dal'
import { notFound } from 'next/navigation'
import { MenuCliente } from '@/features/menu/components/MenuCliente'
import type { Metadata } from 'next'

interface Props {
  params: Promise<{ local: string; token: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { local: slug } = await params
  const local = await getLocalPorSlug(slug)
  return { title: local ? `Menú · ${local.nombre}` : 'Menú' }
}

export const instant = false

export default async function PaginaMenu({ params }: Props) {
  const { local: slug, token } = await params
  const local = await getLocalPorSlug(slug)
  if (!local) notFound()

  const categorias = await getMenuLocal(local.id)

  return <MenuCliente local={local} categorias={categorias} token={token} />
}
