'use client'

import { useState, useEffect, useCallback } from 'react'
import { AppShell } from '@/components/layout/AppShell'
import { GoalCard } from '@/components/goals/GoalCard'
import { GoalForm } from '@/components/goals/GoalForm'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Spinner } from '@/components/ui/Spinner'
import { EmptyState } from '@/components/ui/EmptyState'
import { Plus } from 'lucide-react'

interface Goal {
  id: string
  name: string
  targetAmount: number
  currentAmount: number
  targetDate: string | null
  isComplete: boolean
}

export default function GoalsPage() {
  const [goals, setGoals] = useState<Goal[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)

  const fetchGoals = useCallback(async () => {
    setLoading(true)
    const res = await fetch('/api/goals')
    const data = await res.json()
    setGoals(data)
    setLoading(false)
  }, [])

  useEffect(() => {
    fetchGoals()
  }, [fetchGoals])

  async function handleDelete(id: string) {
    if (!confirm('Delete this goal?')) return
    await fetch(`/api/goals/${id}`, { method: 'DELETE' })
    fetchGoals()
  }

  async function handleUpdateAmount(id: string, newAmount: number) {
    const goal = goals.find((g) => g.id === id)
    if (!goal) return

    const isComplete = newAmount >= goal.targetAmount
    await fetch(`/api/goals/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        currentAmount: Math.min(newAmount, goal.targetAmount),
        isComplete,
      }),
    })
    fetchGoals()
  }

  const activeGoals = goals.filter((g) => !g.isComplete)
  const completedGoals = goals.filter((g) => g.isComplete)

  return (
    <AppShell title="Savings Goals" showBack>
      <div className="px-4 py-4">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-xl font-bold text-gray-900">Savings Goals</h1>
          <Button size="sm" onClick={() => setShowForm(true)}>
            <Plus size={16} />
            Add Goal
          </Button>
        </div>

        {loading ? (
          <div className="flex justify-center py-10"><Spinner /></div>
        ) : goals.length === 0 ? (
          <EmptyState
            icon="🎯"
            title="No goals yet"
            description="Set savings goals to work towards — new equipment, travel, emergency fund."
            action={
              <Button onClick={() => setShowForm(true)}>
                <Plus size={16} />
                Create First Goal
              </Button>
            }
          />
        ) : (
          <div className="space-y-4">
            {activeGoals.length > 0 && (
              <div className="space-y-3">
                {activeGoals.map((goal) => (
                  <GoalCard
                    key={goal.id}
                    goal={goal}
                    onDelete={handleDelete}
                    onUpdateAmount={handleUpdateAmount}
                  />
                ))}
              </div>
            )}

            {completedGoals.length > 0 && (
              <div>
                <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
                  Achieved 🎉
                </h2>
                <div className="space-y-3">
                  {completedGoals.map((goal) => (
                    <GoalCard
                      key={goal.id}
                      goal={goal}
                      onDelete={handleDelete}
                      onUpdateAmount={handleUpdateAmount}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        <Modal isOpen={showForm} onClose={() => setShowForm(false)} title="New Goal">
          <GoalForm
            onSuccess={() => {
              setShowForm(false)
              fetchGoals()
            }}
            onCancel={() => setShowForm(false)}
          />
        </Modal>
      </div>
    </AppShell>
  )
}
