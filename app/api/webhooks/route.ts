import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { randomUUID } from 'crypto'

export async function GET(req: NextRequest) {
  const auth = getAuthUser(req)
  if (!auth || auth.role !== 'ADMIN') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const webhooks = await prisma.webhookEndpoint.findMany({
    where: { organizationId: auth.organizationId }
  })
  return NextResponse.json(webhooks)
}

export async function POST(req: NextRequest) {
  const auth = getAuthUser(req)
  if (!auth || auth.role !== 'ADMIN') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const body = await req.json()
  const { url, events } = body

  const webhook = await prisma.webhookEndpoint.create({
    data: {
      organizationId: auth.organizationId,
      url,
      secret: randomUUID(),
      events: events || ['booking.created', 'booking.cancelled']
    }
  })

  return NextResponse.json(webhook, { status: 201 })
}
