'use client'

import { useEffect, useState } from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
  Cell,
} from 'recharts'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Spinner } from '@/components/ui/Spinner'
import { formatCurrency } from '@/lib/utils'
import { TrendingUp, TrendingDown, DollarSign, Shield, AlertCircle } from 'lucide-react'

interface ForecastResult {
  incomeLogged: number
  incomeProjected: number
  expensesLogged: number
  expensesProjected: number
  surplusProjected: number
  taxReserveEstimate: number
  safeToSpend: number
  dataQualityFlag: 'sufficient' | 'limited' | 'insufficient'
  daysOfData: number
}

export function ForecastPage() {
  const [data, setData] = useState<ForecastResult | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/forecast')
      .then((r) => r.json())
      .then(setData)
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner />
      </div>
    )
  }

  if (!data) return null

  const chartData = [
    {
      name: 'Income',
      Logged: data.incomeLogged,
      Projected: data.incomeProjected - data.incomeLogged,
    },
    {
      name: 'Expenses',
      Logged: data.expensesLogged,
      Projected: data.expensesProjected - data.expensesLogged,
    },
  ]

  const qualityColors = {
    sufficient: 'success' as const,
    limited: 'warning' as const,
    insufficient: 'danger' as const,
  }

  const qualityLabels = {
    sufficient: 'High accuracy',
    limited: 'Limited data',
    insufficient: 'Insufficient data',
  }

  const metrics = [
    {
      label: 'Income Logged',
      value: data.incomeLogged,
      icon: TrendingUp,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
    },
    {
      label: 'Income Projected',
      value: data.incomeProjected,
      icon: TrendingUp,
      color: 'text-emerald-500',
      bg: 'bg-emerald-50',
    },
    {
      label: 'Expenses Logged',
      value: data.expensesLogged,
      icon: TrendingDown,
      color: 'text-red-500',
      bg: 'bg-red-50',
    },
    {
      label: 'Expenses Projected',
      value: data.expensesProjected,
      icon: TrendingDown,
      color: 'text-red-400',
      bg: 'bg-red-50',
    },
    {
      label: 'Projected Surplus',
      value: data.surplusProjected,
      icon: DollarSign,
      color: data.surplusProjected >= 0 ? 'text-emerald-600' : 'text-red-500',
      bg: data.surplusProjected >= 0 ? 'bg-emerald-50' : 'bg-red-50',
    },
    {
      label: 'Tax Reserve',
      value: data.taxReserveEstimate,
      icon: Shield,
      color: 'text-purple-600',
      bg: 'bg-purple-50',
    },
  ]

  return (
    <div className="px-4 py-4 space-y-4">
      {/* Data quality */}
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-gray-800">This Month Forecast</h2>
        <Badge variant={qualityColors[data.dataQualityFlag]}>
          {qualityLabels[data.dataQualityFlag]}
        </Badge>
      </div>

      {data.dataQualityFlag === 'insufficient' && (
        <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-2xl p-4">
          <AlertCircle size={18} className="text-amber-600 mt-0.5 shrink-0" />
          <p className="text-sm text-amber-700">
            Only {data.daysOfData} days of data. Add more transactions for accurate forecasts.
            We recommend at least 14 days.
          </p>
        </div>
      )}

      {/* Safe to Spend Hero */}
      <Card className="bg-[#0F3460] text-white border-0 text-center py-6">
        <p className="text-blue-200 text-sm font-medium mb-2">Safe to Spend This Month</p>
        <p className={`text-5xl font-bold mb-1 ${data.safeToSpend >= 0 ? 'text-white' : 'text-red-300'}`}>
          {formatCurrency(data.safeToSpend)}
        </p>
        <p className="text-blue-300 text-xs">After projected expenses & tax reserve</p>
      </Card>

      {/* Chart */}
      <Card>
        <h3 className="text-sm font-semibold text-gray-700 mb-4">Income vs Expenses</h3>
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} barGap={4}>
              <XAxis dataKey="name" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis
                tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
                tick={{ fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip formatter={(v) => formatCurrency(Number(v))} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="Logged" stackId="a" radius={[0, 0, 0, 0]}>
                {chartData.map((entry, i) => (
                  <Cell
                    key={i}
                    fill={entry.name === 'Income' ? '#10B981' : '#EF4444'}
                  />
                ))}
              </Bar>
              <Bar dataKey="Projected" stackId="a" radius={[6, 6, 0, 0]}>
                {chartData.map((entry, i) => (
                  <Cell
                    key={i}
                    fill={entry.name === 'Income' ? '#6EE7B7' : '#FCA5A5'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="flex gap-4 justify-center mt-2">
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-sm bg-emerald-500" />
            <span className="text-xs text-gray-500">Logged</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-sm bg-emerald-200" />
            <span className="text-xs text-gray-500">Projected</span>
          </div>
        </div>
      </Card>

      {/* Metrics grid */}
      <div className="grid grid-cols-2 gap-3">
        {metrics.map((m) => (
          <Card key={m.label} padding="sm">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center mb-2 ${m.bg}`}>
              <m.icon size={16} className={m.color} />
            </div>
            <p className="text-xs text-gray-500 font-medium leading-tight">{m.label}</p>
            <p className={`text-base font-bold mt-0.5 ${m.color}`}>
              {formatCurrency(m.value)}
            </p>
          </Card>
        ))}
      </div>

      {/* How it works */}
      <Card>
        <h3 className="text-sm font-semibold text-gray-700 mb-3">How we calculate this</h3>
        <div className="space-y-2 text-xs text-gray-500">
          <p>• <strong>Income projected</strong> = logged + recurring expected this month</p>
          <p>• <strong>Expenses projected</strong> = logged + recurring + daily avg × days remaining</p>
          <p>• <strong>Daily avg</strong> from your last 90 days of non-recurring expenses</p>
          <p>• <strong>Tax reserve</strong> = projected income × your tax rate</p>
          <p>• <strong>Safe to spend</strong> = surplus − tax reserve estimate</p>
        </div>
      </Card>
    </div>
  )
}
