import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { startOfMonth, endOfMonth } from 'date-fns'

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const userId = session.user.id

  const budgets = await prisma.budget.findMany({
    where: { userId, isActive: true },
    include: { category: true },
    orderBy: { createdAt: 'desc' },
  })

  // Calculate current month spending for each budget
  const now = new Date()
  const monthStart = startOfMonth(now)
  const monthEnd = endOfMonth(now)

  const enriched = await Promise.all(
    budgets.map(async (budget) => {
      let spent = 0

      if (budget.scope === 'category' && budget.categoryId) {
        const transactions = await prisma.transaction.findMany({
          where: {
            userId,
            type: 'expense',
            categoryId: budget.categoryId,
            date: { gte: monthStart, lte: monthEnd },
          },
        })
        spent = transactions.reduce((sum, t) => sum + t.amount, 0)
      } else if (budget.scope === 'personal_total') {
        const transactions = await prisma.transaction.findMany({
          where: {
            userId,
            type: 'expense',
            tag: 'personal',
            date: { gte: monthStart, lte: monthEnd },
          },
        })
        spent = transactions.reduce((sum, t) => sum + t.amount, 0)
      } else if (budget.scope === 'business_total') {
        const transactions = await prisma.transaction.findMany({
          where: {
            userId,
            type: 'expense',
            tag: 'business',
            date: { gte: monthStart, lte: monthEnd },
          },
        })
        spent = transactions.reduce((sum, t) => sum + t.amount, 0)
      }

      return {
        ...budget,
        spent,
        percentage: (spent / budget.monthlyLimit) * 100,
      }
    })
  )

  return NextResponse.json(enriched)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await req.json()
  const budget = await prisma.budget.create({
    data: {
      userId: session.user.id,
      name: body.name,
      scope: body.scope,
      categoryId: body.categoryId || null,
      monthlyLimit: parseFloat(body.monthlyLimit),
      alertAt70: body.alertAt70 ?? true,
      alertAt90: body.alertAt90 ?? true,
      alertAt100: body.alertAt100 ?? true,
    },
    include: { category: true },
  })

  return NextResponse.json(budget)
}
