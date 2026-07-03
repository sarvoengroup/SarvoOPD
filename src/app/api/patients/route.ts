import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { generateNumber, getSetting } from '@/lib/settings'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const page = parseInt(searchParams.get('page') || '1')
  const limit = parseInt(searchParams.get('limit') || '20')
  const search = searchParams.get('search') || ''

  const where: Record<string, unknown> = { isActive: true }
  if (search) {
    where.OR = [
      { name: { contains: search } },
      { uhid: { contains: search } },
      { mobileNumber: { contains: search } },
    ]
  }

  const [patients, total] = await Promise.all([
    db.patient.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.patient.count({ where }),
  ])

  return NextResponse.json({ patients, total, page, limit })
}

export async function POST(request: NextRequest) {
  try {
    const data = await request.json()

    // Check duplicate mobile
    if (data.mobileNumber) {
      const existing = await db.patient.findFirst({
        where: { mobileNumber: data.mobileNumber, isActive: true },
      })
      if (existing) {
        return NextResponse.json(
          { error: 'A patient with this mobile number already exists', existingPatientId: existing.id },
          { status: 409 }
        )
      }
    }

    const uhid = await generateNumber('UHID', 'current_uhid_number')
    const patient = await db.patient.create({ data: { ...data, uhid } })

    return NextResponse.json(patient, { status: 201 })
  } catch (error) {
    console.error('Error creating patient:', error)
    return NextResponse.json({ error: 'Failed to create patient' }, { status: 500 })
  }
}