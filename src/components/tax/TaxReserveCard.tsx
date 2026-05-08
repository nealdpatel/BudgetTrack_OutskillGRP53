'use client'

import { useState, useEffect } from 'react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { Badge } from '@/components/ui/Badge'
import { Spinner } from '@/components/ui/Spinner'
import { EmptyState } from '@/components/ui/EmptyState'
import { formatCurrency } from '@/lib/utils'
import { Shield, TrendingUp, AlertTriangle, CheckCircle } from 'lucide-react'

interface TaxData {
  id: string
  taxRate: number
  estimatedOwedYtd: number
  amountReserved: number
  reserveGap: number
  totalIncomeYtd: number
}

export function TaxReserveCard() {
  const [data, setData] = useState<TaxData | null>(null)
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [creating, setCreating] = useState(false)
  const [taxRate, setTaxRate] = useState('')
  const [amountReserved, setAmountReserved] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetchTax()
  }, [])

  async function fetchTax() {
    setLoading(true)
    const res = await fetch('/api/tax')
    const json = await res.json()
    setData(json)
    if (json) {
      setTaxRate(String(json.taxRate))
      setAmountReserved(String(json.amountReserved))
    }
    setLoading(false)
  }

  async function handleSave() {
    setSaving(true)
    const method = data ? 'PUT' : 'POST'
    const res = await fetch('/api/tax', {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ taxRate, amountReserved }),
    })
    if (res.ok) {
      await fetchTax()
      setEditing(false)
      setCreating(false)
    }
    setSaving(false)
  }

  if (loading) {
    return (
      <div className="flex justify-center py-10">
        <Spinner />
      </div>
    )
  }

  if (!data && !creating) {
    return (
      <div className="px-4 py-4">
        <EmptyState
          icon="🛡️"
          title="No tax reserve set up"
          description="Track how much you need to set aside for taxes as a freelancer."
          action={
            <Button onClick={() => setCreating(true)}>Set Up Tax Reserve</Button>
          }
        />
      </div>
    )
  }

  if (creating || editing) {
    return (
      <div className="px-4 py-4 space-y-4">
        <h2 className="text-base font-semibold text-gray-800">
          {creating ? 'Set Up Tax Reserve' : 'Update Tax Reserve'}
        </h2>
        <Input
          label="Tax Rate (%)"
          type="number"
          min="0"
          max="100"
          step="0.1"
          placeholder="25"
          value={taxRate}
          onChange={(e) => setTaxRate(e.target.value)}
          hint="Enter your estimated effective tax rate as a percentage"
        />
        <Input
          label="Amount Reserved ($)"
          type="number"
          min="0"
          step="0.01"
          placeholder="0"
          value={amountReserved}
          onChange={(e) => setAmountReserved(e.target.value)}
          hint="How much have you already set aside?"
        />
        <div className="flex gap-3">
          <Button
            variant="secondary"
            fullWidth
            onClick={() => { setCreating(false); setEditing(false) }}
          >
            Cancel
          </Button>
          <Button fullWidth loading={saving} onClick={handleSave}>
            Save
          </Button>
        </div>
      </div>
    )
  }

  if (!data) return null

  const isOnTrack = data.reserveGap <= 0
  const reservePercentage = data.estimatedOwedYtd > 0
    ? (data.amountReserved / data.estimatedOwedYtd) * 100
    : 0

  return (
    <div className="px-4 py-4 space-y-4">
      {/* Hero Card */}
      <Card className={`${isOnTrack ? 'bg-emerald-600' : 'bg-[#0F3460]'} text-white border-0`}>
        <div className="flex items-start justify-between mb-4">
          <div>
            <p className="text-blue-200 text-sm font-medium">Tax Reserve</p>
            <p className="text-white text-xs mt-0.5">{data.taxRate}% estimated rate</p>
          </div>
          <div className={`p-2 rounded-xl ${isOnTrack ? 'bg-emerald-500' : 'bg-blue-800'}`}>
            {isOnTrack ? (
              <CheckCircle size={20} className="text-white" />
            ) : (
              <AlertTriangle size={20} className="text-amber-300" />
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <p className="text-blue-200 text-xs">Estimated Owed (YTD)</p>
            <p className="text-white text-xl font-bold">{formatCurrency(data.estimatedOwedYtd)}</p>
          </div>
          <div>
            <p className="text-blue-200 text-xs">Reserved</p>
            <p className="text-white text-xl font-bold">{formatCurrency(data.amountReserved)}</p>
          </div>
        </div>

        <div className="mb-3">
          <div className="flex justify-between text-xs text-blue-200 mb-1">
            <span>Reserve progress</span>
            <span>{Math.min(Math.round(reservePercentage), 100)}%</span>
          </div>
          <div className="h-2.5 bg-blue-900 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${isOnTrack ? 'bg-emerald-300' : 'bg-amber-400'}`}
              style={{ width: `${Math.min(reservePercentage, 100)}%` }}
            />
          </div>
        </div>

        <Badge variant={isOnTrack ? 'success' : 'warning'} className="bg-opacity-20">
          {isOnTrack
            ? 'Fully reserved ✓'
            : `${formatCurrency(Math.abs(data.reserveGap))} gap remaining`}
        </Badge>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3">
        <Card padding="sm">
          <div className="flex items-center gap-2 mb-1">
            <TrendingUp size={16} className="text-emerald-600" />
            <span className="text-xs text-gray-500 font-medium">Income YTD</span>
          </div>
          <p className="text-lg font-bold text-gray-900">{formatCurrency(data.totalIncomeYtd)}</p>
        </Card>
        <Card padding="sm">
          <div className="flex items-center gap-2 mb-1">
            <Shield size={16} className="text-purple-600" />
            <span className="text-xs text-gray-500 font-medium">Tax Rate</span>
          </div>
          <p className="text-lg font-bold text-gray-900">{data.taxRate}%</p>
        </Card>
      </div>

      {/* Gap warning */}
      {!isOnTrack && data.reserveGap > 0 && (
        <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-2xl p-4">
          <AlertTriangle size={18} className="text-amber-600 mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-amber-800">You have a reserve gap</p>
            <p className="text-xs text-amber-700 mt-1">
              Set aside {formatCurrency(data.reserveGap)} more to cover your estimated tax bill.
              Consider reserving {formatCurrency(data.reserveGap / 3)} per month.
            </p>
          </div>
        </div>
      )}

      {/* Tips */}
      <Card>
        <h3 className="text-sm font-semibold text-gray-700 mb-3">Freelancer Tax Tips</h3>
        <div className="space-y-2 text-xs text-gray-500">
          <p>• Set aside {data.taxRate}% of every invoice payment automatically</p>
          <p>• Track business expenses — they reduce your taxable income</p>
          <p>• Consider making quarterly estimated tax payments</p>
          <p>• Software, equipment, and home office can be tax deductible</p>
        </div>
      </Card>

      <Button variant="outline" fullWidth onClick={() => setEditing(true)}>
        Update Reserve
      </Button>
    </div>
  )
}
