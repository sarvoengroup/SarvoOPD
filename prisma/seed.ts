import { db } from '../src/lib/db'
import { hashSync } from 'bcryptjs'

async function seed() {
  console.log('Seeding database...')

  // Create hospital
  await db.hospital.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      name: 'City Medical Center',
      address: '123 Health Street, Medical District',
      phone: '+91 98765 43210',
      email: 'info@citymedical.com',
      registrationNumber: 'HOS-2024-001',
    },
  })

  // Create departments
  const departments = [
    'General Medicine',
    'General Surgery',
    'Orthopedics',
    'Pediatrics',
    'Gynecology',
    'ENT',
    'Ophthalmology',
    'Dermatology',
    'Cardiology',
    'Neurology',
    'Dentistry',
    'Psychiatry',
  ]

  for (const name of departments) {
    await db.department.upsert({
      where: { name },
      update: {},
      create: { name },
    })
  }

  // Create default admin user
  const hashedPassword = hashSync('admin123', 10)
  await db.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      password: hashedPassword,
      name: 'Super Admin',
      role: 'super_admin',
    },
  })

  // Create receptionist user
  const receptionPassword = hashSync('reception123', 10)
  await db.user.upsert({
    where: { username: 'reception' },
    update: {},
    create: {
      username: 'reception',
      password: receptionPassword,
      name: 'Reception Desk',
      role: 'receptionist',
    },
  })

  // Create a sample doctor
  const doc = await db.doctor.create({
    data: {
      name: 'Dr. Rajesh Kumar',
      qualification: 'MBBS, MD (General Medicine)',
      departmentId: (await db.department.findUnique({ where: { name: 'General Medicine' } }))!.id,
      registrationNumber: 'MMC-12345',
      consultationFee: 500,
      availableDays: '1,2,3,4,5,6',
      mobileNumber: '9876543210',
      email: 'rajesh@citymedical.com',
      isActive: true,
    },
  })

  // Create doctor user
  const docPassword = hashSync('doctor123', 10)
  await db.user.upsert({
    where: { username: 'doctor' },
    update: {},
    create: {
      username: 'doctor',
      password: docPassword,
      name: 'Dr. Rajesh Kumar',
      role: 'doctor',
      doctorId: doc.id,
    },
  })

  // Create second doctor
  const doc2 = await db.doctor.create({
    data: {
      name: 'Dr. Priya Sharma',
      qualification: 'MBBS, MS (General Surgery)',
      departmentId: (await db.department.findUnique({ where: { name: 'General Surgery' } }))!.id,
      registrationNumber: 'MMC-67890',
      consultationFee: 700,
      availableDays: '1,3,5',
      mobileNumber: '9876543211',
      email: 'priya@citymedical.com',
      isActive: true,
    },
  })

  // Create settings
  const settings = [
    { key: 'registration_fee', value: '100', type: 'number' },
    { key: 'bill_prefix', value: 'BILL', type: 'string' },
    { key: 'opd_prefix', value: 'OPD', type: 'string' },
    { key: 'uhid_prefix', value: 'UHID', type: 'string' },
    { key: 'current_opd_number', value: '0', type: 'number' },
    { key: 'current_uhid_number', value: '0', type: 'number' },
    { key: 'current_bill_number', value: '0', type: 'number' },
  ]

  for (const s of settings) {
    await db.setting.upsert({
      where: { key: s.key },
      update: {},
      create: s,
    })
  }

  console.log('Seeding complete!')
}

seed()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await db.$disconnect()
  })