# MediQueue AI — Supabase Integration & Configuration Guide

This guide explains how to connect your MediQueue AI backend to Supabase PostgreSQL safely without destructive operations.

---

## 1. Getting Your Supabase Connection Strings

1. Log in to your [Supabase Dashboard](https://supabase.com/dashboard).
2. Open your project (or click **New Project** and choose a region close to your users, e.g., Mumbai `ap-south-1`).
3. Click the **Project Settings** (gear icon) in the bottom-left sidebar.
4. Go to **Database**.
5. Scroll down to the **Connection string** section:
   - Select the **URI** tab.
   - Choose **Mode: Transaction** (Port `6543`) for application queries:
     ```
     postgresql://postgres.[YOUR-PROJECT-REF]:[YOUR-PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true
     ```
   - Choose **Mode: Session** (Port `5432`) for Prisma migrations (`DIRECT_URL`):
     ```
     postgresql://postgres:[YOUR-PASSWORD]@db.[YOUR-PROJECT-REF].supabase.co:5432/postgres
     ```

---

## 2. Setting Up `server/.env`

Open `E:\Batch-C5\server\.env` in your editor and update the following lines:

```env
DATABASE_URL="postgresql://postgres.[YOUR-PROJECT-REF]:[YOUR-PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true"
DIRECT_URL="postgresql://postgres:[YOUR-PASSWORD]@db.[YOUR-PROJECT-REF].supabase.co:5432/postgres"
```

> **Important**: Replace `[YOUR-PROJECT-REF]` and `[YOUR-PASSWORD]` with your actual Supabase database password set during project creation.

---

## 3. Applying Migrations (Safe & Non-Destructive)

To push the MediQueue healthcare queue schema to Supabase without wiping existing data:

```powershell
# Open terminal inside the server folder
cd E:\Batch-C5\server

# Deploy migrations or push schema
npx.cmd prisma db push
```

*Note: `prisma db push` safely synchronizes the models and creates all tables, enums, unique constraints, and relationships.*

---

## 4. Seeding Initial Hospital Data & Admin Account

Once the database schema is synchronized, seed the default departments, sample doctors, and the default admin account:

```powershell
cd E:\Batch-C5\server
npm.cmd run prisma:seed
```

This will create:
- **Hospital**: Metro City Super Specialty Hospital (`MQ-METRO`)
- **Departments**: Cardiology (`CARD`), General Medicine (`GEN`), Orthopedics (`ORTHO`)
- **Doctors**: Dr. Sarah Jenkins (`OPD-101`), Dr. Rajesh Rao (`OPD-204`)
- **Admin Login**:
  - Email: `admin@mediqueue.ai`
  - Password: `[configure SEED_ADMIN_PASSWORD privately]`
- **Demo Patient Login**:
  - Email: `patient@example.com`
  - Password: `[register a patient account through the application]`

---

## 5. Verifying the Connection

You can verify the database connectivity anytime from the Admin Portal:
1. Log in at `http://localhost:5174/admin/login` using `admin@mediqueue.ai` / `[configure SEED_ADMIN_PASSWORD privately]`.
2. Go to **9. System Health** in the sidebar.
3. The panel will perform an active `SELECT 1` ping and show query latency and connection status.
