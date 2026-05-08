'use client'

import { useState, useEffect, useCallback } from 'react'
import { format, parseISO, isToday, isYesterday } from 'date-fns'
import { Badge } from '@/components/ui/Badge'
import { Spinner } from '@/components/ui/Spinner'
import { EmptyState } from '@/components/ui/EmptyState'
import { formatCurrency } from '@/lib/utils'
import Link from 'next/link'
import { RefreshCw, ChevronRight } from 'lucide-react'

interface Transaction {
  id: string
  amount: number
  type: string
  tag: string
  date: string
  note: string | null
  isRecurring: boolean
  category: {
    id: string
    name: string
    icon: string
    color: string
  }
  client?: { name: string } | null
}

interface TransactionListProps {
  filterTag?: string
  filterType?: string
  month?: string
  limit?: number
}

function groupByDate(txs: Transaction[]) {
  const groups: Record<string, Transaction[]> = {}
  for (const tx of txs) {
    const d = format(parseISO(tx.date), 'yyyy-MM-dd')
    if (!groups[d]) groups[d] = []
    groups[d].push(tx)
  }
  return groups
}

function dateLabel(dateStr: string) {
  const d = parseISO(dateStr)
  if (isToday(d)) return 'Today'
  if (isYesterday(d)) return 'Yesterday'
  return format(d, 'EEEE, MMM d')
}

export function TransactionList({ filterTag, filterType, month, limit }: TransactionListProps) {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)
  const [activeFilter, setActiveFilter] = useState<string>(filterTag || 'all')

  const fetchTransactions = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams()
    if (filterType) params.set('type', filterType)
    if (month) params.set('month', month)
    if (limit) params.set('limit', String(limit))
    if (activeFilter !== 'all') params.set('tag', activeFilter)

    try {
      const res = await fetch(`/api/transactions?${params}`)
      const data = await res.json()
      setTransactions(data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [filterType, month, limit, activeFilter])

  useEffect(() => {
    fetchTransactions()
  }, [fetchTransactions])

  const filterOptions = [
    { value: 'all', label: 'All' },
    { value: 'business', label: 'Business' },
    { value: 'personal', label: 'Personal' },
    { value: 'needs_review', label: 'Review' },
  ]

  const grouped = groupByDate(transactions)
  const dates = Object.keys(grouped).sort((a, b) => b.localeCompare(a))

  return (
    <div>
      {/* Filter chips */}
      {!filterTag && (
        <div className="flex gap-2 overflow-x-auto px-4 py-3 no-scrollbar">
          {filterOptions.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setActiveFilter(opt.value)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
                activeFilter === opt.value
                  ? 'bg-[#0F3460] text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-10">
          <Spinner />
        </div>
      ) : transactions.length === 0 ? (
        <EmptyState
          icon="💸"
          title="No transactions yet"
          description="Start adding your income and expenses to track your finances."
        />
      ) : (
        <div className="space-y-1 px-4">
          {dates.map((date) => (
            <div key={date}>
              <div className="py-2">
                <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide">
                  {dateLabel(date)}
                </span>
              </div>
              <div className="space-y-2">
                {grouped[date].map((tx) => (
                  <Link key={tx.id} href={`/transactions/${tx.id}`}>
                    <div className="flex items-center gap-3 bg-white rounded-2xl p-3 shadow-sm border border-gray-100 hover:border-gray-200 transition-all active:scale-98">
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0"
                        style={{ backgroundColor: tx.category.color + '20' }}
                      >
                        {tx.category.icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-sm font-semibold text-gray-800 truncate">
                            {tx.note || tx.category.name}
                          </p>
                          {tx.isRecurring && (
                            <RefreshCw size={11} className="text-gray-400 shrink-0" />
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="text-xs text-gray-500">{tx.category.name}</span>
                          <Badge
                            variant={
                              tx.tag === 'personal'
                                ? 'personal'
                                : tx.tag === 'business'
                                ? 'business'
                                : 'review'
                            }
                          >
                            {tx.tag === 'needs_review' ? 'Review' : tx.tag}
                          </Badge>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <span
                          className={`text-base font-bold ${
                            tx.type === 'income' ? 'text-emerald-600' : 'text-gray-800'
                          }`}
                        >
                          {tx.type === 'income' ? '+' : '-'}
                          {formatCurrency(tx.amount)}
                        </span>
                        <ChevronRight size={14} className="text-gray-300" />
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
