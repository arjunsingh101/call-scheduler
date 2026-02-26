import { NextRequest, NextResponse } from 'next/server'
import { getAuthUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(req: NextRequest) {
  const user = getAuthUser(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const dbUser = await prisma.user.findUnique({
    where: { id: user.userId },
    include: { organization: true }
  })
  if (!dbUser) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const { password, ...safe } = dbUser
  return NextResponse.json(safe)
}
