import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { AuthUser, Permissions, getPermissions, UserRole } from '@/lib/permissions'

export type AppPage =
  | 'dashboard'
  | 'patients'
  | 'patient-register'
  | 'patient-detail'
  | 'doctors'
  | 'departments'
  | 'opd-visits'
  | 'token-queue'
  | 'appointments'
  | 'prescriptions'
  | 'vital-signs'
  | 'billing'
  | 'reports'
  | 'user-management'
  | 'settings'

interface AppState {
  // Auth
  user: AuthUser | null
  permissions: Permissions
  isAuthenticated: boolean
  login: (user: AuthUser) => void
  logout: () => void

  // Navigation
  currentPage: AppPage
  pageParams: Record<string, string>
  navigate: (page: AppPage, params?: Record<string, string>) => void
  goBack: () => void
  navHistory: AppPage[]

  // Global search
  searchOpen: boolean
  setSearchOpen: (open: boolean) => void

  // Refresh triggers
  refreshKey: number
  triggerRefresh: () => void
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      // Auth
      user: null,
      permissions: getPermissions('receptionist'),
      isAuthenticated: false,
      login: (user) =>
        set({
          user,
          permissions: getPermissions(user.role),
          isAuthenticated: true,
          currentPage: 'dashboard',
          pageParams: {},
          navHistory: ['dashboard'],
        }),
      logout: () =>
        set({
          user: null,
          permissions: getPermissions('receptionist'),
          isAuthenticated: false,
          currentPage: 'dashboard',
          pageParams: {},
          navHistory: [],
        }),

      // Navigation
      currentPage: 'dashboard',
      pageParams: {},
      navigate: (page, params = {}) =>
        set((state) => ({
          currentPage: page,
          pageParams: params,
          navHistory: [...state.navHistory, page],
        })),
      goBack: () =>
        set((state) => {
          const history = [...state.navHistory]
          history.pop()
          const prevPage = history[history.length - 1] || 'dashboard'
          return { currentPage: prevPage, pageParams: {}, navHistory: history }
        }),
      navHistory: ['dashboard'],

      // Global search
      searchOpen: false,
      setSearchOpen: (open) => set({ searchOpen: open }),

      // Refresh
      refreshKey: 0,
      triggerRefresh: () => set((s) => ({ refreshKey: s.refreshKey + 1 })),
    }),
    {
      name: 'opd-app-store',
      partialize: (state) => ({
        user: state.user,
        permissions: state.permissions,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
)

// Page config for sidebar
export interface PageConfig {
  id: AppPage
  label: string
  icon: string
  permission: keyof Permissions
  group?: string
}

export const pageConfigs: PageConfig[] = [
  { id: 'dashboard', label: 'Dashboard', icon: 'LayoutDashboard', permission: 'dashboard' },
  { id: 'patient-register', label: 'Register Patient', icon: 'UserPlus', permission: 'patientRegistration', group: 'Patient Management' },
  { id: 'patients', label: 'Patient List', icon: 'Users', permission: 'patientSearch', group: 'Patient Management' },
  { id: 'opd-visits', label: 'OPD Visits', icon: 'ClipboardList', permission: 'opdVisitCreate', group: 'Clinical' },
  { id: 'token-queue', label: 'Token Queue', icon: 'ListOrdered', permission: 'tokenManagement', group: 'Clinical' },
  { id: 'appointments', label: 'Appointments', icon: 'CalendarDays', permission: 'appointmentBooking', group: 'Clinical' },
  { id: 'prescriptions', label: 'Prescriptions', icon: 'FileText', permission: 'prescriptions', group: 'Clinical' },
  { id: 'vital-signs', label: 'Vital Signs', icon: 'HeartPulse', permission: 'vitalSigns', group: 'Clinical' },
  { id: 'billing', label: 'Billing', icon: 'Receipt', permission: 'billing', group: 'Finance' },
  { id: 'reports', label: 'Reports', icon: 'BarChart3', permission: 'reports', group: 'Finance' },
  { id: 'doctors', label: 'Doctors', icon: 'Stethoscope', permission: 'doctorManagement', group: 'Administration' },
  { id: 'departments', label: 'Departments', icon: 'Building2', permission: 'departmentManagement', group: 'Administration' },
  { id: 'user-management', label: 'User Management', icon: 'UserCog', permission: 'userManagement', group: 'Administration' },
  { id: 'settings', label: 'Settings', icon: 'Settings', permission: 'settings', group: 'Administration' },
]