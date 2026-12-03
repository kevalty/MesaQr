interface MetricCardProps {
  titulo: string
  valor: string | number
  subtitulo?: string
  color?: 'morado' | 'verde' | 'amarillo'
}

export function MetricCard({ titulo, valor, subtitulo, color = 'morado' }: MetricCardProps) {
  const accent = {
    morado: 'text-admin-morado-claro',
    verde: 'text-admin-verde',
    amarillo: 'text-admin-amarillo',
  }[color]

  return (
    <div className="bg-admin-tarjeta border border-white/8 rounded-xl p-5 flex flex-col gap-1">
      <p className="text-xs text-admin-suave uppercase tracking-wider">{titulo}</p>
      <p className={`text-3xl font-bold font-display leading-none ${accent}`}>{valor}</p>
      {subtitulo && <p className="text-xs text-admin-suave mt-1">{subtitulo}</p>}
    </div>
  )
}
