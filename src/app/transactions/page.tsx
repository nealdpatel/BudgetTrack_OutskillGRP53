import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { AppShell } from '@/components/layout/AppShell'
import { TransactionList } from '@/components/transactions/TransactionList'

export default async function TransactionsPage() {
  const session = await auth()
  if (!session?.user) redirect('/login')

  return (
    <AppShell title="Transactions">
      <div className="py-2">
        <h1 className="text-xl font-bold text-gray-900 px-4 pt-3 pb-1">Transactions</h1>
        <TransactionList />
      </div>
    </AppShell>
  )
}
