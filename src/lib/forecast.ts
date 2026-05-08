import { prisma } from '@/lib/db'
import {
  startOfMonth,
  endOfMonth,
  getDaysInMonth,
  subDays,
} from 'date-fns'

export interface ForecastResult {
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

export async function calculateForecast(userId: string): Promise<ForecastResult> {
  const now = new Date()
  const monthStart = startOfMonth(now)
  const monthEnd = endOfMonth(now)
  const daysInMonth = getDaysInMonth(now)
  const daysPassed = now.getDate()
  const daysRemaining = daysInMonth - daysPassed

  // Get user tax rate
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { taxRate: true },
  })

  // Current month transactions
  const monthTransactions = await prisma.transaction.findMany({
    where: {
      userId,
      date: { gte: monthStart, lte: monthEnd },
      isPending: false,
    },
  })

  const incomeLogged = monthTransactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0)

  const expensesLogged = monthTransactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0)

  // Recurring transactions due before month end
  const recurringTransactions = await prisma.transaction.findMany({
    where: {
      userId,
      isRecurring: true,
    },
    orderBy: { date: 'desc' },
  })

  // Simplified: estimate recurring based on day of month patterns
  const recurringIncomeRemaining = recurringTransactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => {
      const transDay = new Date(t.date).getDate()
      if (transDay > daysPassed) return sum + t.amount
      return sum
    }, 0)

  const recurringExpensesRemaining = recurringTransactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => {
      const transDay = new Date(t.date).getDate()
      if (transDay > daysPassed) return sum + t.amount
      return sum
    }, 0)

  // 90-day average daily expenses
  const ninetyDaysAgo = subDays(now, 90)
  const last90DaysExpenses = await prisma.transaction.findMany({
    where: {
      userId,
      type: 'expense',
      date: { gte: ninetyDaysAgo, lt: monthStart },
      isRecurring: false,
    },
  })

  const totalNonRecurring90 = last90DaysExpenses.reduce((sum, t) => sum + t.amount, 0)
  const dailyAverage = totalNonRecurring90 / 90

  // Check data quality
  const firstTransaction = await prisma.transaction.findFirst({
    where: { userId },
    orderBy: { date: 'asc' },
  })

  let daysOfData = 0
  if (firstTransaction) {
    daysOfData = Math.floor(
      (now.getTime() - new Date(firstTransaction.date).getTime()) / (1000 * 60 * 60 * 24)
    )
  }

  let dataQualityFlag: 'sufficient' | 'limited' | 'insufficient' = 'insufficient'
  if (daysOfData >= 60) dataQualityFlag = 'sufficient'
  else if (daysOfData >= 14) dataQualityFlag = 'limited'

  const incomeProjected = incomeLogged + recurringIncomeRemaining
  const expensesProjected = expensesLogged + recurringExpensesRemaining + dailyAverage * daysRemaining
  const surplusProjected = incomeProjected - expensesProjected

  const taxRate = user?.taxRate ?? 0
  const taxReserveEstimate = taxRate > 0 ? incomeProjected * (taxRate / 100) : 0

  const safeToSpend = surplusProjected - taxReserveEstimate

  return {
    incomeLogged,
    incomeProjected,
    expensesLogged,
    expensesProjected,
    surplusProjected,
    taxReserveEstimate,
    safeToSpend,
    dataQualityFlag,
    daysOfData,
  }
}
