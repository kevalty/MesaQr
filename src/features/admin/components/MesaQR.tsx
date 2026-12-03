'use client'
import QRCode from 'react-qr-code'

interface MesaQRProps {
  url: string
  label: string
  compact?: boolean
}

export function MesaQR({ url, label, compact = false }: MesaQRProps) {
  const size = compact ? 120 : 180

  return (
    <div className="flex flex-col items-center gap-2 bg-white p-4 rounded-xl print:shadow-none">
      <QRCode value={url} size={size} />
      <p className="text-xs font-semibold text-gray-800 text-center">{label}</p>
      <p className="text-[9px] text-gray-400 break-all text-center max-w-32">{url}</p>
    </div>
  )
}
