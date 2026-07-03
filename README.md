# SarvoOPD - OPD Management System

Complete outpatient department (OPD) management software for small clinics, hospitals, polyclinics, and medical centers. Built with modern web technologies for speed, reliability, and ease of use.

## ✨ Features

- **Dashboard** — Real-time overview of daily operations, patient queue, follow-ups, and revenue
- **Patient Registration** — Fast 30-second registration with UHID/OPD auto-generation and duplicate detection
- **Patient History** — Complete medical history with visits, prescriptions, vitals, and bills in one view
- **Doctor Management** — Doctor profiles with departments, schedules, and consultation fees
- **OPD Visit Management** — Token-based patient flow with status tracking (Waiting → In Consultation → Completed)
- **Token Queue** — Real-time 3-column queue management (Waiting, Currently Consulting, Completed)
- **Appointment Scheduling** — Book, manage, and convert appointments to OPD visits
- **Prescription Writing** — Professional prescriptions with dynamic medicine lists, dosage timing, and print support
- **Vital Signs** — Record height, weight, BMI (auto-calculated), BP, pulse, temperature, SpO2, blood sugar
- **Billing & Receipts** — Invoice generation with discounts, multiple payment modes (Cash/UPI/Card), and print-ready receipts
- **Reports** — Daily, monthly, and doctor-wise reports with revenue charts
- **Global Search** — Instant search by name, UHID, or mobile number (Ctrl+K)
- **Role-Based Access** — Three roles: Super Admin, Receptionist, Doctor
- **Settings** — Hospital branding, charge configuration, and system preferences

## 🛠 Tech Stack

| Technology | Purpose |
|---|---|
| Next.js 16 | React framework with App Router |
| TypeScript | Type-safe development |
| Tailwind CSS 4 | Utility-first styling |
| shadcn/ui | Professional UI components |
| Prisma ORM | Database management |
| SQLite | Offline-first database |
| TanStack Query | Server state management |
| Zustand | Client state management |
| Lucide Icons | Icon library |
| date-fns | Date formatting |
| Recharts | Charts & visualizations |

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ or Bun
- Git

### Installation

```bash
# Clone the repository
git clone https://github.com/sarvoengroup/SarvoOPD.git
cd SarvoOPD

# Install dependencies
bun install

# Set up environment
cp .env.example .env

# Push database schema
bun run db:push

# Seed default data
bun run seed

# Start development server
bun run dev
```

The application will be available at `http://localhost:3000`.

### Default Login Credentials

| Role | Username | Password |
|---|---|---|
| Super Admin | `admin` | `admin123` |
| Receptionist | `reception` | `reception123` |
| Doctor | `doctor` | `doctor123` |

## 📁 Project Structure

```
src/
├── app/
│   ├── api/              # Backend API routes
│   │   ├── auth/         # Authentication
│   │   ├── patients/     # Patient CRUD
│   │   ├── opd-visits/   # OPD visit management
│   │   ├── doctors/      # Doctor management
│   │   ├── departments/  # Department management
│   │   ├── appointments/ # Appointment scheduling
│   │   ├── prescriptions/# Prescription management
│   │   ├── vital-signs/  # Vital signs recording
│   │   ├── bills/        # Billing & payments
│   │   ├── tokens/       # Token queue
│   │   ├── dashboard/    # Dashboard stats
│   │   ├── reports/      # Report generation
│   │   ├── search/       # Global search
│   │   ├── settings/     # App settings
│   │   └── hospital/     # Hospital info
│   ├── layout.tsx
│   ├── page.tsx
│   └── globals.css
├── components/
│   ├── modules/          # Feature modules (15 pages)
│   ├── ui/               # shadcn/ui components
│   └── providers.tsx     # QueryClient provider
├── hooks/                # Custom React hooks
└── lib/
    ├── db.ts             # Prisma client
    ├── permissions.ts    # Role-based permissions
    ├── settings.ts       # App settings helper
    ├── store.ts          # Zustand global store
    └── utils.ts          # Utility functions
prisma/
├── schema.prisma         # Database schema (14 models)
└── seed.ts               # Seed data script
```

## 🗄 Database Schema

14 tables: Hospital, Setting, Department, User, Doctor, Patient, OPDVisit, Appointment, Prescription, PrescriptionMedicine, VitalSign, Bill, Payment, FollowUp

## 👥 User Roles

### Super Admin
Full access to every module including settings, user management, and database management.

### Receptionist
Patient registration, appointment booking, OPD visit creation, token management, billing, and search.

### Doctor
View patients, enter diagnosis, write prescriptions, record vital signs, and schedule follow-ups.

## 📄 License

MIT License - Sarvoen Group