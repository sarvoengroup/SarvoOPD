import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { hashSync } from 'bcryptjs'

export async function GET(_request: NextRequest) {
  try {
    const users = await db.user.findMany({
      include: { doctor: true },
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json(users)
  } catch {
    return NextResponse.json({ error: 'Failed to fetch users' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const { username, password, name, role, doctorId } = await request.json()
    const existing = await db.user.findUnique({ where: { username } })
    if (existing) return NextResponse.json({ error: 'Username already exists' }, { status: 409 })

    const user = await db.user.create({
      data: { username, password: hashSync(password, 10), name, role, doctorId: doctorId || null },
    })
    return NextResponse.json(user, { status: 201 })
  } catch (error) {
    return NextResponse.json({ error: 'Failed to create user' }, { status: 500 })
  }
}