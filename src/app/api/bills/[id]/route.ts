import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  try {
    const bill = await db.bill.findUnique({
      where: { id },
      include: { visit: { include: { patient: true, doctor: true, department: true } }, payments: true },
    })
    if (!bill) return NextResponse.json({ error: 'Bill not found' }, { status: 404 })
    return NextResponse.json(bill)
  } catch {
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  try {
    const { amount, mode, referenceNumber } = await request.json()
    const payment = await db.payment.create({
      data: { billId: id, amount, mode, referenceNumber },
    })

    const bill = await db.bill.findUnique({ where: { id } })
    if (bill) {
      const newPaid = bill.paidAmount + amount
      await db.bill.update({
        where: { id },
        data: {
          paidAmount: newPaid,
          status: newPaid >= bill.totalAmount ? 'paid' : 'partial',
        },
      })
    }

    return NextResponse.json(payment, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Failed to record payment' }, { status: 500 })
  }
}