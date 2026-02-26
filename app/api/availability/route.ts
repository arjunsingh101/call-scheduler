import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'

export async function GET(req: NextRequest) {
  const auth = getAuthUser(req)
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const userId = searchParams.get('userId') || auth.userId

  // Sales users can only see their own
  if (auth.role === 'SALES' && userId !== auth.userId) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const availability = await prisma.availability.findMany({
    where: { userId },
    orderBy: { dayOfWeek: 'asc' }
  })

  return NextResponse.json(availability)
}

export async function PUT(req: NextRequest) {
  const auth = getAuthUser(req)
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const { schedules } = body // Array of { dayOfWeek, startTime, endTime, isActive, timezone }

  const userId = auth.userId

  const results = await Promise.all(
    schedules.map((s: any) =>
      prisma.availability.upsert({
        where: { userId_dayOfWeek: { userId, dayOfWeek: s.dayOfWeek } },
        update: { startTime: s.startTime, endTime: s.endTime, isActive: s.isActive, timezone: s.timezone },
        create: { userId, dayOfWeek: s.dayOfWeek, startTime: s.startTime, endTime: s.endTime, isActive: s.isActive ?? true, timezone: s.timezone || 'UTC' }
      })
    )
  )

  return NextResponse.json(results)
}
