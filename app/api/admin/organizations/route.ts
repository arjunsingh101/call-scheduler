import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'

export async function GET(req: NextRequest) {
  const auth = getAuthUser(req)
  if (!auth || auth.role !== 'ADMIN') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const orgs = await prisma.organization.findMany({
    include: { _count: { select: { users: true, bookings: true } } }
  })
  return NextResponse.json(orgs)
}

export async function POST(req: NextRequest) {
  const auth = getAuthUser(req)
  if (!auth || auth.role !== 'ADMIN') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const body = await req.json()
  const { name, slug } = body

  const org = await prisma.organization.create({
    data: { name, slug }
  })
  return NextResponse.json(org, { status: 201 })
}
