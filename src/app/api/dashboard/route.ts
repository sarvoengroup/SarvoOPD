import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { startOfDay, endOfDay, format } from 'date-fns'

export async function GET() {
  try {
    const today = new Date()
    const todayStart = startOfDay(today)
    const todayEnd = endOfDay(today)

    const [
      todayVisits,
      todayNewRegistrations,
      todayFollowUps,
      todayIncome,
      pendingBills,
      doctorWise,
      followUpsDue,
      recentRegistrations,
      todayAppointments,
    ] = await Promise.all([
      // Today's total visits
      db.oPDVisit.count({
        where: { visitDate: { gte: todayStart, lte: todayEnd } },
      }),
      // New registrations today
      db.patient.count({
        where: { createdAt: { gte: todayStart, lte: todayEnd } },
      }),
      // Follow-up patients today
      db.oPDVisit.count({
        where: {
          visitDate: { gte: todayStart, lte: todayEnd },
          followUpDate: { lte: todayEnd },
        },
      }),
      // Today's income
      db.payment.aggregate({
        where: { createdAt: { gte: todayStart, lte: todayEnd } },
        _sum: { amount: true },
      }),
      // Pending bills
      db.bill.count({
        where: {
          status: { in: ['pending', 'partial'] },
        },
      }),
      // Doctor-wise patient count
      db.oPDVisit.groupBy({
        by: ['doctorId'],
        where: { visitDate: { gte: todayStart, lte: todayEnd } },
        _count: { id: true },
        orderBy: { _count: { id: 'desc' } },
      }),
      // Follow-ups due today
      db.followUp.findMany({
        where: { dueDate: { gte: todayStart, lte: todayEnd }, status: 'pending' },
        include: { visit: { include: { patient: true, doctor: true } } },
        take: 10,
        orderBy: { dueDate: 'asc' },
      }),
      // Recent registrations
      db.patient.findMany({
        where: { isActive: true },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
      // Today's appointments
      db.appointment.findMany({
        where: { appointmentDate: { gte: todayStart, lte: todayEnd } },
        include: { patient: true, doctor: true },
        orderBy: { appointmentTime: 'asc' },
        take: 10,
      }),
    ])

    // Get doctor names for doctor-wise stats
    const doctorIds = doctorWise.map((d) => d.doctorId)
    const doctors = doctorIds.length > 0
      ? await db.doctor.findMany({ where: { id: { in: doctorIds } }, select: { id: true, name: true } })
      : []
    const doctorMap = Object.fromEntries(doctors.map((d) => [d.id, d.name]))
    const doctorStats = doctorWise.map((d) => ({
      doctorId: d.doctorId,
      doctorName: doctorMap[d.doctorId] || 'Unknown',
      patientCount: d._count.id,
    }))

    // Waiting patients
    const waitingPatients = await db.oPDVisit.findMany({
      where: { visitDate: { gte: todayStart, lte: todayEnd }, status: 'waiting' },
      include: { patient: true, doctor: true },
      orderBy: { tokenNumber: 'asc' },
      take: 15,
    })

    return NextResponse.json({
      todayVisits,
      todayNewRegistrations,
      todayFollowUps,
      todayIncome: todayIncome._sum.amount || 0,
      pendingBills,
      doctorStats,
      followUpsDue,
      recentRegistrations,
      todayAppointments,
      waitingPatients,
      date: format(today, 'yyyy-MM-dd'),
    })
  } catch (error) {
    console.error('Dashboard error:', error)
    return NextResponse.json({ error: 'Failed to load dashboard' }, { status: 500 })
  }
}