'use client'

import { Trash2, Tag } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { Badge } from '@/components/ui/Badge'
import { formatCurrency } from '@/lib/utils'

interface Budget {
  id: string
  name: string
  scope: string
  monthlyLimit: number
  spent: number
  percentage: number
  category?: { name: string; icon: string; color: string } | null
}

interface BudgetCardProps {
  budget: Budget
  onDelete: (id: string) => void
}

export function BudgetCard({ budget, onDelete }: BudgetCardProps) {
  const remaining = budget.monthlyLimit - budget.spent
  const isOver = budget.percentage >= 100

  return (
    <Card>
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          {budget.category && (
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center text-base"
              style={{ backgroundColor: budget.category.color + '20' }}
            >
              {budget.category.icon}
            </div>
          )}
          {!budget.category && (
            <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center">
              <Tag size={16} className="text-blue-600" />
            </div>
          )}
          <div>
            <p className="text-sm font-semibold text-gray-800">{budget.name}</p>
            <p className="text-xs text-gray-400">
              {budget.scope === 'category'
                ? budget.category?.name
                : budget.scope === 'personal_total'
                ? 'All Personal'
                : budget.scope === 'business_total'
                ? 'All Business'
                : budget.scope}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={isOver ? 'danger' : budget.percentage >= 90 ? 'warning' : budget.percentage >= 70 ? 'warning' : 'success'}>
            {Math.round(budget.percentage)}%
          </Badge>
          <button
            onClick={() => onDelete(budget.id)}
            className="p-1.5 hover:bg-red-50 rounded-lg transition-colors text-gray-400 hover:text-red-500"
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>

      <ProgressBar value={budget.spent} max={budget.monthlyLimit} />

      <div className="flex justify-between mt-2">
        <span className="text-xs text-gray-500">
          {formatCurrency(budget.spent)} spent
        </span>
        <span className={`text-xs font-medium ${isOver ? 'text-red-500' : remaining < budget.monthlyLimit * 0.1 ? 'text-amber-600' : 'text-gray-700'}`}>
          {isOver ? `${formatCurrency(Math.abs(remaining))} over` : `${formatCurrency(remaining)} left`}
        </span>
      </div>
    </Card>
  )
}
