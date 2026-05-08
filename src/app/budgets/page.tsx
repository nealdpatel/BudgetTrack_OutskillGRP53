'use client'

import { useState, useEffect, useCallback } from 'react'
import { AppShell } from '@/components/layout/AppShell'
import { BudgetCard } from '@/components/budgets/BudgetCard'
import { BudgetForm } from '@/components/budgets/BudgetForm'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Spinner } from '@/components/ui/Spinner'
import { EmptyState } from '@/components/ui/EmptyState'
import { Plus } from 'lucide-react'

interface Budget {
  id: string
  name: string
  scope: string
  monthlyLimit: number
  spent: number
  percentage: number
  category?: { name: string; icon: string; color: string } | null
}

export default function BudgetsPage() {
  const [budgets, setBudgets] = useState<Budget[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)

  const fetchBudgets = useCallback(async () => {
    setLoading(true)
    const res = await fetch('/api/budgets')
    const data = await res.json()
    setBudgets(data)
    setLoading(false)
  }, [])

  useEffect(() => {
    fetchBudgets()
  }, [fetchBudgets])

  async function handleDelete(id: string) {
    if (!confirm('Delete this budget?')) return
    await fetch(`/api/budgets/${id}`, { method: 'DELETE' })
    fetchBudgets()
  }

  return (
    <AppShell title="Budgets" showBack>
      <div className="px-4 py-4">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-xl font-bold text-gray-900">Budgets</h1>
          <Button size="sm" onClick={() => setShowForm(true)}>
            <Plus size={16} />
            Add Budget
          </Button>
        </div>

        {loading ? (
          <div className="flex justify-center py-10"><Spinner /></div>
        ) : budgets.length === 0 ? (
          <EmptyState
            icon="📊"
            title="No budgets yet"
            description="Create budgets to track your spending limits and get alerts when you're close."
            action={
              <Button onClick={() => setShowForm(true)}>
                <Plus size={16} />
                Create First Budget
              </Button>
            }
          />
        ) : (
          <div className="space-y-3">
            {budgets.map((budget) => (
              <BudgetCard
                key={budget.id}
                budget={budget}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}

        <Modal
          isOpen={showForm}
          onClose={() => setShowForm(false)}
          title="New Budget"
        >
          <BudgetForm
            onSuccess={() => {
              setShowForm(false)
              fetchBudgets()
            }}
            onCancel={() => setShowForm(false)}
          />
        </Modal>
      </div>
    </AppShell>
  )
}
