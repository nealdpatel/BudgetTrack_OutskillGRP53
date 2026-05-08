'use client'

import { useState, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { AppShell } from '@/components/layout/AppShell'
import { TransactionForm } from '@/components/transactions/TransactionForm'
import { VoiceEntry } from '@/components/voice/VoiceEntry'
import { ReceiptUpload } from '@/components/receipt/ReceiptUpload'
import { Toggle } from '@/components/ui/Toggle'

type Mode = 'manual' | 'voice' | 'receipt'

interface ParsedData {
  amount?: number
  type?: string
  date?: string
  category?: string
  tag?: string
  note?: string
  voiceEntryId?: string
  receiptId?: string
  confidence?: Record<string, number>
}

function AddTransactionContent() {
  const searchParams = useSearchParams()
  const defaultMode = (searchParams.get('mode') as Mode) || 'manual'
  const [mode, setMode] = useState<Mode>(defaultMode)
  const [prefill, setPrefill] = useState<ParsedData | null>(null)

  function handleVoiceParsed(data: {
    voiceEntryId: string
    transcript: string
    parsed: {
      amount: number | null
      type: string | null
      date: string | null
      category: string | null
      tag: string
      note: string | null
      confidence: Record<string, number>
    }
  }) {
    setPrefill({
      amount: data.parsed.amount || undefined,
      type: data.parsed.type || undefined,
      date: data.parsed.date || undefined,
      category: data.parsed.category || undefined,
      tag: data.parsed.tag,
      note: data.parsed.note || undefined,
      voiceEntryId: data.voiceEntryId,
      confidence: data.parsed.confidence,
    })
    setMode('manual')
  }

  function handleReceiptParsed(data: {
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
  }) {
    setPrefill({
      amount: data.extracted.amount || undefined,
      type: 'expense',
      date: data.extracted.date || undefined,
      category: data.extracted.category || undefined,
      tag: data.extracted.tag,
      note: data.extracted.merchant || undefined,
      receiptId: data.receiptId,
      confidence: data.extracted.confidence,
    })
    setMode('manual')
  }

  return (
    <AppShell title="Add Transaction" showBack>
      <div className="pt-2">
        <div className="flex justify-center px-4 py-3">
          <Toggle
            options={[
              { value: 'manual', label: 'Manual' },
              { value: 'voice', label: '🎙️ Voice' },
              { value: 'receipt', label: '📸 Receipt' },
            ]}
            value={mode}
            onChange={(v) => {
              setMode(v as Mode)
              if (v !== 'manual') setPrefill(null)
            }}
          />
        </div>

        {prefill && mode === 'manual' && (
          <div className="mx-4 mb-3 bg-blue-50 border border-blue-200 rounded-xl px-3 py-2">
            <p className="text-xs text-blue-700 font-medium">
              ✨ AI filled in the fields below. Review and confirm before saving.
            </p>
          </div>
        )}

        {mode === 'manual' && <TransactionForm prefill={prefill || undefined} />}
        {mode === 'voice' && <VoiceEntry onParsed={handleVoiceParsed} />}
        {mode === 'receipt' && <ReceiptUpload onParsed={handleReceiptParsed} />}
      </div>
    </AppShell>
  )
}

export default function AddTransactionPage() {
  return (
    <Suspense fallback={<div className="flex justify-center py-20">Loading...</div>}>
      <AddTransactionContent />
    </Suspense>
  )
}
