'use client'

import { cn } from '@/lib/cn'
import type { InputHTMLAttributes } from 'react'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  error?: string
  hint?: string
}

export function Input({ label, error, hint, id, className, ...props }: InputProps) {
  const inputId = id ?? label.toLowerCase().replace(/\s+/g, '-')
  const errorId = error ? `${inputId}-error` : undefined
  const hintId  = hint  ? `${inputId}-hint`  : undefined
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined

  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={inputId}
        className="text-sm font-medium text-tinta"
      >
        {label}
        {props.required && <span className="text-atraso ml-1" aria-hidden="true">*</span>}
      </label>

      <input
        {...props}
        id={inputId}
        aria-invalid={!!error}
        aria-describedby={describedBy}
        className={cn(
          'w-full rounded-control border bg-superficie px-4 py-3 text-base text-tinta',
          'placeholder:text-tinta-suave/60',
          'transition-colors duration-150',
          'focus-visible:outline-2 focus-visible:outline-sello focus-visible:outline-offset-0',
          error
            ? 'border-atraso focus-visible:outline-atraso'
            : 'border-borde focus-visible:border-sello',
          'disabled:opacity-40 disabled:cursor-not-allowed',
          className,
        )}
      />

      {hint && !error && (
        <p id={hintId} className="text-xs text-tinta-suave">{hint}</p>
      )}
      {error && (
        <p id={errorId} className="text-xs text-atraso" role="alert">{error}</p>
      )}
    </div>
  )
}
