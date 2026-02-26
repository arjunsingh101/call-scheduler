import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'

export async function GET(req: NextRequest) {
  const auth = getAuthUser(req)
  if (!auth || auth.role !== 'ADMIN') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const teams = await prisma.team.findMany({
    where: { organizationId: auth.organizationId },
    include: {
      members: { include: { user: { select: { id: true, name: true, email: true } } } },
      _count: { select: { members: true } }
    }
  })
  return NextResponse.json(teams)
}

export async function POST(req: NextRequest) {
  const auth = getAuthUser(req)
  if (!auth || auth.role !== 'ADMIN') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const body = await req.json()
  const { name, memberIds } = body

  const team = await prisma.team.create({
    data: {
      name,
      organizationId: auth.organizationId,
      members: {
        create: (memberIds || []).map((userId: string) => ({ userId }))
      }
    },
    include: { members: { include: { user: { select: { id: true, name: true, email: true } } } } }
  })

  return NextResponse.json(team, { status: 201 })
}
