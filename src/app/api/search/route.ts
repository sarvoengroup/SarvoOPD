import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get('q') || ''
  if (!q || q.length < 1) return NextResponse.json([])

  try {
    const patients = await db.patient.findMany({
      where: {
        isActive: true,
        OR: [
          { name: { contains: q } },
          { uhid: { contains: q } },
          { mobileNumber: { contains: q } },
        ],
      },
      take: 20,
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json(patients)
  } catch {
    return NextResponse.json({ error: 'Search failed' }, { status: 500 })
  }
}