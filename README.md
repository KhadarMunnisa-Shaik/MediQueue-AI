# MediQueue AI: Intelligent Appointment & Queue Management System

> **Motto**: Less Waiting, Better Care.  
> **Final-Year B.Tech Capstone Project**  
> Complete Full-Stack Implementation: React (Vite) + Node.js (Express) + Supabase (PostgreSQL / Prisma) + Socket.IO

---

## 🚀 Quick Start Guide (Windows PowerShell)

Because Windows PowerShell execution policies may restrict script execution (`npm.ps1`), use `cmd.exe /c` or run from standard Command Prompt / PowerShell as shown below.

### 1. Configure Supabase PostgreSQL Credentials
Open `E:\Batch-C5\server\.env` and paste your Supabase connection strings:
```env
DATABASE_URL="postgresql://postgres.[YOUR-PROJECT-REF]:[YOUR-PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true"
DIRECT_URL="postgresql://postgres:[YOUR-PASSWORD]@db.[YOUR-PROJECT-REF].supabase.co:5432/postgres"
```
*(Refer to [`docs/SUPABASE_GUIDE.md`](./docs/SUPABASE_GUIDE.md) for step-by-step instructions).*

### 2. Synchronize Database & Seed Initial Records
In Terminal 1:
```powershell
cd E:\Batch-C5\server
npx.cmd prisma db push
npm.cmd run prisma:seed
```

### 3. Start the Backend API & Queue Engine
In Terminal 1:
```powershell
cd E:\Batch-C5\server
npm.cmd run dev
```
*Backend runs on: `http://localhost:5000` (Health check: `http://localhost:5000/api/health`)*

### 4. Start the Frontend Client
In Terminal 2:
```powershell
cd E:\Batch-C5\client
npm.cmd run dev
```
*Frontend runs on: `http://localhost:5174`*

---

## 🔑 Login Credentials

### Hospital Admin Portal (`/admin/login`)
- **Email**: `admin@mediqueue.ai`
- **Password**: `[configure SEED_ADMIN_PASSWORD privately]`

### Demo Patient Portal (`/patient/login`)
- **Email**: `patient@example.com`
- **Password**: `[register a patient account through the application]`
*(Or click **Register** to create any new patient account).*

---

## 🏛️ System Features & Portal Breakdown

### Role-Based Access Control for Patient, Admin, and Doctor
- **PATIENT Portal**: Registration, specialist booking, real-time live token tracking, wait-time prediction, self check-in, cancellations, and notices.
- **HOSPITAL ADMIN Command Center (10 Working Sections)**:
  1. **Dashboard**: Live KPIs (Waiting, Consulting, Completed, Active Doctors), Workload charts.
  2. **Appointments**: Master search, status filters (BOOKED, WAITING, CONSULTING, COMPLETED, NO_SHOW).
  3. **Live Queue**: Real-time token calling (`Call`), starting consult (`Start`), completing consult (`Complete`), and skipping (`No-Show`).
  4. **AI Predictions**: Heuristic formula breakdown, delay calibration, prediction history log.
  5. **Departments**: Medical specialty CRUD, consultation duration baselines.
  6. **Doctors & Staff**: Duty status management, +15m delay injection triggering live queue recalculations.
  7. **Emergencies**: Priority trauma divert logging with automatic queue delay propagation.
  8. **Notifications**: Global broadcast announcement dispatcher.
  9. **System Health**: Active `SELECT 1` ping to Supabase PostgreSQL, query latency, uptime, RAM consumption.
  10. **Reports & Analytics**: Date-filtered consultation summaries and verified CSV export.

---

## 🧪 Testing & Verification

Run backend automated unit tests:
```powershell
cd E:\Batch-C5\server
npm.cmd test
```

Build frontend for production:
```powershell
cd E:\Batch-C5\client
npm.cmd run build
```
