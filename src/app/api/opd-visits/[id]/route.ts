import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { startOfDay, endOfDay } from 'date-fns'

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  try {
    const data = await request.json()
    const visit = await db.oPDVisit.update({
      where: { id },
      data,
      include: { patient: true, doctor: true, department: true },
    })
    return NextResponse.json(visit)
  } catch {
    return NextResponse.json({ error: 'Failed to update visit' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  try {
    await db.oPDVisit.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Failed to delete visit' }, { status: 500 })
  }
}