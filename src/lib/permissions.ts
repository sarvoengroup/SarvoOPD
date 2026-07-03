export type UserRole = 'super_admin' | 'receptionist' | 'doctor'

export interface AuthUser {
  id: string
  username: string
  name: string
  role: UserRole
  doctorId?: string | null
}

export interface Permissions {
  dashboard: boolean
  patientRegistration: boolean
  patientEdit: boolean
  patientDelete: boolean
  appointmentBooking: boolean
  opdVisitCreate: boolean
  tokenManagement: boolean
  billing: boolean
  receiptPrint: boolean
  patientSearch: boolean
  prescriptions: boolean
  vitalSigns: boolean
  followUp: boolean
  patientHistory: boolean
  doctorManagement: boolean
  departmentManagement: boolean
  reports: boolean
  userManagement: boolean
  settings: boolean
  databaseManagement: boolean
}

export function getPermissions(role: UserRole): Permissions {
  const base: Permissions = {
    dashboard: true,
    patientRegistration: false,
    patientEdit: false,
    patientDelete: false,
    appointmentBooking: false,
    opdVisitCreate: false,
    tokenManagement: false,
    billing: false,
    receiptPrint: false,
    patientSearch: false,
    prescriptions: false,
    vitalSigns: false,
    followUp: false,
    patientHistory: false,
    doctorManagement: false,
    departmentManagement: false,
    reports: false,
    userManagement: false,
    settings: false,
    databaseManagement: false,
  }

  switch (role) {
    case 'super_admin':
      return { ...base, ...Object.fromEntries(Object.keys(base).map(k => [k, true])) } as Permissions
    case 'receptionist':
      return {
        ...base,
        patientRegistration: true,
        patientEdit: true,
        appointmentBooking: true,
        opdVisitCreate: true,
        tokenManagement: true,
        billing: true,
        receiptPrint: true,
        patientSearch: true,
        patientHistory: true,
        reports: true,
      }
    case 'doctor':
      return {
        ...base,
        patientSearch: true,
        patientHistory: true,
        prescriptions: true,
        vitalSigns: true,
        followUp: true,
      }
    default:
      return base
  }
}

export function hasPermission(permissions: Permissions, key: keyof Permissions): boolean {
  return permissions[key]
}