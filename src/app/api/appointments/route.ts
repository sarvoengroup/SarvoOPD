import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { startOfDay, endOfDay } from 'date-fns'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const date = searchParams.get('date')

  const where: Record<string, unknown> = {}
  if (date) {
    const dayStart = startOfDay(new Date(date))
    const dayEnd = endOfDay(new Date(date))
    where.appointmentDate = { gte: dayStart, lte: dayEnd }
  } else {
    const today = new Date()
    where.appointmentDate = { gte: startOfDay(today), lte: endOfDay(today) }
  }

  try {
    const appointments = await db.appointment.findMany({
      where,
      include: { patient: true, doctor: { include: { department: true } } },
      orderBy: [{ appointmentTime: 'asc' }, { createdAt: 'desc' }],
    })
    return NextResponse.json(appointments)
  } catch (error) {
    console.error('Error fetching appointments:', error)
    return NextResponse.json({ error: 'Failed to fetch appointments' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const data = await request.json()
    const { patientId, doctorId, appointmentDate, appointmentTime, notes } = data

    if (!patientId || !doctorId || !appointmentDate || !appointmentTime) {
      return NextResponse.json(
        { error: 'Patient, doctor, date, and time are required' },
        { status: 400 }
      )
    }

    const appointment = await db.appointment.create({
      data: {
        patientId,
        doctorId,
        appointmentDate: new Date(appointmentDate),
        appointmentTime,
        notes: notes || null,
        status: 'scheduled',
      },
      include: { patient: true, doctor: true },
    })

    return NextResponse.json(appointment, { status: 201 })
  } catch (error) {
    console.error('Error creating appointment:', error)
    return NextResponse.json({ error: 'Failed to create appointment' }, { status: 500 })
  }
}