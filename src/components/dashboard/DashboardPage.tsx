'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronLeft, ChevronRight, AlertCircle, TrendingUp, TrendingDown } from 'lucide-react'
import { format, subMonths, addMonths, startOfMonth } from 'date-fns'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts'
import { Card } from '@/components/ui/Card'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { Badge } from '@/components/ui/Badge'
import { Spinner } from '@/components/ui/Spinner'
import { formatCurrency, formatShortDate } from '@/lib/utils'
import Link from 'next/link'

interface DashboardData {
  monthlyIncome: number
  monthlyExpenses: number
  personalTotal: number
  businessTotal: number
  availableBalance: number
  safeToSpend: number
  topCategories: { name: string; amount: number; icon: string; color: string }[]
  upcomingRecurring: { name: string; amount: number; type: string; dueDate: string }[]
  needsReviewCount: number
  taxReserve: { estimatedOwed: number; reserved: number; gap: number; taxRate: number } | null
  budgetAlerts: { name: string; percentage: number; used: number; limit: number }[]
}

export function DashboardPage() {
  const [currentMonth, setCurrentMonth] = useState(startOfMonth(new Date()))
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  const fetchDashboard = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/dashboard?month=${format(currentMonth, 'yyyy-MM-dd')}`)
      if (!res.ok) throw new Error('Failed to fetch')
      const json = await res.json()
      setData(json)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [currentMonth])

  useEffect(() => {
    fetchDashboard()
  }, [fetchDashboard])

  const prevMonth = () => setCurrentMonth((m) => subMonths(m, 1))
  const nextMonth = () => {
    const next = addMonths(currentMonth, 1)
    if (next <= startOfMonth(new Date())) setCurrentMonth(next)
  }
  const isCurrentMonth = format(currentMonth, 'yyyy-MM') === format(new Date(), 'yyyy-MM')

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Spinner />
      </div>
    )
  }

  if (!data) return null

  const safeToSpendColor =
    data.safeToSpend > 1000 ? 'text-emerald-600' : data.safeToSpend > 0 ? 'text-amber-600' : 'text-red-600'

  const pieData = [
    { name: 'Personal', value: data.personalTotal, color: '#8B5CF6' },
    { name: 'Business', value: data.businessTotal, color: '#0F3460' },
  ].filter((d) => d.value > 0)

  return (
    <div className="px-4 py-4 space-y-4">
      {/* Month Selector */}
      <div className="flex items-center justify-between">
        <button onClick={prevMonth} className="p-2 hover:bg-gray-100 rounded-xl transition-colors">
          <ChevronLeft size={20} className="text-gray-600" />
        </button>
        <h2 className="text-base font-semibold text-gray-800">
          {format(currentMonth, 'MMMM yyyy')}
        </h2>
        <button
          onClick={nextMonth}
          disabled={isCurrentMonth}
          className="p-2 hover:bg-gray-100 rounded-xl transition-colors disabled:opacity-30"
        >
          <ChevronRight size={20} className="text-gray-600" />
        </button>
      </div>

      {/* Needs Review Banner */}
      {data.needsReviewCount > 0 && (
        <button
          onClick={() => router.push('/transactions?tag=needs_review')}
          className="w-full flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-2xl p-4 text-left hover:bg-amber-100 transition-colors"
        >
          <AlertCircle size={20} className="text-amber-600 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-amber-800">
              {data.needsReviewCount} transaction{data.needsReviewCount !== 1 ? 's' : ''} need review
            </p>
            <p className="text-xs text-amber-600">Tap to classify personal vs business</p>
          </div>
          <ChevronRight size={16} className="text-amber-600 ml-auto" />
        </button>
      )}

      {/* Safe To Spend */}
      <Card className="bg-[#0F3460] text-white border-0">
        <div className="text-center">
          <p className="text-blue-200 text-sm font-medium mb-1">Safe to Spend</p>
          <p className={`text-4xl font-bold mb-1 ${data.safeToSpend >= 0 ? 'text-white' : 'text-red-300'}`}>
            {formatCurrency(data.safeToSpend)}
          </p>
          <p className="text-blue-300 text-xs">This month, after tax reserve</p>
        </div>
      </Card>

      {/* Month Summary */}
      <div className="grid grid-cols-2 gap-3">
        <Card className="border-l-4 border-l-emerald-500">
          <div className="flex items-start gap-2">
            <TrendingUp size={18} className="text-emerald-500 mt-0.5" />
            <div>
              <p className="text-xs text-gray-500 font-medium">Income</p>
              <p className="text-lg font-bold text-gray-900">{formatCurrency(data.monthlyIncome)}</p>
            </div>
          </div>
        </Card>
        <Card className="border-l-4 border-l-red-400">
          <div className="flex items-start gap-2">
            <TrendingDown size={18} className="text-red-400 mt-0.5" />
            <div>
              <p className="text-xs text-gray-500 font-medium">Expenses</p>
              <p className="text-lg font-bold text-gray-900">{formatCurrency(data.monthlyExpenses)}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Personal vs Business Split */}
      {pieData.length > 0 && (
        <Card>
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Personal vs Business</h3>
          <div className="flex items-center gap-4">
            <div className="w-28 h-28">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    innerRadius={28}
                    outerRadius={52}
                    dataKey="value"
                    strokeWidth={2}
                    stroke="#F8FAFC"
                  >
                    {pieData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => formatCurrency(Number(v))} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex-1 space-y-3">
              {pieData.map((d) => (
                <div key={d.name}>
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: d.color }} />
                      <span className="text-xs font-medium text-gray-600">{d.name}</span>
                    </div>
                    <span className="text-xs font-semibold text-gray-800">{formatCurrency(d.value)}</span>
                  </div>
                  <ProgressBar
                    value={d.value}
                    max={data.monthlyExpenses}
                    color={d.name === 'Personal' ? 'blue' : 'green'}
                    size="sm"
                  />
                </div>
              ))}
            </div>
          </div>
        </Card>
      )}

      {/* Budget Alerts */}
      {data.budgetAlerts.length > 0 && (
        <Card>
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Budget Alerts</h3>
          <div className="space-y-3">
            {data.budgetAlerts.map((alert, i) => (
              <div key={i}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium text-gray-700">{alert.name}</span>
                  <Badge variant={alert.percentage >= 100 ? 'danger' : alert.percentage >= 90 ? 'warning' : 'warning'}>
                    {Math.round(alert.percentage)}%
                  </Badge>
                </div>
                <ProgressBar value={alert.used} max={alert.limit} />
                <div className="flex justify-between mt-1">
                  <span className="text-xs text-gray-500">{formatCurrency(alert.used)} used</span>
                  <span className="text-xs text-gray-500">of {formatCurrency(alert.limit)}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Top Categories */}
      {data.topCategories.length > 0 && (
        <Card>
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Top Expenses</h3>
          <div className="space-y-3">
            {data.topCategories.map((cat, i) => (
              <div key={i} className="flex items-center gap-3">
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-lg shrink-0"
                  style={{ backgroundColor: cat.color + '20' }}
                >
                  {cat.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-800 truncate">{cat.name}</p>
                  <ProgressBar
                    value={cat.amount}
                    max={data.monthlyExpenses}
                    size="sm"
                    className="mt-1"
                  />
                </div>
                <span className="text-sm font-semibold text-gray-800 shrink-0">
                  {formatCurrency(cat.amount)}
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Tax Reserve */}
      {data.taxReserve && (
        <Link href="/tax">
          <Card className="border border-purple-100 hover:border-purple-200 transition-colors cursor-pointer">
            <div className="flex items-start justify-between mb-3">
              <div>
                <h3 className="text-sm font-semibold text-gray-700">Tax Reserve</h3>
                <p className="text-xs text-gray-500">{data.taxReserve.taxRate}% rate</p>
              </div>
              <Badge variant={data.taxReserve.gap > 0 ? 'warning' : 'success'}>
                {data.taxReserve.gap > 0 ? `$${Math.round(data.taxReserve.gap)} gap` : 'On track'}
              </Badge>
            </div>
            <ProgressBar
              value={data.taxReserve.reserved}
              max={data.taxReserve.estimatedOwed || 1}
              color={data.taxReserve.gap > 0 ? 'amber' : 'green'}
            />
            <div className="flex justify-between mt-2">
              <span className="text-xs text-gray-500">Reserved: {formatCurrency(data.taxReserve.reserved)}</span>
              <span className="text-xs text-gray-500">Owed: {formatCurrency(data.taxReserve.estimatedOwed)}</span>
            </div>
          </Card>
        </Link>
      )}

      {/* Upcoming Recurring */}
      {data.upcomingRecurring.length > 0 && (
        <Card>
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Upcoming (next 7 days)</h3>
          <div className="space-y-2">
            {data.upcomingRecurring.map((item, i) => (
              <div key={i} className="flex items-center justify-between py-1">
                <div>
                  <p className="text-sm font-medium text-gray-800">{item.name}</p>
                  <p className="text-xs text-gray-500">{formatShortDate(item.dueDate)}</p>
                </div>
                <span className={`text-sm font-semibold ${item.type === 'income' ? 'text-emerald-600' : 'text-red-500'}`}>
                  {item.type === 'income' ? '+' : '-'}{formatCurrency(item.amount)}
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  )
}
