import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { startOfMonth, endOfMonth } from 'date-fns'

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { amount, type, categoryId, tag } = await req.json()

  if (type !== 'expense') {
    return NextResponse.json({ alerts: [] })
  }

  const userId = session.user.id
  const now = new Date()
  const monthStart = startOfMonth(now)
  const monthEnd = endOfMonth(now)

  const budgets = await prisma.budget.findMany({
    where: { userId, isActive: true },
  })

  const alerts = []

  for (const budget of budgets) {
    let spent = 0

    if (budget.scope === 'category' && budget.categoryId) {
      if (budget.categoryId !== categoryId) continue
      const transactions = await prisma.transaction.findMany({
        where: { userId, type: 'expense', categoryId: budget.categoryId, date: { gte: monthStart, lte: monthEnd } },
      })
      spent = transactions.reduce((sum, t) => sum + t.amount, 0)
    } else if (budget.scope === 'personal_total') {
      if (tag !== 'personal') continue
      const transactions = await prisma.transaction.findMany({
        where: { userId, type: 'expense', tag: 'personal', date: { gte: monthStart, lte: monthEnd } },
      })
      spent = transactions.reduce((sum, t) => sum + t.amount, 0)
    } else if (budget.scope === 'business_total') {
      if (tag !== 'business') continue
      const transactions = await prisma.transaction.findMany({
        where: { userId, type: 'expense', tag: 'business', date: { gte: monthStart, lte: monthEnd } },
      })
      spent = transactions.reduce((sum, t) => sum + t.amount, 0)
    }

    const afterAmount = spent + parseFloat(amount)
    const percentage = (afterAmount / budget.monthlyLimit) * 100
    const beforePercentage = (spent / budget.monthlyLimit) * 100

    if (budget.alertAt100 && percentage >= 100 && beforePercentage < 100) {
      alerts.push({ budgetName: budget.name, percentage: 100, used: afterAmount, limit: budget.monthlyLimit })
    } else if (budget.alertAt90 && percentage >= 90 && beforePercentage < 90) {
      alerts.push({ budgetName: budget.name, percentage: 90, used: afterAmount, limit: budget.monthlyLimit })
    } else if (budget.alertAt70 && percentage >= 70 && beforePercentage < 70) {
      alerts.push({ budgetName: budget.name, percentage: 70, used: afterAmount, limit: budget.monthlyLimit })
    }
  }

  return NextResponse.json({ alerts })
}
