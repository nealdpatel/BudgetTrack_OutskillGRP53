'use client'

import { Trash2, CheckCircle2, Calendar } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { formatCurrency, formatShortDate } from '@/lib/utils'

interface Goal {
  id: string
  name: string
  targetAmount: number
  currentAmount: number
  targetDate: string | null
  isComplete: boolean
}

interface GoalCardProps {
  goal: Goal
  onDelete: (id: string) => void
  onUpdateAmount: (id: string, amount: number) => void
}

export function GoalCard({ goal, onDelete, onUpdateAmount }: GoalCardProps) {
  const percentage = Math.min((goal.currentAmount / goal.targetAmount) * 100, 100)
  const remaining = goal.targetAmount - goal.currentAmount

  return (
    <Card className={goal.isComplete ? 'border-emerald-200 bg-emerald-50' : ''}>
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          {goal.isComplete ? (
            <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center">
              <CheckCircle2 size={18} className="text-emerald-600" />
            </div>
          ) : (
            <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center">
              <span className="text-base">🎯</span>
            </div>
          )}
          <div>
            <p className="text-sm font-semibold text-gray-800">{goal.name}</p>
            {goal.targetDate && (
              <div className="flex items-center gap-1 mt-0.5">
                <Calendar size={11} className="text-gray-400" />
                <span className="text-xs text-gray-400">{formatShortDate(goal.targetDate)}</span>
              </div>
            )}
          </div>
        </div>
        <button
          onClick={() => onDelete(goal.id)}
          className="p-1.5 hover:bg-red-50 rounded-lg transition-colors text-gray-400 hover:text-red-500"
        >
          <Trash2 size={15} />
        </button>
      </div>

      <div className="mb-2">
        <ProgressBar value={goal.currentAmount} max={goal.targetAmount} />
      </div>

      <div className="flex justify-between mb-3">
        <span className="text-xs text-gray-500">
          {formatCurrency(goal.currentAmount)} saved
        </span>
        <span className="text-xs font-semibold text-gray-700">
          {Math.round(percentage)}% of {formatCurrency(goal.targetAmount)}
        </span>
      </div>

      {!goal.isComplete && (
        <div className="flex gap-2">
          <button
            onClick={() => onUpdateAmount(goal.id, goal.currentAmount + 100)}
            className="flex-1 py-1.5 rounded-xl border border-gray-200 text-xs font-medium text-gray-600 hover:bg-gray-50 transition-colors"
          >
            +$100
          </button>
          <button
            onClick={() => onUpdateAmount(goal.id, goal.currentAmount + 500)}
            className="flex-1 py-1.5 rounded-xl border border-gray-200 text-xs font-medium text-gray-600 hover:bg-gray-50 transition-colors"
          >
            +$500
          </button>
          <button
            onClick={() => onUpdateAmount(goal.id, goal.targetAmount)}
            className="flex-1 py-1.5 rounded-xl bg-emerald-500 text-xs font-medium text-white hover:bg-emerald-600 transition-colors"
          >
            Complete
          </button>
        </div>
      )}

      {goal.isComplete && (
        <div className="text-center py-1">
          <span className="text-sm text-emerald-600 font-medium">🎉 Goal Achieved!</span>
        </div>
      )}

      {!goal.isComplete && remaining > 0 && (
        <p className="text-xs text-gray-400 text-center mt-2">
          {formatCurrency(remaining)} remaining
        </p>
      )}
    </Card>
  )
}
