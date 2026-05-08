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

  const budget = await prisma.budget.findFirst({
    where: { id, userId: session.user.id },
  })

  if (!budget) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  const updated = await prisma.budget.update({
    where: { id },
    data: {
      name: body.name,
      monthlyLimit: body.monthlyLimit ? parseFloat(body.monthlyLimit) : undefined,
      alertAt70: body.alertAt70,
      alertAt90: body.alertAt90,
      alertAt100: body.alertAt100,
      isActive: body.isActive,
    },
    include: { category: true },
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
  const budget = await prisma.budget.findFirst({
    where: { id, userId: session.user.id },
  })

  if (!budget) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  await prisma.budget.delete({ where: { id } })
  return NextResponse.json({ success: true })
}
