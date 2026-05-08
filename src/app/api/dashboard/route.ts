import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { startOfMonth, endOfMonth, addDays } from 'date-fns'
import { calculateForecast } from '@/lib/forecast'

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const monthParam = searchParams.get('month')
  const targetDate = monthParam ? new Date(monthParam) : new Date()
  const monthStart = startOfMonth(targetDate)
  const monthEnd = endOfMonth(targetDate)
  const userId = session.user.id

  // Get all transactions for the month
  const transactions = await prisma.transaction.findMany({
    where: {
      userId,
      date: { gte: monthStart, lte: monthEnd },
    },
    include: { category: true },
  })

  const incomeTransactions = transactions.filter((t) => t.type === 'income')
  const expenseTransactions = transactions.filter((t) => t.type === 'expense')

  const monthlyIncome = incomeTransactions.reduce((sum, t) => sum + t.amount, 0)
  const monthlyExpenses = expenseTransactions.reduce((sum, t) => sum + t.amount, 0)
  const personalTotal = expenseTransactions.filter((t) => t.tag === 'personal').reduce((sum, t) => sum + t.amount, 0)
  const businessTotal = expenseTransactions.filter((t) => t.tag === 'business').reduce((sum, t) => sum + t.amount, 0)
  const availableBalance = monthlyIncome - monthlyExpenses

  // Top categories
  const categoryTotals: Record<string, { amount: number; icon: string; color: string; name: string }> = {}
  expenseTransactions.forEach((t) => {
    if (!categoryTotals[t.categoryId]) {
      categoryTotals[t.categoryId] = {
        amount: 0,
        icon: t.category.icon,
        color: t.category.color,
        name: t.category.name,
      }
    }
    categoryTotals[t.categoryId].amount += t.amount
  })

  const topCategories = Object.entries(categoryTotals)
    .sort(([, a], [, b]) => b.amount - a.amount)
    .slice(0, 3)
    .map(([, v]) => v)

  // Upcoming recurring (next 7 days)
  const next7Days = addDays(new Date(), 7)
  const allRecurring = await prisma.transaction.findMany({
    where: { userId, isRecurring: true },
    orderBy: { date: 'desc' },
  })

  const upcomingRecurring = allRecurring
    .filter((t) => {
      const transDay = new Date(t.date).getDate()
      const today = new Date().getDate()
      return transDay > today && transDay <= next7Days.getDate()
    })
    .slice(0, 5)
    .map((t) => ({
      name: t.note || 'Recurring',
      amount: t.amount,
      type: t.type,
      dueDate: t.date,
    }))

  // Needs review count
  const needsReviewCount = await prisma.transaction.count({
    where: { userId, tag: 'needs_review' },
  })

  // Tax reserve
  const taxReserve = await prisma.taxReserve.findUnique({
    where: { userId },
  })

  // Budget alerts (budgets >= 70%)
  const budgets = await prisma.budget.findMany({
    where: { userId, isActive: true },
    include: { category: true },
  })

  const budgetAlerts = []
  for (const budget of budgets) {
    let spent = 0
    if (budget.scope === 'category' && budget.categoryId) {
      spent = expenseTransactions
        .filter((t) => t.categoryId === budget.categoryId)
        .reduce((sum, t) => sum + t.amount, 0)
    } else if (budget.scope === 'personal_total') {
      spent = personalTotal
    } else if (budget.scope === 'business_total') {
      spent = businessTotal
    }

    const percentage = (spent / budget.monthlyLimit) * 100
    if (percentage >= 70) {
      budgetAlerts.push({
        name: budget.name,
        percentage,
        used: spent,
        limit: budget.monthlyLimit,
      })
    }
  }

  // Safe to spend
  let safeToSpend = availableBalance
  try {
    const forecast = await calculateForecast(userId)
    safeToSpend = forecast.safeToSpend
  } catch {
    // fallback
  }

  return NextResponse.json({
    monthlyIncome,
    monthlyExpenses,
    personalTotal,
    businessTotal,
    availableBalance,
    safeToSpend,
    topCategories,
    upcomingRecurring,
    needsReviewCount,
    taxReserve: taxReserve
      ? {
          estimatedOwed: taxReserve.estimatedOwedYtd,
          reserved: taxReserve.amountReserved,
          gap: taxReserve.reserveGap,
          taxRate: taxReserve.taxRate,
        }
      : null,
    budgetAlerts,
  })
}
