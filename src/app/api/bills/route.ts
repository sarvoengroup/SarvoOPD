import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { generateNumber, getSetting } from '@/lib/settings'

export async function POST(request: NextRequest) {
  try {
    const data = await request.json()
    const billNumber = await generateNumber('BILL', 'current_bill_number')

    const registrationFee = data.registrationFee ?? Number(await getSetting('registration_fee') || 0)
    const totalAmount = registrationFee + (data.consultationFee || 0) + (data.otherCharges || 0)
    let discountAmount = 0

    if (data.discountType === 'flat') {
      discountAmount = data.discountValue || 0
    } else if (data.discountType === 'percentage') {
      discountAmount = (totalAmount * (data.discountValue || 0)) / 100
    }

    const finalAmount = totalAmount - discountAmount

    const bill = await db.bill.create({
      data: {
        billNumber,
        visitId: data.visitId,
        registrationFee,
        consultationFee: data.consultationFee || 0,
        otherCharges: data.otherCharges || 0,
        discountType: data.discountType || null,
        discountValue: data.discountValue || 0,
        totalAmount: finalAmount,
        paidAmount: data.paidAmount || 0,
        status: (data.paidAmount || 0) >= finalAmount ? 'paid' : (data.paidAmount || 0) > 0 ? 'partial' : 'pending',
      },
      include: { visit: { include: { patient: true, doctor: true } }, payments: true },
    })

    // Create payment if paid
    if (data.paidAmount && data.paidAmount > 0) {
      await db.payment.create({
        data: {
          billId: bill.id,
          amount: data.paidAmount,
          mode: data.paymentMode || 'cash',
          referenceNumber: data.referenceNumber,
        },
      })
    }

    return NextResponse.json(bill, { status: 201 })
  } catch (error) {
    console.error('Bill error:', error)
    return NextResponse.json({ error: 'Failed to create bill' }, { status: 500 })
  }
}