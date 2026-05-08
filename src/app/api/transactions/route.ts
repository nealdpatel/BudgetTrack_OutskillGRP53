import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { startOfMonth, endOfMonth } from 'date-fns'

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const month = searchParams.get('month')
  const type = searchParams.get('type')
  const tag = searchParams.get('tag')
  const limit = parseInt(searchParams.get('limit') || '100')

  const where: Record<string, unknown> = { userId: session.user.id }

  if (month) {
    const date = new Date(month)
    where.date = {
      gte: startOfMonth(date),
      lte: endOfMonth(date),
    }
  }
  if (type) where.type = type
  if (tag) where.tag = tag

  const transactions = await prisma.transaction.findMany({
    where,
    include: {
      category: true,
      client: true,
    },
    orderBy: { date: 'desc' },
    take: limit,
  })

  return NextResponse.json(transactions)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await req.json()
    const {
      amount,
      type,
      categoryId,
      tag,
      date,
      note,
      clientId,
      receiptId,
      voiceEntryId,
      isRecurring,
      recurrenceFrequency,
      isTaxDeductible,
      isPending,
    } = body

    const transaction = await prisma.transaction.create({
      data: {
        userId: session.user.id,
        amount: parseFloat(amount),
        type,
        categoryId,
        tag,
        date: new Date(date),
        note,
        clientId: clientId || null,
        receiptId: receiptId || null,
        voiceEntryId: voiceEntryId || null,
        isRecurring: isRecurring || false,
        recurrenceFrequency: recurrenceFrequency || null,
        isTaxDeductible: isTaxDeductible ?? null,
        isPending: isPending || false,
      },
      include: { category: true, client: true },
    })

    // Check budget alerts
    const alerts = await checkBudgetAlerts(session.user.id, transaction.amount, transaction.type, transaction.categoryId, transaction.tag)

    return NextResponse.json({ transaction, alerts })
  } catch (error) {
    console.error('Create transaction error:', error)
    return NextResponse.json({ error: 'Failed to create transaction' }, { status: 500 })
  }
}

async function checkBudgetAlerts(
  userId: string,
  newAmount: number,
  type: string,
  categoryId: string,
  tag: string
) {
  if (type !== 'expense') return []

  const budgets = await prisma.budget.findMany({
    where: { userId, isActive: true },
    include: { category: true },
  })

  const now = new Date()
  const monthStart = startOfMonth(now)
  const monthEnd = endOfMonth(now)

  const alerts = []

  for (const budget of budgets) {
    let totalSpent = 0

    if (budget.scope === 'category' && budget.categoryId) {
      if (budget.categoryId !== categoryId) continue
      const transactions = await prisma.transaction.findMany({
        where: {
          userId,
          type: 'expense',
          categoryId: budget.categoryId,
          date: { gte: monthStart, lte: monthEnd },
        },
      })
      totalSpent = transactions.reduce((sum, t) => sum + t.amount, 0)
    } else if (budget.scope === 'personal_total') {
      if (tag !== 'personal') continue
      const transactions = await prisma.transaction.findMany({
        where: {
          userId,
          type: 'expense',
          tag: 'personal',
          date: { gte: monthStart, lte: monthEnd },
        },
      })
      totalSpent = transactions.reduce((sum, t) => sum + t.amount, 0)
    } else if (budget.scope === 'business_total') {
      if (tag !== 'business') continue
      const transactions = await prisma.transaction.findMany({
        where: {
          userId,
          type: 'expense',
          tag: 'business',
          date: { gte: monthStart, lte: monthEnd },
        },
      })
      totalSpent = transactions.reduce((sum, t) => sum + t.amount, 0)
    }

    const percentage = (totalSpent / budget.monthlyLimit) * 100
    const previousPercentage = ((totalSpent - newAmount) / budget.monthlyLimit) * 100

    if (budget.alertAt100 && percentage >= 100 && previousPercentage < 100) {
      alerts.push({ budgetName: budget.name, percentage: 100, used: totalSpent, limit: budget.monthlyLimit })
    } else if (budget.alertAt90 && percentage >= 90 && previousPercentage < 90) {
      alerts.push({ budgetName: budget.name, percentage: 90, used: totalSpent, limit: budget.monthlyLimit })
    } else if (budget.alertAt70 && percentage >= 70 && previousPercentage < 70) {
      alerts.push({ budgetName: budget.name, percentage: 70, used: totalSpent, limit: budget.monthlyLimit })
    }
  }

  return alerts
}
