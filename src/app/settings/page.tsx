'use client'

import { useState } from 'react'
import { signOut, useSession } from 'next-auth/react'
import { AppShell } from '@/components/layout/AppShell'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import Link from 'next/link'
import {
  LogOut,
  Target,
  DollarSign,
  Shield,
  ChevronRight,
  User,
  BarChart3,
} from 'lucide-react'

export default function SettingsPage() {
  const { data: session } = useSession()
  const [signingOut, setSigningOut] = useState(false)

  async function handleSignOut() {
    setSigningOut(true)
    await signOut({ callbackUrl: '/login' })
  }

  const menuItems = [
    { href: '/budgets', icon: BarChart3, label: 'Budgets', desc: 'Set spending limits' },
    { href: '/goals', icon: Target, label: 'Savings Goals', desc: 'Track your targets' },
    { href: '/tax', icon: Shield, label: 'Tax Reserve', desc: 'Estimate & track taxes' },
  ]

  return (
    <AppShell>
      <div className="px-4 py-4 space-y-4">
        <h1 className="text-xl font-bold text-gray-900">Settings</h1>

        {/* Profile card */}
        <Card>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-[#0F3460] rounded-full flex items-center justify-center">
              <User size={22} className="text-white" />
            </div>
            <div>
              <p className="text-base font-semibold text-gray-900">
                {session?.user?.name || 'User'}
              </p>
              <p className="text-sm text-gray-500">{session?.user?.email}</p>
            </div>
          </div>
        </Card>

        {/* Navigation items */}
        <Card padding="none">
          {menuItems.map(({ href, icon: Icon, label, desc }, i) => (
            <Link key={href} href={href}>
              <div className={`flex items-center gap-3 px-4 py-3.5 hover:bg-gray-50 transition-colors ${
                i < menuItems.length - 1 ? 'border-b border-gray-100' : ''
              }`}>
                <div className="w-9 h-9 bg-blue-50 rounded-xl flex items-center justify-center">
                  <Icon size={18} className="text-[#0F3460]" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-gray-800">{label}</p>
                  <p className="text-xs text-gray-500">{desc}</p>
                </div>
                <ChevronRight size={16} className="text-gray-300" />
              </div>
            </Link>
          ))}
        </Card>

        {/* App info */}
        <Card>
          <h3 className="text-sm font-semibold text-gray-700 mb-3">About FlowFund</h3>
          <div className="space-y-2 text-xs text-gray-500">
            <p>Version 1.0.0 MVP</p>
            <p>AI-powered budget tracker for freelancers</p>
            <p>Built with Next.js 14, Prisma, OpenAI</p>
          </div>
        </Card>

        {/* AI features */}
        <Card>
          <h3 className="text-sm font-semibold text-gray-700 mb-3">AI Features</h3>
          <div className="space-y-3">
            {[
              { icon: '🎙️', label: 'Voice Entry', status: 'Active', desc: 'Whisper + GPT-4o parsing' },
              { icon: '📸', label: 'Receipt OCR', status: 'Active', desc: 'GPT-4o Vision extraction' },
              { icon: '📊', label: 'Smart Forecast', status: 'Active', desc: 'Based on your history' },
            ].map((f) => (
              <div key={f.label} className="flex items-center gap-3">
                <span className="text-xl">{f.icon}</span>
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-800">{f.label}</p>
                  <p className="text-xs text-gray-500">{f.desc}</p>
                </div>
                <span className="text-xs text-emerald-600 font-medium">{f.status}</span>
              </div>
            ))}
          </div>
        </Card>

        {/* Sign out */}
        <Button
          variant="danger"
          fullWidth
          onClick={handleSignOut}
          loading={signingOut}
        >
          <LogOut size={16} />
          Sign Out
        </Button>
      </div>
    </AppShell>
  )
}
