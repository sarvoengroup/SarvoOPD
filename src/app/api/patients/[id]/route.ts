import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  try {
    const patient = await db.patient.findUnique({
      where: { id },
      include: {
        opdVisits: {
          include: {
            doctor: true,
            department: true,
            prescriptions: { include: { medicines: true, doctor: true }, orderBy: { createdAt: 'desc' } },
            vitalSigns: { orderBy: { createdAt: 'desc' } },
            bills: { include: { payments: true }, orderBy: { createdAt: 'desc' } },
          },
          orderBy: { visitDate: 'desc' },
        },
        appointments: { include: { doctor: true }, orderBy: { appointmentDate: 'desc' } },
      },
    })
    if (!patient) return NextResponse.json({ error: 'Patient not found' }, { status: 404 })
    return NextResponse.json(patient)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch patient' }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  try {
    const data = await request.json()
    const patient = await db.patient.update({ where: { id }, data })
    return NextResponse.json(patient)
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update patient' }, { status: 500 })
  }
}