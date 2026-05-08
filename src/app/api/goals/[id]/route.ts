import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/db'

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await params
  const body = await req.json()

  const goal = await prisma.savingsGoal.findFirst({
    where: { id, userId: session.user.id },
  })

  if (!goal) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  const updated = await prisma.savingsGoal.update({
    where: { id },
    data: {
      name: body.name,
      targetAmount: body.targetAmount ? parseFloat(body.targetAmount) : undefined,
      currentAmount: body.currentAmount !== undefined ? parseFloat(body.currentAmount) : undefined,
      targetDate: body.targetDate ? new Date(body.targetDate) : undefined,
      isComplete: body.isComplete,
    },
  })

  return NextResponse.json(updated)
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await params
  const goal = await prisma.savingsGoal.findFirst({
    where: { id, userId: session.user.id },
  })

  if (!goal) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  await prisma.savingsGoal.delete({ where: { id } })
  return NextResponse.json({ success: true })
}
