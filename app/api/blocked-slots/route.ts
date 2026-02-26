import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'

export async function GET(req: NextRequest) {
  const auth = getAuthUser(req)
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const slots = await prisma.blockedSlot.findMany({
    where: { userId: auth.userId, endTime: { gte: new Date() } },
    orderBy: { startTime: 'asc' }
  })
  return NextResponse.json(slots)
}

export async function POST(req: NextRequest) {
  const auth = getAuthUser(req)
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const { startTime, endTime, reason } = body

  const slot = await prisma.blockedSlot.create({
    data: { userId: auth.userId, startTime: new Date(startTime), endTime: new Date(endTime), reason }
  })
  return NextResponse.json(slot, { status: 201 })
}

export async function DELETE(req: NextRequest) {
  const auth = getAuthUser(req)
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })

  await prisma.blockedSlot.deleteMany({ where: { id, userId: auth.userId } })
  return NextResponse.json({ success: true })
}
