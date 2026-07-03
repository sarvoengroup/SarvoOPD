import { db } from '@/lib/db'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const hospital = await db.hospital.findFirst()
    return NextResponse.json(hospital)
  } catch {
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}

export async function PUT(request: Request) {
  try {
    const data = await request.json()
    const existing = await db.hospital.findFirst()
    let hospital
    if (existing) {
      hospital = await db.hospital.update({ where: { id: existing.id }, data })
    } else {
      hospital = await db.hospital.create({ data })
    }
    return NextResponse.json(hospital)
  } catch {
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}