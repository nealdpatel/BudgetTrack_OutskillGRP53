'use client'

import { ReactNode, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Plus, Mic, Receipt, X, Bell } from 'lucide-react'
import { BottomNav } from './BottomNav'
import { cn } from '@/lib/utils'

interface AppShellProps {
  children: ReactNode
  title?: string
  showBack?: boolean
  headerRight?: ReactNode
}

export function AppShell({ children, title, showBack, headerRight }: AppShellProps) {
  const [fabOpen, setFabOpen] = useState(false)
  const router = useRouter()

  const fabActions = [
    {
      label: 'Add manually',
      icon: Plus,
      href: '/transactions/add',
      color: 'bg-[#0F3460]',
    },
    {
      label: 'Add by voice',
      icon: Mic,
      href: '/transactions/add?mode=voice',
      color: 'bg-[#E94560]',
    },
    {
      label: 'Upload receipt',
      icon: Receipt,
      href: '/transactions/add?mode=receipt',
      color: 'bg-emerald-500',
    },
  ]

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-[#F8FAFC] border-b border-gray-100">
        <div className="flex items-center justify-between px-4 py-3 max-w-lg mx-auto">
          <div className="flex items-center gap-3">
            {showBack && (
              <button
                onClick={() => router.back()}
                className="p-2 hover:bg-gray-100 rounded-xl transition-colors -ml-2"
              >
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                  <path d="M12.5 15L7.5 10L12.5 5" stroke="#374151" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            )}
            {!showBack && (
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 bg-[#0F3460] rounded-lg flex items-center justify-center">
                  <span className="text-white text-xs font-bold">FF</span>
                </div>
                <span className="text-[#0F3460] font-bold text-lg">FlowFund</span>
              </div>
            )}
            {title && showBack && (
              <h1 className="font-semibold text-gray-900 text-base">{title}</h1>
            )}
          </div>
          <div className="flex items-center gap-2">
            {headerRight}
            <button className="p-2 hover:bg-gray-100 rounded-xl transition-colors relative">
              <Bell size={20} className="text-gray-600" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#E94560] rounded-full" />
            </button>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 pb-24 max-w-lg mx-auto w-full">
        {children}
      </main>

      {/* FAB */}
      <div className="fixed bottom-20 right-4 z-50">
        {/* Mini actions */}
        {fabOpen && (
          <div className="flex flex-col gap-3 mb-3 items-end">
            {fabActions.map((action) => (
              <Link
                key={action.href}
                href={action.href}
                onClick={() => setFabOpen(false)}
                className="flex items-center gap-3"
              >
                <span className="bg-white shadow-md rounded-xl px-3 py-2 text-sm font-medium text-gray-700 whitespace-nowrap">
                  {action.label}
                </span>
                <div className={cn('w-11 h-11 rounded-full flex items-center justify-center shadow-lg', action.color)}>
                  <action.icon size={20} className="text-white" />
                </div>
              </Link>
            ))}
          </div>
        )}

        {/* Main FAB */}
        <button
          onClick={() => setFabOpen(!fabOpen)}
          className={cn(
            'w-14 h-14 rounded-full shadow-xl flex items-center justify-center transition-all duration-200',
            fabOpen ? 'bg-gray-700 rotate-45' : 'bg-[#0F3460]'
          )}
        >
          {fabOpen ? (
            <X size={24} className="text-white" />
          ) : (
            <Plus size={24} className="text-white" />
          )}
        </button>
      </div>

      {/* FAB overlay */}
      {fabOpen && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setFabOpen(false)}
        />
      )}

      {/* Bottom Nav */}
      <BottomNav />
    </div>
  )
}
