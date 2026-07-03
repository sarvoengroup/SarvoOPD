import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { generateNumber } from '@/lib/settings'
import { startOfDay, endOfDay } from 'date-fns'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const date = searchParams.get('date')
  const status = searchParams.get('status')
  const doctorId = searchParams.get('doctorId')

  const where: Record<string, unknown> = {}
  if (date) {
    where.visitDate = { gte: startOfDay(new Date(date)), lte: endOfDay(new Date(date)) }
  } else {
    where.visitDate = { gte: startOfDay(new Date()), lte: endOfDay(new Date()) }
  }
  if (status) where.status = status
  if (doctorId) where.doctorId = doctorId

  const visits = await db.oPDVisit.findMany({
    where,
    include: { patient: true, doctor: true, department: true },
    orderBy: [{ tokenNumber: 'asc' }, { visitDate: 'asc' }],
  })

  return NextResponse.json(visits)
}

export async function POST(request: NextRequest) {
  try {
    const data = await request.json()
    const opdNumber = await generateNumber('OPD', 'current_opd_number')

    // Get next token for today
    const today = startOfDay(new Date())
    const todayVisits = await db.oPDVisit.count({
      where: {
        visitDate: { gte: today, lte: endOfDay(new Date()) },
      },
    })

    const visit = await db.oPDVisit.create({
      data: {
        ...data,
        opdNumber,
        tokenNumber: todayVisits + 1,
        visitDate: new Date(),
        status: 'waiting',
        consultationFee: data.consultationFee || 0,
      },
      include: { patient: true, doctor: true, department: true },
    })

    return NextResponse.json(visit, { status: 201 })
  } catch (error) {
    console.error('Error creating visit:', error)
    return NextResponse.json({ error: 'Failed to create visit' }, { status: 500 })
  }
}