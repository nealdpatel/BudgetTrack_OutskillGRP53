import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { AppShell } from '@/components/layout/AppShell'
import { ForecastPage } from '@/components/forecast/ForecastPage'

export default async function Forecast() {
  const session = await auth()
  if (!session?.user) redirect('/login')

  return (
    <AppShell>
      <div className="pt-3">
        <h1 className="text-xl font-bold text-gray-900 px-4 pb-2">Cash Flow Forecast</h1>
        <ForecastPage />
      </div>
    </AppShell>
  )
}
