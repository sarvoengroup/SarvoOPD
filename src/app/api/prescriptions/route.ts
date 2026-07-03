import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    const data = await request.json()
    const { visitId, doctorId, symptoms, diagnosis, advice, lifestyleAdvice, specialInstructions, followUpDate, medicines } = data

    if (!visitId || !doctorId) {
      return NextResponse.json(
        { error: 'Visit ID and Doctor ID are required' },
        { status: 400 }
      )
    }

    const prescription = await db.prescription.create({
      data: {
        visitId,
        doctorId,
        symptoms: symptoms || null,
        diagnosis: diagnosis || null,
        advice: advice || null,
        lifestyleAdvice: lifestyleAdvice || null,
        specialInstructions: specialInstructions || null,
        followUpDate: followUpDate ? new Date(followUpDate) : null,
        medicines: {
          create: (medicines || []).map((m: {
            medicineName: string
            morning: boolean
            afternoon: boolean
            night: boolean
            beforeFood: boolean
            days: number
            notes?: string
          }) => ({
            medicineName: m.medicineName,
            morning: m.morning,
            afternoon: m.afternoon,
            night: m.night,
            beforeFood: m.beforeFood,
            days: m.days || 1,
            notes: m.notes || null,
          })),
        },
      },
      include: {
        medicines: true,
        doctor: true,
        visit: { include: { patient: true } },
      },
    })

    // Update the visit with diagnosis if provided
    if (diagnosis) {
      await db.oPDVisit.update({
        where: { id: visitId },
        data: { diagnosis },
      })
    }

    // Update follow-up date on visit if provided
    if (followUpDate) {
      await db.oPDVisit.update({
        where: { id: visitId },
        data: { followUpDate: new Date(followUpDate) },
      })
    }

    return NextResponse.json(prescription, { status: 201 })
  } catch (error) {
    console.error('Error creating prescription:', error)
    return NextResponse.json({ error: 'Failed to create prescription' }, { status: 500 })
  }
}