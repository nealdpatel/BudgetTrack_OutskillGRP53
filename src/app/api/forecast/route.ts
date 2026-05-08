import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { calculateForecast } from '@/lib/forecast'

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const forecast = await calculateForecast(session.user.id)
  return NextResponse.json(forecast)
}
