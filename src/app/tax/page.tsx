import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { AppShell } from '@/components/layout/AppShell'
import { TaxReserveCard } from '@/components/tax/TaxReserveCard'

export default async function TaxPage() {
  const session = await auth()
  if (!session?.user) redirect('/login')

  return (
    <AppShell title="Tax Reserve" showBack>
      <div className="pt-3">
        <h1 className="text-xl font-bold text-gray-900 px-4 pb-2">Tax Reserve</h1>
        <TaxReserveCard />
      </div>
    </AppShell>
  )
}
