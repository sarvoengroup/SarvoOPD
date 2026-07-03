import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const prescription = await db.prescription.findUnique({
    where: { id },
    include: { medicines: true, doctor: true, visit: { include: { patient: true } } },
  })
  if (!prescription) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(prescription)
}