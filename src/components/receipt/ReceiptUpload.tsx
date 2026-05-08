'use client'

import { useState, useRef } from 'react'
import { Upload, Camera, CheckCircle, Loader } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { formatCurrency } from '@/lib/utils'

interface ReceiptUploadProps {
  onParsed: (data: {
    receiptId: string
    extracted: {
      merchant: string | null
      amount: number | null
      currency: string | null
      date: string | null
      category: string | null
      tag: string
      isTaxDeductible: boolean | null
      confidence: Record<string, number>
    }
  }) => void
}

type UploadState = 'idle' | 'uploading' | 'done' | 'error'

export function ReceiptUpload({ onParsed }: ReceiptUploadProps) {
  const [state, setState] = useState<UploadState>('idle')
  const [preview, setPreview] = useState<string | null>(null)
  const [extracted, setExtracted] = useState<{
    merchant: string | null
    amount: number | null
    currency: string | null
    date: string | null
    category: string | null
    tag: string
    isTaxDeductible: boolean | null
    confidence: Record<string, number>
  } | null>(null)
  const [error, setError] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)

  async function handleFile(file: File) {
    if (!file) return

    // Create preview
    const reader = new FileReader()
    reader.onload = (e) => setPreview(e.target?.result as string)
    reader.readAsDataURL(file)

    setState('uploading')
    setError('')

    try {
      // Convert to base64
      const base64 = await new Promise<string>((resolve, reject) => {
        const r = new FileReader()
        r.onload = (e) => {
          const result = e.target?.result as string
          // Strip data URL prefix
          resolve(result.split(',')[1])
        }
        r.onerror = reject
        r.readAsDataURL(file)
      })

      const res = await fetch('/api/receipt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64,
          mimeType: file.type,
          fileName: file.name,
        }),
      })

      if (!res.ok) throw new Error('Failed to process')

      const data = await res.json()
      setExtracted(data.extracted)
      setState('done')
      onParsed(data)
    } catch {
      setState('error')
      setError('Failed to process receipt. Please try again.')
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (file && file.type.startsWith('image/')) {
      handleFile(file)
    }
  }

  function confidenceColor(score: number) {
    if (score >= 0.8) return 'text-emerald-600'
    if (score >= 0.6) return 'text-amber-600'
    return 'text-red-500'
  }

  return (
    <div className="px-4 py-4 space-y-4">
      {/* Upload area */}
      <div
        onDrop={handleDrop}
        onDragOver={(e) => e.preventDefault()}
        className="border-2 border-dashed border-gray-200 rounded-2xl p-6 text-center hover:border-[#0F3460] transition-colors"
      >
        {preview ? (
          <div className="space-y-3">
            <img
              src={preview}
              alt="Receipt"
              className="max-h-48 mx-auto rounded-xl object-contain shadow-md"
            />
            {state === 'uploading' && (
              <div className="flex items-center justify-center gap-2 text-gray-500">
                <Loader size={18} className="animate-spin" />
                <span className="text-sm">Extracting data...</span>
              </div>
            )}
            {state === 'done' && (
              <div className="flex items-center justify-center gap-2 text-emerald-600">
                <CheckCircle size={18} />
                <span className="text-sm font-medium">Extracted successfully</span>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="w-14 h-14 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto">
              <Upload size={24} className="text-gray-400" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-700">Upload a receipt</p>
              <p className="text-xs text-gray-400 mt-1">PNG, JPG, or HEIC up to 10MB</p>
            </div>
            <div className="flex gap-2 justify-center">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  if (fileInput.current) {
                    fileInput.current.accept = 'image/*'
                    fileInput.current.capture = 'environment'
                    fileInput.current.click()
                  }
                }}
              >
                <Camera size={16} />
                Camera
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  if (fileInput.current) {
                    fileInput.current.accept = 'image/*'
                    fileInput.current.removeAttribute('capture')
                    fileInput.current.click()
                  }
                }}
              >
                <Upload size={16} />
                Upload
              </Button>
            </div>
          </div>
        )}
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) handleFile(file)
          }}
        />
      </div>

      {/* Extracted fields */}
      {extracted && (
        <div className="bg-gray-50 rounded-2xl p-4 space-y-3">
          <h3 className="text-sm font-semibold text-gray-700">Extracted Information</h3>
          <div className="space-y-2">
            {[
              { label: 'Merchant', value: extracted.merchant, confidence: extracted.confidence.merchant },
              {
                label: 'Amount',
                value: extracted.amount ? formatCurrency(extracted.amount, extracted.currency || 'USD') : null,
                confidence: extracted.confidence.amount,
              },
              { label: 'Date', value: extracted.date, confidence: extracted.confidence.date },
              { label: 'Category', value: extracted.category, confidence: extracted.confidence.category },
            ].map(({ label, value, confidence }) => (
              <div key={label} className="flex items-center justify-between">
                <span className="text-xs text-gray-500 w-20">{label}</span>
                <div className="flex items-center gap-2 flex-1 justify-end">
                  <span className="text-sm font-medium text-gray-800">
                    {value || <span className="text-gray-400 italic">Not found</span>}
                  </span>
                  {confidence !== undefined && (
                    <span className={`text-xs ${confidenceColor(confidence)}`}>
                      {Math.round(confidence * 100)}%
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-2 pt-2 border-t border-gray-200">
            <Badge variant={extracted.tag === 'business' ? 'business' : extracted.tag === 'personal' ? 'personal' : 'review'}>
              {extracted.tag === 'needs_review' ? 'Needs Review' : extracted.tag}
            </Badge>
            {extracted.isTaxDeductible && (
              <Badge variant="success">Tax Deductible</Badge>
            )}
          </div>
        </div>
      )}

      {error && (
        <p className="text-sm text-red-500 text-center">{error}</p>
      )}

      {/* Demo hint */}
      {state === 'idle' && (
        <div className="text-center">
          <p className="text-xs text-gray-400">
            No API key? The app will simulate extraction with demo data.
          </p>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="mt-1"
            onClick={() => {
              // Simulate upload with a fake receipt
              setState('uploading')
              setPreview('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMjAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iI2Y5ZjlmOSIgc3Ryb2tlPSIjZGRkIi8+PHRleHQgeD0iMTAwIiB5PSIxNTAiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtc2l6ZT0iMTQiIGZpbGw9IiM5OTkiPlNhbXBsZSBSZWNlaXB0PC90ZXh0Pjwvc3ZnPg==')
              setTimeout(async () => {
                const res = await fetch('/api/receipt', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ imageBase64: 'demo', mimeType: 'image/jpeg' }),
                })
                const data = await res.json()
                setExtracted(data.extracted)
                setState('done')
                onParsed(data)
              }, 1500)
            }}
          >
            Try with demo receipt
          </Button>
        </div>
      )}
    </div>
  )
}
