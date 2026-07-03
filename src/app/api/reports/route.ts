import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { startOfDay, endOfDay, format, subDays, startOfMonth, endOfMonth } from 'date-fns'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const type = searchParams.get('type') || 'daily'
  const date = searchParams.get('date') ? new Date(searchParams.get('date')!) : new Date()

  try {
    if (type === 'daily') {
      const dayStart = startOfDay(date)
      const dayEnd = endOfDay(date)

      const [totalVisits, totalIncome, newRegs, followUps, visitList, doctorWise] = await Promise.all([
        db.oPDVisit.count({ where: { visitDate: { gte: dayStart, lte: dayEnd } } }),
        db.payment.aggregate({ where: { createdAt: { gte: dayStart, lte: dayEnd } }, _sum: { amount: true } }),
        db.patient.count({ where: { createdAt: { gte: dayStart, lte: dayEnd } } }),
        db.oPDVisit.count({ where: { visitDate: { gte: dayStart, lte: dayEnd }, followUpDate: { lte: dayEnd } } }),
        db.oPDVisit.findMany({
          where: { visitDate: { gte: dayStart, lte: dayEnd } },
          include: { patient: true, doctor: true },
          orderBy: { tokenNumber: 'asc' },
        }),
        db.oPDVisit.groupBy({
          by: ['doctorId'],
          where: { visitDate: { gte: dayStart, lte: dayEnd } },
          _count: { id: true },
        }),
      ])

      const dIds = doctorWise.map((d) => d.doctorId)
      const ds = dIds.length ? await db.doctor.findMany({ where: { id: { in: dIds } } }) : []

      return NextResponse.json({
        type: 'daily',
        date: format(date, 'yyyy-MM-dd'),
        totalVisits,
        totalIncome: totalIncome._sum.amount || 0,
        newRegistrations: newRegs,
        followUps,
        visitList,
        doctorWise: doctorWise.map((d) => ({
          doctorId: d.doctorId,
          doctorName: ds.find((x) => x.id === d.doctorId)?.name || 'Unknown',
          count: d._count.id,
        })),
      })
    }

    if (type === 'monthly') {
      const monthStart = startOfMonth(date)
      const monthEnd = endOfMonth(date)

      const [totalVisits, totalIncome, newRegs, dailyBreakdown] = await Promise.all([
        db.oPDVisit.count({ where: { visitDate: { gte: monthStart, lte: monthEnd } } }),
        db.payment.aggregate({ where: { createdAt: { gte: monthStart, lte: monthEnd } }, _sum: { amount: true } }),
        db.patient.count({ where: { createdAt: { gte: monthStart, lte: monthEnd } } }),
        // Get daily counts for chart
        db.$queryRaw<Array<{ date: string; count: bigint; income: bigint }>>`
          SELECT DATE(visitDate) as date, COUNT(*) as count,
            COALESCE((SELECT SUM(p.amount) FROM Payment p JOIN Bill b ON p.billId = b.id WHERE b.visitId IN (SELECT id FROM OPD_Visit WHERE DATE(visitDate) = DATE(v.visitDate)) AND DATE(p.createdAt) = DATE(v.visitDate)), 0) as income
          FROM OPD_Visit v
          WHERE visitDate >= ${monthStart.toISOString()} AND visitDate <= ${monthEnd.toISOString()}
          GROUP BY DATE(visitDate)
          ORDER BY date
        `,
      ])

      return NextResponse.json({
        type: 'monthly',
        date: format(date, 'yyyy-MM'),
        totalVisits,
        totalIncome: totalIncome._sum.amount || 0,
        newRegistrations: newRegs,
        dailyBreakdown: dailyBreakdown.map((d) => ({
          date: d.date,
          count: Number(d.count),
          income: Number(d.income),
        })),
      })
    }

    if (type === 'doctor') {
      const monthStart = startOfMonth(date)
      const monthEnd = endOfMonth(date)

      const doctors = await db.doctor.findMany({
        include: {
          _count: { select: { opdVisits: true } },
          opdVisits: {
            where: { visitDate: { gte: monthStart, lte: monthEnd } },
          },
        },
      })

      const doctorReports = await Promise.all(
        doctors.map(async (d) => {
          const visitCount = d.opdVisits.length
          const visitIds = d.opdVisits.map((v) => v.id)
          const bills = visitIds.length
            ? await db.bill.findMany({ where: { visitId: { in: visitIds } } })
            : []
          const revenue = bills.reduce((sum, b) => sum + b.paidAmount, 0)
          const totalDays = new Set(d.opdVisits.map((v) => v.visitDate.toISOString().split('T')[0])).size
          const avgDaily = totalDays > 0 ? Math.round((visitCount / totalDays) * 100) / 100 : 0

          return {
            doctorId: d.id,
            doctorName: d.name,
            qualification: d.qualification,
            department: d.departmentId,
            totalPatients: visitCount,
            totalRevenue: revenue,
            workingDays: totalDays,
            avgDailyPatients: avgDaily,
          }
        })
      )

      return NextResponse.json({ type: 'doctor', date: format(date, 'yyyy-MM'), doctors: doctorReports })
    }

    return NextResponse.json({ error: 'Invalid report type' }, { status: 400 })
  } catch (error) {
    console.error('Report error:', error)
    return NextResponse.json({ error: 'Failed to generate report' }, { status: 500 })
  }
}