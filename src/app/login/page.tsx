'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { signIn } from 'next-auth/react'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { Toggle } from '@/components/ui/Toggle'
import { Mail, Lock, User } from 'lucide-react'

export default function LoginPage() {
  const router = useRouter()
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const result = await signIn('credentials', {
      email,
      password,
      redirect: false,
    })

    if (result?.error) {
      setError('Invalid email or password')
      setLoading(false)
    } else {
      router.push('/dashboard')
    }
  }

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, displayName }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Registration failed')
        setLoading(false)
        return
      }

      // Auto-login after signup
      const loginResult = await signIn('credentials', {
        email,
        password,
        redirect: false,
      })

      if (loginResult?.error) {
        setError('Account created but login failed. Please try logging in.')
        setLoading(false)
      } else {
        router.push('/onboarding')
      }
    } catch {
      setError('Something went wrong')
      setLoading(false)
    }
  }

  async function handleDemoLogin() {
    setLoading(true)
    setError('')

    const result = await signIn('credentials', {
      email: 'demo@flowfund.app',
      password: 'demo123',
      redirect: false,
    })

    if (result?.error) {
      setError('Demo account not found. Please run the seed first.')
      setLoading(false)
    } else {
      router.push('/dashboard')
    }
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      {/* Hero */}
      <div className="bg-[#0F3460] px-6 pt-16 pb-10 text-white">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center">
            <span className="text-[#0F3460] font-bold text-lg">FF</span>
          </div>
          <span className="text-xl font-bold">FlowFund</span>
        </div>
        <h1 className="text-2xl font-bold mb-2">
          Your AI-powered<br />finance tracker
        </h1>
        <p className="text-blue-200 text-sm">
          Built for freelancers. Track income, expenses,<br />taxes and savings — all in one place.
        </p>
      </div>

      {/* Form */}
      <div className="flex-1 px-6 py-8 max-w-md mx-auto w-full">
        <div className="flex justify-center mb-6">
          <Toggle
            options={[
              { value: 'login', label: 'Log In' },
              { value: 'signup', label: 'Sign Up' },
            ]}
            value={mode}
            onChange={(v) => {
              setMode(v as 'login' | 'signup')
              setError('')
            }}
          />
        </div>

        <form onSubmit={mode === 'login' ? handleLogin : handleSignup} className="space-y-4">
          {mode === 'signup' && (
            <Input
              label="Full Name"
              type="text"
              placeholder="Alex Chen"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              leftIcon={<User size={16} />}
              required
            />
          )}

          <Input
            label="Email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            leftIcon={<Mail size={16} />}
            required
          />

          <Input
            label="Password"
            type="password"
            placeholder={mode === 'signup' ? 'Create a password' : 'Your password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            leftIcon={<Lock size={16} />}
            required
          />

          {error && (
            <p className="text-sm text-red-500 bg-red-50 rounded-xl px-4 py-2">{error}</p>
          )}

          <Button type="submit" fullWidth size="lg" loading={loading}>
            {mode === 'login' ? 'Log In' : 'Create Account'}
          </Button>
        </form>

        {/* Demo */}
        <div className="mt-6 text-center">
          <p className="text-sm text-gray-400 mb-3">or</p>
          <Button
            type="button"
            variant="outline"
            fullWidth
            onClick={handleDemoLogin}
            loading={loading}
          >
            Try Demo Account
          </Button>
          <p className="text-xs text-gray-400 mt-2">
            demo@flowfund.app / demo123
          </p>
        </div>

        {/* Features */}
        <div className="mt-8 grid grid-cols-2 gap-3">
          {[
            { icon: '🎙️', label: 'Voice entry' },
            { icon: '📸', label: 'Receipt OCR' },
            { icon: '📊', label: 'AI forecast' },
            { icon: '🛡️', label: 'Tax tracker' },
          ].map((f) => (
            <div key={f.label} className="flex items-center gap-2 bg-white rounded-xl p-3 shadow-sm">
              <span className="text-xl">{f.icon}</span>
              <span className="text-sm font-medium text-gray-700">{f.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
