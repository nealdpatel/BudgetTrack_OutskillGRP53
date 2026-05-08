'use client'

import { useState } from 'react'
import { format, addMonths } from 'date-fns'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'

interface GoalFormProps {
  onSuccess: () => void
  onCancel: () => void
}

const PRESETS = [
  { name: 'Emergency Fund', amount: 10000 },
  { name: 'New MacBook Pro', amount: 3000 },
  { name: 'Conference Trip', amount: 2000 },
  { name: 'Course / Training', amount: 500 },
  { name: 'New Camera', amount: 1500 },
  { name: 'Tax Payment Fund', amount: 5000 },
]

export function GoalForm({ onSuccess, onCancel }: GoalFormProps) {
  const [name, setName] = useState('')
  const [targetAmount, setTargetAmount] = useState('')
  const [currentAmount, setCurrentAmount] = useState('0')
  const [targetDate, setTargetDate] = useState(format(addMonths(new Date(), 6), 'yyyy-MM-dd'))
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  function applyPreset(preset: { name: string; amount: number }) {
    setName(preset.name)
    setTargetAmount(String(preset.amount))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name || !targetAmount) {
      setError('Please fill all required fields')
      return
    }

    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/goals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, targetAmount, currentAmount, targetDate }),
      })

      if (!res.ok) {
        const d = await res.json()
        setError(d.error || 'Failed to create goal')
        return
      }

      onSuccess()
    } catch {
      setError('Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Presets */}
      <div>
        <p className="text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide">Quick Presets</p>
        <div className="grid grid-cols-2 gap-2">
          {PRESETS.map((preset) => (
            <button
              key={preset.name}
              type="button"
              onClick={() => applyPreset(preset)}
              className={`p-2.5 rounded-xl border text-left transition-all text-xs hover:border-[#0F3460] ${
                name === preset.name ? 'border-[#0F3460] bg-blue-50' : 'border-gray-200'
              }`}
            >
              <span className="font-medium text-gray-800 block">{preset.name}</span>
              <span className="text-gray-500">${preset.amount.toLocaleString()}</span>
            </button>
          ))}
        </div>
      </div>

      <Input
        label="Goal Name"
        placeholder="e.g. New MacBook Pro"
        value={name}
        onChange={(e) => setName(e.target.value)}
        required
      />

      <Input
        label="Target Amount ($)"
        type="number"
        min="1"
        step="0.01"
        placeholder="3000"
        value={targetAmount}
        onChange={(e) => setTargetAmount(e.target.value)}
        required
      />

      <Input
        label="Already Saved ($)"
        type="number"
        min="0"
        step="0.01"
        placeholder="0"
        value={currentAmount}
        onChange={(e) => setCurrentAmount(e.target.value)}
      />

      <Input
        label="Target Date (optional)"
        type="date"
        value={targetDate}
        onChange={(e) => setTargetDate(e.target.value)}
      />

      {error && <p className="text-sm text-red-500">{error}</p>}

      <div className="flex gap-3">
        <Button type="button" variant="secondary" fullWidth onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" fullWidth loading={loading}>
          Create Goal
        </Button>
      </div>
    </form>
  )
}
