import { InputHTMLAttributes, forwardRef } from 'react'
import { cn } from '@/lib/utils'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  hint?: string
  leftIcon?: React.ReactNode
  confidence?: number
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, leftIcon, confidence, className, ...props }, ref) => {
    const isLowConfidence = confidence !== undefined && confidence < 0.7

    return (
      <div className="flex flex-col gap-1">
        {label && (
          <label className="text-sm font-medium text-gray-700">
            {label}
          </label>
        )}
        <div className="relative">
          {leftIcon && (
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
              {leftIcon}
            </div>
          )}
          <input
            ref={ref}
            className={cn(
              'w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition-all',
              'placeholder:text-gray-400 focus:ring-2',
              error
                ? 'border-red-400 focus:border-red-400 focus:ring-red-100'
                : isLowConfidence
                ? 'border-amber-400 focus:border-amber-400 focus:ring-amber-100'
                : 'border-gray-200 focus:border-[#0F3460] focus:ring-blue-100',
              leftIcon && 'pl-10',
              className
            )}
            {...props}
          />
          {isLowConfidence && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2 text-amber-500 text-xs">
              ~{Math.round(confidence * 100)}%
            </div>
          )}
        </div>
        {error && <p className="text-xs text-red-500">{error}</p>}
        {hint && !error && <p className="text-xs text-gray-500">{hint}</p>}
      </div>
    )
  }
)

Input.displayName = 'Input'
