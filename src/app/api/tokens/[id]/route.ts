import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  try {
    const { action } = await request.json()

    if (action === 'start') {
      await db.oPDVisit.update({ where: { id }, data: { status: 'in_consultation' } })
    } else if (action === 'complete') {
      await db.oPDVisit.update({ where: { id }, data: { status: 'completed' } })
    } else if (action === 'recall') {
      await db.oPDVisit.update({ where: { id }, data: { status: 'waiting' } })
    }

    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}