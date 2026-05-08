'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'

const STEPS = ['occupation', 'country', 'currency', 'tax'] as const
type Step = typeof STEPS[number]

const OCCUPATIONS = [
  'Freelance Designer',
  'Freelance Developer',
  'Freelance Writer/Content Creator',
  'Freelance Photographer/Videographer',
  'Freelance Consultant',
  'Freelance Marketer',
  'Independent Contractor',
  'Gig Worker',
  'Other Freelancer',
]

const COUNTRIES = [
  { value: 'US', label: '🇺🇸 United States' },
  { value: 'GB', label: '🇬🇧 United Kingdom' },
  { value: 'CA', label: '🇨🇦 Canada' },
  { value: 'AU', label: '🇦🇺 Australia' },
  { value: 'DE', label: '🇩🇪 Germany' },
  { value: 'FR', label: '🇫🇷 France' },
  { value: 'IN', label: '🇮🇳 India' },
  { value: 'SG', label: '🇸🇬 Singapore' },
  { value: 'AE', label: '🇦🇪 UAE' },
  { value: 'OTHER', label: '🌍 Other' },
]

const CURRENCIES = [
  { value: 'USD', label: '$ USD — US Dollar' },
  { value: 'EUR', label: '€ EUR — Euro' },
  { value: 'GBP', label: '£ GBP — British Pound' },
  { value: 'CAD', label: '$ CAD — Canadian Dollar' },
  { value: 'AUD', label: '$ AUD — Australian Dollar' },
  { value: 'INR', label: '₹ INR — Indian Rupee' },
  { value: 'SGD', label: '$ SGD — Singapore Dollar' },
]

export default function OnboardingPage() {
  const router = useRouter()
  const [step, setStep] = useState<Step>('occupation')
  const [occupation, setOccupation] = useState('')
  const [country, setCountry] = useState('US')
  const [currency, setCurrency] = useState('USD')
  const [taxRate, setTaxRate] = useState('25')
  const [loading, setLoading] = useState(false)

  const stepIndex = STEPS.indexOf(step)
  const progress = ((stepIndex + 1) / STEPS.length) * 100

  async function finish() {
    setLoading(true)
    // Save settings via a simple PATCH to user settings
    // For now, navigate to dashboard
    router.push('/dashboard')
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col px-6 py-8 max-w-md mx-auto w-full">
      {/* Progress */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-gray-600">
            Step {stepIndex + 1} of {STEPS.length}
          </span>
          <span className="text-sm text-gray-400">{Math.round(progress)}%</span>
        </div>
        <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-[#0F3460] rounded-full transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div className="flex-1">
        {step === 'occupation' && (
          <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">What do you do?</h1>
            <p className="text-gray-500 text-sm mb-6">This helps us tailor expense categories for you.</p>
            <div className="grid grid-cols-1 gap-2">
              {OCCUPATIONS.map((occ) => (
                <button
                  key={occ}
                  type="button"
                  onClick={() => setOccupation(occ)}
                  className={`text-left px-4 py-3 rounded-xl border text-sm font-medium transition-all ${
                    occupation === occ
                      ? 'border-[#0F3460] bg-blue-50 text-[#0F3460]'
                      : 'border-gray-200 text-gray-700 hover:border-gray-300'
                  }`}
                >
                  {occ}
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 'country' && (
          <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Where are you based?</h1>
            <p className="text-gray-500 text-sm mb-6">This helps with tax calculations and currency defaults.</p>
            <Select
              label="Country"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              options={COUNTRIES}
            />
          </div>
        )}

        {step === 'currency' && (
          <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Your base currency?</h1>
            <p className="text-gray-500 text-sm mb-6">We'll show all amounts in this currency by default.</p>
            <div className="space-y-2">
              {CURRENCIES.map((cur) => (
                <button
                  key={cur.value}
                  type="button"
                  onClick={() => setCurrency(cur.value)}
                  className={`w-full text-left px-4 py-3.5 rounded-xl border text-sm font-medium transition-all ${
                    currency === cur.value
                      ? 'border-[#0F3460] bg-blue-50 text-[#0F3460]'
                      : 'border-gray-200 text-gray-700 hover:border-gray-300'
                  }`}
                >
                  {cur.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 'tax' && (
          <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">What's your tax rate?</h1>
            <p className="text-gray-500 text-sm mb-2">
              As a freelancer, you need to set aside money for taxes. Enter your estimated effective tax rate.
            </p>
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 mb-6">
              <p className="text-xs text-amber-700">
                💡 Common rates: US freelancers ~25-30%, UK ~20-40%, Germany ~14-45%. Check with a local accountant.
              </p>
            </div>
            <Input
              label="Tax Rate (%)"
              type="number"
              min="0"
              max="100"
              step="0.5"
              value={taxRate}
              onChange={(e) => setTaxRate(e.target.value)}
              hint="We'll help you track how much to reserve from every payment"
            />

            {/* Common presets */}
            <div className="flex gap-2 mt-3">
              {['15', '20', '25', '30', '35'].map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => setTaxRate(rate)}
                  className={`flex-1 py-2 rounded-xl border text-sm font-medium transition-all ${
                    taxRate === rate
                      ? 'border-[#0F3460] bg-blue-50 text-[#0F3460]'
                      : 'border-gray-200 text-gray-600'
                  }`}
                >
                  {rate}%
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Navigation */}
      <div className="flex gap-3 mt-8">
        {stepIndex > 0 && (
          <Button
            type="button"
            variant="secondary"
            fullWidth
            onClick={() => setStep(STEPS[stepIndex - 1])}
          >
            Back
          </Button>
        )}
        <Button
          type="button"
          fullWidth
          loading={loading}
          onClick={() => {
            if (stepIndex < STEPS.length - 1) {
              setStep(STEPS[stepIndex + 1])
            } else {
              finish()
            }
          }}
        >
          {stepIndex < STEPS.length - 1 ? 'Continue' : "Let's go!"}
        </Button>
      </div>
    </div>
  )
}
