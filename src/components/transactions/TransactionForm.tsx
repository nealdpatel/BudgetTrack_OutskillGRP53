'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { format } from 'date-fns'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Button } from '@/components/ui/Button'
import { Toggle } from '@/components/ui/Toggle'
import { Badge } from '@/components/ui/Badge'
import { DollarSign, Calendar, Tag, User, RefreshCw, FileText } from 'lucide-react'

interface Category {
  id: string
  name: string
  type: string
  icon: string
  color: string
}

interface Client {
  id: string
  name: string
}

interface Confidence {
  amount?: number
  type?: number
  date?: number
  category?: number
  tag?: number
}

interface TransactionFormProps {
  prefill?: {
    amount?: number
    type?: string
    date?: string
    category?: string
    tag?: string
    note?: string
    client?: string
    voiceEntryId?: string
    receiptId?: string
    confidence?: Confidence
  }
}

export function TransactionForm({ prefill }: TransactionFormProps) {
  const router = useRouter()
  const [type, setType] = useState<'income' | 'expense'>(
    (prefill?.type as 'income' | 'expense') || 'expense'
  )
  const [amount, setAmount] = useState(prefill?.amount?.toString() || '')
  const [date, setDate] = useState(prefill?.date || format(new Date(), 'yyyy-MM-dd'))
  const [categoryId, setCategoryId] = useState('')
  const [tag, setTag] = useState<'personal' | 'business' | 'needs_review'>(
    (prefill?.tag as 'personal' | 'business' | 'needs_review') || 'needs_review'
  )
  const [note, setNote] = useState(prefill?.note || '')
  const [clientId, setClientId] = useState('')
  const [isRecurring, setIsRecurring] = useState(false)
  const [recurrenceFrequency, setRecurrenceFrequency] = useState('monthly')
  const [isTaxDeductible, setIsTaxDeductible] = useState<boolean | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    async function load() {
      const [catRes, clientRes] = await Promise.all([
        fetch('/api/categories'),
        fetch('/api/clients'),
      ])
      const cats: Category[] = await catRes.json()
      const cls: Client[] = await clientRes.json()
      setCategories(cats)
      setClients(cls)

      // Try to match prefill category name to id
      if (prefill?.category && cats.length) {
        const matched = cats.find(
          (c) =>
            c.name.toLowerCase() === prefill.category!.toLowerCase() &&
            c.type === (prefill.type || 'expense')
        )
        if (matched) setCategoryId(matched.id)
      } else {
        // Set first category of current type as default
        const first = cats.find((c) => c.type === type)
        if (first) setCategoryId(first.id)
      }
    }
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Update categoryId when type changes
  useEffect(() => {
    const first = categories.find((c) => c.type === type)
    if (first && !prefill?.category) setCategoryId(first.id)
  }, [type, categories, prefill])

  const filteredCategories = categories.filter((c) => c.type === type)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!amount || !categoryId) {
      setError('Please fill in amount and category')
      return
    }

    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount,
          type,
          categoryId,
          tag,
          date,
          note,
          clientId: clientId || null,
          voiceEntryId: prefill?.voiceEntryId || null,
          receiptId: prefill?.receiptId || null,
          isRecurring,
          recurrenceFrequency: isRecurring ? recurrenceFrequency : null,
          isTaxDeductible,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Failed to save transaction')
        return
      }

      // Show budget alerts if any
      if (data.alerts?.length > 0) {
        // Alerts will be shown via toast in the parent
      }

      router.push('/transactions')
    } catch {
      setError('Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  const confidence = prefill?.confidence

  return (
    <form onSubmit={handleSubmit} className="space-y-4 px-4 py-4">
      {/* Type Toggle */}
      <div className="flex justify-center">
        <Toggle
          options={[
            { value: 'expense', label: 'Expense' },
            { value: 'income', label: 'Income' },
          ]}
          value={type}
          onChange={(v) => setType(v as 'income' | 'expense')}
        />
      </div>

      {/* Amount */}
      <Input
        label="Amount"
        type="number"
        step="0.01"
        min="0"
        placeholder="0.00"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        leftIcon={<DollarSign size={16} />}
        confidence={confidence?.amount}
        required
      />

      {/* Date */}
      <Input
        label="Date"
        type="date"
        value={date}
        onChange={(e) => setDate(e.target.value)}
        leftIcon={<Calendar size={16} />}
        confidence={confidence?.date}
      />

      {/* Category */}
      <div className="flex flex-col gap-1">
        <label className="text-sm font-medium text-gray-700">Category</label>
        <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto">
          {filteredCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryId(cat.id)}
              className={`flex items-center gap-2 p-2.5 rounded-xl border text-left transition-all ${
                categoryId === cat.id
                  ? 'border-[#0F3460] bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              } ${confidence?.category !== undefined && confidence.category < 0.7 ? 'border-amber-300' : ''}`}
            >
              <span className="text-lg">{cat.icon}</span>
              <span className="text-xs font-medium text-gray-700 leading-tight">{cat.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Tag */}
      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium text-gray-700">Type</label>
        <div className="flex gap-2">
          {(['personal', 'business', 'needs_review'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTag(t)}
              className={`flex-1 py-2 rounded-xl text-xs font-medium border transition-all ${
                tag === t
                  ? t === 'personal'
                    ? 'bg-purple-600 text-white border-purple-600'
                    : t === 'business'
                    ? 'bg-[#0F3460] text-white border-[#0F3460]'
                    : 'bg-amber-500 text-white border-amber-500'
                  : 'border-gray-200 text-gray-600 hover:border-gray-300'
              }`}
            >
              {t === 'needs_review' ? '? Review' : t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Note */}
      <Input
        label="Note (optional)"
        placeholder="Add a description..."
        value={note}
        onChange={(e) => setNote(e.target.value)}
        leftIcon={<FileText size={16} />}
      />

      {/* Client */}
      {clients.length > 0 && (
        <Select
          label="Client (optional)"
          value={clientId}
          onChange={(e) => setClientId(e.target.value)}
          placeholder="No client"
          options={clients.map((c) => ({ value: c.id, label: c.name }))}
        />
      )}

      {/* Recurring */}
      <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
        <div className="flex items-center gap-2">
          <RefreshCw size={16} className="text-gray-500" />
          <span className="text-sm font-medium text-gray-700">Recurring</span>
        </div>
        <button
          type="button"
          onClick={() => setIsRecurring(!isRecurring)}
          className={`w-11 h-6 rounded-full transition-colors ${isRecurring ? 'bg-[#0F3460]' : 'bg-gray-300'}`}
        >
          <div className={`w-5 h-5 bg-white rounded-full shadow-sm transition-transform mx-0.5 ${isRecurring ? 'translate-x-5' : 'translate-x-0'}`} />
        </button>
      </div>

      {isRecurring && (
        <Select
          label="Frequency"
          value={recurrenceFrequency}
          onChange={(e) => setRecurrenceFrequency(e.target.value)}
          options={[
            { value: 'daily', label: 'Daily' },
            { value: 'weekly', label: 'Weekly' },
            { value: 'monthly', label: 'Monthly' },
          ]}
        />
      )}

      {/* Tax deductible */}
      {type === 'expense' && (
        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
          <div className="flex items-center gap-2">
            <Tag size={16} className="text-gray-500" />
            <span className="text-sm font-medium text-gray-700">Tax Deductible</span>
          </div>
          <div className="flex gap-2">
            {[true, false, null].map((v) => (
              <button
                key={String(v)}
                type="button"
                onClick={() => setIsTaxDeductible(v)}
                className={`px-3 py-1 rounded-lg text-xs font-medium border transition-all ${
                  isTaxDeductible === v
                    ? 'bg-[#0F3460] text-white border-[#0F3460]'
                    : 'border-gray-200 text-gray-600'
                }`}
              >
                {v === true ? 'Yes' : v === false ? 'No' : '?'}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* AI hint */}
      {confidence && (
        <div className="flex items-center gap-2 text-xs text-amber-600 bg-amber-50 rounded-xl px-3 py-2">
          <span>✨</span>
          <span>Fields highlighted in amber were AI-suggested with lower confidence. Please verify.</span>
        </div>
      )}

      {error && (
        <p className="text-sm text-red-500 bg-red-50 rounded-xl px-3 py-2">{error}</p>
      )}

      <Button type="submit" fullWidth size="lg" loading={loading}>
        Save Transaction
      </Button>
    </form>
  )
}
