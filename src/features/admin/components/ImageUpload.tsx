'use client'
import { useTransition, useRef, useState } from 'react'

interface ImageUploadProps {
  accion: (fd: FormData) => Promise<{ ok?: boolean; url?: string; error?: string }>
  label: string
  actualUrl?: string | null
}

export function ImageUpload({ accion, label, actualUrl }: ImageUploadProps) {
  const [preview, setPreview] = useState<string | null>(actualUrl ?? null)
  const [pending, startTransition] = useTransition()
  const inputRef = useRef<HTMLInputElement>(null)

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) setPreview(URL.createObjectURL(file))
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    startTransition(async () => {
      const result = await accion(fd)
      if (result.url) setPreview(result.url)
    })
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      {preview && (
        <img src={preview} alt={label} className="h-24 w-24 object-cover rounded-lg border border-white/10" />
      )}
      <div className="flex items-center gap-3">
        <input
          ref={inputRef}
          type="file"
          name="archivo"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleChange}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="px-3 py-1.5 text-sm bg-white/8 hover:bg-white/12 border border-white/10 rounded-lg text-admin-texto transition-colors"
        >
          Elegir archivo
        </button>
        <button
          type="submit"
          disabled={pending}
          className="px-3 py-1.5 text-sm bg-admin-morado hover:bg-admin-morado/80 disabled:opacity-40 rounded-lg text-white transition-colors"
        >
          {pending ? 'Subiendo…' : `Subir ${label}`}
        </button>
      </div>
    </form>
  )
}
