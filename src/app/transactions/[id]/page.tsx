'use client'

import { useEffect, useState, use } from 'react'
import { useRouter } from 'next/navigation'
import { format } from 'date-fns'
import { AppShell } from '@/components/layout/AppShell'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Spinner } from '@/components/ui/Spinner'
import { formatCurrency } from '@/lib/utils'
import { Trash2, RefreshCw } from 'lucide-react'

interface Transaction {
  id: string
  amount: number
  type: string
  tag: string
  date: string
  note: string | null
  isRecurring: boolean
  recurrenceFrequency: string | null
  isTaxDeductible: boolean | null
  category: { name: string; icon: string; color: string }
  client?: { name: string } | null
}

export default function TransactionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = use(params)
  const router = useRouter()
  const [tx, setTx] = useState<Transaction | null>(null)
  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState(false)
  const [editTag, setEditTag] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetch(`/api/transactions/${id}`)
      .then((r) => r.json())
      .then((data) => {
        setTx(data)
        setEditTag(data.tag)
      })
      .finally(() => setLoading(false))
  }, [id])

  async function handleDelete() {
    if (!confirm('Delete this transaction?')) return
    setDeleting(true)
    await fetch(`/api/transactions/${id}`, { method: 'DELETE' })
    router.push('/transactions')
  }

  async function handleTagUpdate() {
    if (!editTag || editTag === tx?.tag) return
    setSaving(true)
    const res = await fetch(`/api/transactions/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...tx, tag: editTag, date: tx?.date }),
    })
    if (res.ok) {
      const updated = await res.json()
      setTx(updated)
    }
    setSaving(false)
  }

  if (loading) {
    return (
      <AppShell title="Transaction" showBack>
        <div className="flex justify-center py-20"><Spinner /></div>
      </AppShell>
    )
  }

  if (!tx) {
    return (
      <AppShell title="Transaction" showBack>
        <div className="px-4 py-10 text-center text-gray-500">Transaction not found</div>
      </AppShell>
    )
  }

  return (
    <AppShell title="Transaction" showBack>
      <div className="px-4 py-4 space-y-4">
        {/* Amount card */}
        <Card className="text-center py-6">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-3"
            style={{ backgroundColor: tx.category.color + '20' }}
          >
            {tx.category.icon}
          </div>
          <p className={`text-4xl font-bold mb-2 ${tx.type === 'income' ? 'text-emerald-600' : 'text-gray-900'}`}>
            {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount)}
          </p>
          <p className="text-gray-500 text-sm">{tx.category.name}</p>
          <p className="text-gray-400 text-xs mt-1">{format(new Date(tx.date), 'EEEE, MMMM d, yyyy')}</p>
        </Card>

        {/* Details */}
        <Card>
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Details</h3>
          <div className="space-y-3">
            {tx.note && (
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">Note</span>
                <span className="text-sm text-gray-800 font-medium text-right max-w-[60%]">{tx.note}</span>
              </div>
            )}
            {tx.client && (
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">Client</span>
                <span className="text-sm text-gray-800 font-medium">{tx.client.name}</span>
              </div>
            )}
            {tx.isRecurring && (
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-500">Recurring</span>
                <div className="flex items-center gap-1">
                  <RefreshCw size={13} className="text-gray-500" />
                  <span className="text-sm text-gray-800 font-medium capitalize">{tx.recurrenceFrequency}</span>
                </div>
              </div>
            )}
            {tx.isTaxDeductible !== null && (
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">Tax Deductible</span>
                <Badge variant={tx.isTaxDeductible ? 'success' : 'default'}>
                  {tx.isTaxDeductible ? 'Yes' : 'No'}
                </Badge>
              </div>
            )}
          </div>
        </Card>

        {/* Tag editor */}
        <Card>
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Classification</h3>
          <div className="flex gap-2 mb-3">
            {(['personal', 'business', 'needs_review'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setEditTag(t)}
                className={`flex-1 py-2 rounded-xl text-xs font-medium border transition-all ${
                  editTag === t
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
          {editTag !== tx.tag && (
            <Button fullWidth size="sm" loading={saving} onClick={handleTagUpdate}>
              Update Classification
            </Button>
          )}
        </Card>

        {/* Delete */}
        <Button variant="danger" fullWidth onClick={handleDelete} loading={deleting}>
          <Trash2 size={16} />
          Delete Transaction
        </Button>
      </div>
    </AppShell>
  )
}
