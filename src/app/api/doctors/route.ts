import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const all = searchParams.get('all') === 'true'

    const doctors = await db.doctor.findMany({
      where: all ? {} : { isActive: true },
      include: {
        department: true,
        _count: { select: { opdVisits: true } },
      },
      orderBy: { name: 'asc' },
    })
    return NextResponse.json(doctors)
  } catch (error) {
    console.error('Error fetching doctors:', error)
    return NextResponse.json({ error: 'Failed to fetch doctors' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const data = await request.json()
    const doctor = await db.doctor.create({
      data: {
        name: data.name,
        qualification: data.qualification || null,
        departmentId: data.departmentId || null,
        registrationNumber: data.registrationNumber || null,
        consultationFee: data.consultationFee || 0,
        availableDays: data.availableDays || '1,2,3,4,5,6',
        mobileNumber: data.mobileNumber || null,
        email: data.email || null,
        isActive: true,
      },
      include: { department: true, _count: { select: { opdVisits: true } } },
    })
    return NextResponse.json(doctor, { status: 201 })
  } catch (error) {
    console.error('Error creating doctor:', error)
    return NextResponse.json({ error: 'Failed to create doctor' }, { status: 500 })
  }
}