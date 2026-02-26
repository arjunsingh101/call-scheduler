import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthUser } from '@/lib/auth'
import { hashPassword } from '@/lib/auth'

export async function GET(req: NextRequest) {
  const auth = getAuthUser(req)
  if (!auth || auth.role !== 'ADMIN') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const users = await prisma.user.findMany({
    where: { organizationId: auth.organizationId },
    select: { id: true, name: true, email: true, role: true, createdAt: true, availability: true },
    orderBy: { name: 'asc' }
  })
  return NextResponse.json(users)
}

export async function POST(req: NextRequest) {
  const auth = getAuthUser(req)
  if (!auth || auth.role !== 'ADMIN') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const body = await req.json()
  const { name, email, password, role } = body

  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) return NextResponse.json({ error: 'Email already exists' }, { status: 400 })

  const hashed = await hashPassword(password)
  const user = await prisma.user.create({
    data: { name, email, password: hashed, role: role || 'SALES', organizationId: auth.organizationId },
    select: { id: true, name: true, email: true, role: true, createdAt: true }
  })

  return NextResponse.json(user, { status: 201 })
}
