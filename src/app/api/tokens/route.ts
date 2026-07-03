import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { startOfDay, endOfDay } from 'date-fns'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const doctorId = searchParams.get('doctorId')

  const today = new Date()
  const where: Record<string, unknown> = {
    visitDate: { gte: startOfDay(today), lte: endOfDay(today) },
  }
  if (doctorId) where.doctorId = doctorId

  const visits = await db.oPDVisit.findMany({
    where,
    include: { patient: true, doctor: true },
    orderBy: { tokenNumber: 'asc' },
  })

  const waiting = visits.filter((v) => v.status === 'waiting')
  const inConsultation = visits.filter((v) => v.status === 'in_consultation')
  const completed = visits.filter((v) => v.status === 'completed')

  return NextResponse.json({ all: visits, waiting, inConsultation, completed, current: inConsultation[0] || waiting[0] || null })
}