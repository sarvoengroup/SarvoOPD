import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const patientId = searchParams.get('patientId')
  const visitId = searchParams.get('visitId')

  const where: Record<string, unknown> = {}
  if (patientId) {
    where.visit = { patientId }
  } else if (visitId) {
    where.visitId = visitId
  }

  try {
    const vitals = await db.vitalSign.findMany({
      where,
      include: {
        visit: {
          select: {
            id: true,
            opdNumber: true,
            visitDate: true,
            doctor: { select: { name: true, qualification: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    })
    return NextResponse.json(vitals)
  } catch (error) {
    console.error('Error fetching vital signs:', error)
    return NextResponse.json({ error: 'Failed to fetch vital signs' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const data = await request.json()
    const { height, weight } = data
    let bmi: number | null = null
    if (height && weight) {
      const heightM = height / 100
      bmi = Math.round((weight / (heightM * heightM)) * 100) / 100
    }

    const vital = await db.vitalSign.create({
      data: { ...data, bmi },
    })

    return NextResponse.json(vital, { status: 201 })
  } catch (error) {
    console.error('Vital signs error:', error)
    return NextResponse.json({ error: 'Failed to save vital signs' }, { status: 500 })
  }
}