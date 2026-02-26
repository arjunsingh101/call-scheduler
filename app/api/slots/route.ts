import { NextRequest, NextResponse } from 'next/server'
import { getAvailableSlotsForOrg } from '@/lib/scheduler'

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const organizationId = searchParams.get('organizationId')
    const date = searchParams.get('date')
    const timezone = searchParams.get('timezone') || 'UTC'

    if (!organizationId || !date) {
      return NextResponse.json({ error: 'Missing organizationId or date' }, { status: 400 })
    }

    const slots = await getAvailableSlotsForOrg(organizationId, date, timezone)
    return NextResponse.json({ slots, date, organizationId })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: 'Failed to fetch slots' }, { status: 500 })
  }
}
