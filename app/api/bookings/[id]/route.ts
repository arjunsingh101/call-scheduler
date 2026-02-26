import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = getAuthUser(req)
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const booking = await prisma.booking.findFirst({
    where: { id: params.id, organizationId: auth.organizationId },
    include: { assignedUser: { select: { id: true, name: true, email: true } } }
  })

  if (!booking) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(booking)
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = getAuthUser(req)
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const { status, notes } = body

  const booking = await prisma.booking.findFirst({
    where: { id: params.id, organizationId: auth.organizationId }
  })
  if (!booking) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const updated = await prisma.booking.update({
    where: { id: params.id },
    data: { ...(status && { status }), ...(notes !== undefined && { notes }) },
    include: { assignedUser: { select: { id: true, name: true, email: true } } }
  })

  return NextResponse.json(updated)
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = getAuthUser(req)
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const booking = await prisma.booking.findFirst({
    where: { id: params.id, organizationId: auth.organizationId }
  })
  if (!booking) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  await prisma.booking.update({
    where: { id: params.id },
    data: { status: 'CANCELLED' }
  })

  return NextResponse.json({ success: true })
}
