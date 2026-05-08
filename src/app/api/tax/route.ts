import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/db'
import { startOfYear } from 'date-fns'

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const taxReserve = await prisma.taxReserve.findUnique({
    where: { userId: session.user.id },
  })

  if (!taxReserve) {
    return NextResponse.json(null)
  }

  // Recalculate estimated owed YTD
  const yearStart = startOfYear(new Date())
  const incomeYtd = await prisma.transaction.findMany({
    where: {
      userId: session.user.id,
      type: 'income',
      date: { gte: yearStart },
    },
  })

  const totalIncomeYtd = incomeYtd.reduce((sum, t) => sum + t.amount, 0)
  const estimatedOwedYtd = totalIncomeYtd * (taxReserve.taxRate / 100)
  const reserveGap = estimatedOwedYtd - taxReserve.amountReserved

  await prisma.taxReserve.update({
    where: { id: taxReserve.id },
    data: {
      estimatedOwedYtd,
      reserveGap,
      lastUpdated: new Date(),
    },
  })

  return NextResponse.json({
    ...taxReserve,
    estimatedOwedYtd,
    reserveGap,
    totalIncomeYtd,
  })
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await req.json()
  const taxReserve = await prisma.taxReserve.create({
    data: {
      userId: session.user.id,
      taxRate: parseFloat(body.taxRate),
      amountReserved: parseFloat(body.amountReserved || 0),
    },
  })

  // Also update user's taxRate
  await prisma.user.update({
    where: { id: session.user.id },
    data: { taxRate: parseFloat(body.taxRate) },
  })

  return NextResponse.json(taxReserve)
}

export async function PUT(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await req.json()
  const existing = await prisma.taxReserve.findUnique({
    where: { userId: session.user.id },
  })

  if (!existing) {
    return NextResponse.json({ error: 'Tax reserve not found' }, { status: 404 })
  }

  const updated = await prisma.taxReserve.update({
    where: { userId: session.user.id },
    data: {
      taxRate: body.taxRate !== undefined ? parseFloat(body.taxRate) : undefined,
      amountReserved: body.amountReserved !== undefined ? parseFloat(body.amountReserved) : undefined,
      lastUpdated: new Date(),
    },
  })

  if (body.taxRate !== undefined) {
    await prisma.user.update({
      where: { id: session.user.id },
      data: { taxRate: parseFloat(body.taxRate) },
    })
  }

  return NextResponse.json(updated)
}
