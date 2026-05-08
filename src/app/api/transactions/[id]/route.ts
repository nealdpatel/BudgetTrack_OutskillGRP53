import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/db'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await params
  const transaction = await prisma.transaction.findFirst({
    where: { id, userId: session.user.id },
    include: { category: true, client: true },
  })

  if (!transaction) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  return NextResponse.json(transaction)
}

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

  const transaction = await prisma.transaction.findFirst({
    where: { id, userId: session.user.id },
  })

  if (!transaction) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  const updated = await prisma.transaction.update({
    where: { id },
    data: {
      amount: body.amount !== undefined ? parseFloat(body.amount) : undefined,
      type: body.type,
      categoryId: body.categoryId,
      tag: body.tag,
      date: body.date ? new Date(body.date) : undefined,
      note: body.note,
      clientId: body.clientId || null,
      isRecurring: body.isRecurring,
      recurrenceFrequency: body.recurrenceFrequency || null,
      isTaxDeductible: body.isTaxDeductible ?? null,
      isPending: body.isPending,
    },
    include: { category: true, client: true },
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
  const transaction = await prisma.transaction.findFirst({
    where: { id, userId: session.user.id },
  })

  if (!transaction) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  await prisma.transaction.delete({ where: { id } })
  return NextResponse.json({ success: true })
}
