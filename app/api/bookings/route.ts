import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { findAvailableSalesUser, checkBookingConflict } from '@/lib/scheduler'
import { sendBookingConfirmation, sendWebhook } from '@/lib/email'

export async function GET(req: NextRequest) {
  try {
    const auth = getAuthUser(req)
    if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { searchParams } = new URL(req.url)
    const salesUserId = searchParams.get('salesUserId')
    const date = searchParams.get('date')
    const status = searchParams.get('status')
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '50')

    const where: any = { organizationId: auth.organizationId }

    if (auth.role === 'SALES') {
      where.assignedUserId = auth.userId
    } else if (salesUserId) {
      where.assignedUserId = salesUserId
    }

    if (date) {
      const start = new Date(date)
      start.setHours(0, 0, 0, 0)
      const end = new Date(date)
      end.setHours(23, 59, 59, 999)
      where.startTime = { gte: start, lte: end }
    }

    if (status) where.status = status

    const [bookings, total] = await Promise.all([
      prisma.booking.findMany({
        where,
        include: { assignedUser: { select: { id: true, name: true, email: true } } },
        orderBy: { startTime: 'desc' },
        skip: (page - 1) * limit,
        take: limit
      }),
      prisma.booking.count({ where })
    ])

    return NextResponse.json({ bookings, total, page, limit })
  } catch (err) {
    return NextResponse.json({ error: 'Failed to fetch bookings' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { organizationId, customerName, customerEmail, customerPhone, notes, startTime, endTime, timezone } = body

    if (!organizationId || !customerName || !customerEmail || !startTime || !endTime) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const start = new Date(startTime)
    const end = new Date(endTime)

    if (start <= new Date()) {
      return NextResponse.json({ error: 'Cannot book in the past' }, { status: 400 })
    }

    const assignedUserId = await findAvailableSalesUser(organizationId, start, end)
    if (!assignedUserId) {
      return NextResponse.json({ error: 'No available sales representatives for this time slot' }, { status: 409 })
    }

    const hasConflict = await checkBookingConflict(assignedUserId, start, end)
    if (hasConflict) {
      return NextResponse.json({ error: 'Time slot no longer available' }, { status: 409 })
    }

    const org = await prisma.organization.findUnique({ where: { id: organizationId } })
    const salesUser = await prisma.user.findUnique({ where: { id: assignedUserId } })

    const booking = await prisma.booking.create({
      data: {
        organizationId,
        assignedUserId,
        customerName,
        customerEmail,
        customerPhone,
        notes,
        startTime: start,
        endTime: end,
        timezone: timezone || 'UTC',
        status: 'CONFIRMED'
      },
      include: { assignedUser: { select: { id: true, name: true, email: true } } }
    })

    // Send confirmation email async
    sendBookingConfirmation({
      customerName,
      customerEmail,
      startTime: start,
      endTime: end,
      assignedUserName: salesUser?.name || 'Sales Team',
      organizationName: org?.name || 'Our Team'
    }).catch(console.error)

    // Fire webhooks async
    const webhooks = await prisma.webhookEndpoint.findMany({
      where: { organizationId, isActive: true }
    })
    for (const wh of webhooks) {
      if (wh.events.includes('booking.created')) {
        sendWebhook(wh.url, wh.secret, { event: 'booking.created', booking }).catch(console.error)
      }
    }

    return NextResponse.json({ booking }, { status: 201 })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: 'Failed to create booking' }, { status: 500 })
  }
}
