'use client'

import { useState, useEffect } from 'react'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Button } from '@/components/ui/Button'

interface Category {
  id: string
  name: string
  type: string
  icon: string
}

interface BudgetFormProps {
  onSuccess: () => void
  onCancel: () => void
}

export function BudgetForm({ onSuccess, onCancel }: BudgetFormProps) {
  const [name, setName] = useState('')
  const [scope, setScope] = useState('category')
  const [categoryId, setCategoryId] = useState('')
  const [monthlyLimit, setMonthlyLimit] = useState('')
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch('/api/categories')
      .then((r) => r.json())
      .then((cats) => {
        const expense = cats.filter((c: Category) => c.type === 'expense')
        setCategories(expense)
        if (expense.length) setCategoryId(expense[0].id)
      })
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name || !monthlyLimit) {
      setError('Please fill all required fields')
      return
    }

    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/budgets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          scope,
          categoryId: scope === 'category' ? categoryId : null,
          monthlyLimit,
        }),
      })

      if (!res.ok) {
        const d = await res.json()
        setError(d.error || 'Failed to create budget')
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
      <Input
        label="Budget Name"
        placeholder="e.g. Software Tools"
        value={name}
        onChange={(e) => setName(e.target.value)}
        required
      />

      <Select
        label="Budget Scope"
        value={scope}
        onChange={(e) => setScope(e.target.value)}
        options={[
          { value: 'category', label: 'Specific Category' },
          { value: 'personal_total', label: 'All Personal Expenses' },
          { value: 'business_total', label: 'All Business Expenses' },
        ]}
      />

      {scope === 'category' && (
        <Select
          label="Category"
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          options={categories.map((c) => ({
            value: c.id,
            label: `${c.icon} ${c.name}`,
          }))}
        />
      )}

      <Input
        label="Monthly Limit ($)"
        type="number"
        min="1"
        step="0.01"
        placeholder="500"
        value={monthlyLimit}
        onChange={(e) => setMonthlyLimit(e.target.value)}
        required
      />

      {error && <p className="text-sm text-red-500">{error}</p>}

      <div className="flex gap-3">
        <Button type="button" variant="secondary" fullWidth onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" fullWidth loading={loading}>
          Create Budget
        </Button>
      </div>
    </form>
  )
}
