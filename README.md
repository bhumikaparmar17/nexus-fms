# Nexus FMS – Facility Management System

**Nexus FMS** is a full-stack UK-based **Property Maintenance & Facility Management System** built for estate agents, landlords, commercial clients, and residential property portfolios. It combines a public marketing website, unauthenticated resident self-service portals (photo upload & appointment slot booking), and a role-based internal operations platform for Office Admins, Office Team dispatchers, and Field Technicians.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React, Vite, Tailwind CSS, Framer Motion, Lucide Icons, React Router |
| **Backend** | Node.js, Express.js, JWT Authentication (`jsonwebtoken`, `bcryptjs`), Multer |
| **Database** | MySQL (`mysql2/promise`) with automatic safe startup migrations (`config/autoMigrate.js`) |
| **Media Storage** | Cloudinary CDN (with legacy `/uploads` fallback handling) |
| **Notifications** | Twilio SMS, Email (SMTP/SendGrid), n8n Webhooks, In-App Notifications & Delivery Audit Logs |
| **AI & Integrations** | OpenAI / Azure OpenAI (PDF work order parsing, categorization, report polishing), Asana Board Sync, Google Maps |

---

## Project Structure

```text
nexus-fms/
├── nexus-fms backend/
│   ├── config/
│   │   ├── db.js                  # MySQL connection pool (dateStrings: true, UTC)
│   │   ├── autoMigrate.js         # Safe, idempotent startup schema checks
│   │   └── runtimeSafety.js       # Local dev scheduler & SMS mock safety guards
│   ├── controllers/               # Route handlers (jobs, calendar, staff, tenants, public, webhooks, etc.)
│   ├── middleware/                # JWT auth, RBAC, Multer file/photo upload filters
│   ├── n8n-workflows/             # Inbound email-to-work-order n8n workflow template
│   ├── routes/                    # Express API v1 route definitions
│   ├── scheduler/                 # 5 automated reminder & escalation cron jobs (UK TZ)
│   ├── scripts/                   # Standalone SQL migration & rollback scripts
│   ├── services/                  # Work order, availability, AI, Asana, Cloudinary, SMS/Email, Webhook services
│   ├── utils/                     # Phone normalization, staff ID helpers, work order helpers
│   ├── .env.example               # Environment variable template (no real secrets)
│   └── server.js                  # Express app entry point
│
└── nexus-fms frontend/
    └── src/
        ├── components/            # Shared UI, modals, forms, JobHistoryTimeline, PrintableInvoice
        ├── hooks/                 # JWT Auth context (useAuth.jsx)
        ├── landing-page/          # Public Nexus FMS marketing website
        ├── layouts/               # MaintenanceLayout, AuthLayout
        ├── navigation/            # Role-based sidebar navigation configs
        ├── pages/
        │   ├── maintenance/       # Admin, Office & Technician portal pages
        │   ├── office/            # Office Bookings page
        │   └── public/            # Resident Booking, Quote Photo Upload, Completion Report
        ├── routes/                # AppRoutes.jsx & ProtectedRoute.jsx
        ├── services/              # API clients
        └── utils/                 # Cross-browser dateSort.js, durationSlot.js, mediaResolver.js
```

---

## User Roles & Permissions

| Role | Portal Base Path | Access Summary |
|---|---|---|
| **Office Admin** (`OFFICE_ADMIN`) | `/admin/*` | Full system access: Dashboard, Workflow Pipeline, AI Work Order Trainer, Tenants, Bookings, Financials & P&L, Booking Links, Quote Requests, Staff Management, KPI Dashboard, Warehouse Inventory, Calendar, Settings, Notifications, and Job Deletion. |
| **Office Team** (`OFFICE_TEAM`) | `/office/*` | Operational & dispatch access: Dashboard, Pipeline, AI Trainer, Tenants, Bookings, Dispatch Calendar, Booking Links, Quote Requests, Staff (view/edit), KPI Dashboard, Warehouse Inventory, Notifications, Profile. **No access** to Financials/P&L, System Settings, Invoiced stage, Staff create/delete, or Job deletion. |
| **Maintenance Staff / Technician** (`MAINTENANCE_STAFF`) | `/maintenance/*` | Field portal: My Work Orders (assigned & co-assigned team jobs), Shift Calendar, Completed History (multi-visit reports & own evidence editing), Profile, Notifications. |
| **Public / Resident** *(Unauthenticated)* | `/`, `/booking/:token`, `/quote-request/:token`, `/jobs/:id/report` | Marketing website + token-scoped resident photo/video upload, appointment slot booking/cancellation, and shareable job completion reports. |

---

## Work Order Lifecycle (7 Pipeline Stages)

1. **`Quotes`** — New maintenance request created (manual UI, PDF AI Trainer, or inbound email webhook). Resident receives a secure photo upload link via SMS.
2. **`Ready to Quote`** (`READY_TO_QUOTE`) — Resident uploads problem photos/videos and notes.
3. **`Completed Quotes`** — Office prices the quote and emails it to the Property Manager for approval.
4. **`Jobs Waiting Booking`** — Approved job awaits resident appointment selection; resident receives a secure booking link via SMS.
5. **`Jobs`** — Resident books a slot (or Office dispatches/schedules on Calendar) and technician(s) are assigned.
6. **`Completed Jobs`** — Technician uploads Before/After photos, material costs, receipts, and submits a completion report (multi-visit history preserved per technician).
7. **`Invoiced`** — Final invoice generated (Admin only) with optional automated invoice/Google Review follow-ups.

---

## Core API Endpoints (`/api/v1`)

| Prefix | Purpose |
|---|---|
| `/api/v1/health` | Service & MySQL connectivity health check |
| `/api/v1/auth` | JWT login (`/login`), session validation (`/me`) |
| `/api/v1/jobs` | Work order CRUD, stage moves, status/reschedule updates, completion, assignment & full lifecycle history (`/:id/assignment-history`), sorting (`?sortBy=booking_date\|created_at&sortOrder=ASC\|DESC`) |
| `/api/v1/calendar` | Technician schedule grid (`GET /`), slot dispatch with double-booking MySQL named lock (`POST /dispatch`) |
| `/api/v1/staff` | Staff management + technician endpoints (`/my-jobs`, `/jobs/:id/report`, `/jobs/:id/photos`, `/jobs/:id/complete`, `/jobs/:id/completion-evidence`) |
| `/api/v1/tenants` | Resident directory CRUD |
| `/api/v1/booking-links` | Self-booking token generation & listing (supports `sortBy` / `sortOrder`) |
| `/api/v1/quote-requests` | Quote photo request token generation & listing (supports `sortBy` / `sortOrder`) |
| `/api/v1/public` | Unauthenticated token-scoped resident booking, slot availability, photo upload, and completion report endpoints |
| `/api/v1/inventory` | Warehouse inventory CRUD & restock |
| `/api/v1/parts-orders` | Job-linked parts ordering tracker |
| `/api/v1/work-order-templates` | PDF work order upload, AI parsing & job creation |
| `/api/v1/dashboard` | Aggregated operational KPI & dashboard statistics |
| `/api/v1/notifications` | In-app notifications & SMS/Email delivery proof logs |
| `/api/v1/settings` | System settings & Cloudinary connectivity test (Admin only) |
| `/api/v1/webhooks` | API-key protected inbound email quote & manager approval webhooks |

---

## Background Schedulers & Production Safety Guards

The backend includes 5 scheduled jobs running in UK timezone (`Europe/London`):
- `photoReminderJob` — Daily reminder for pending quote photo requests
- `bookingReminderJob` — Daily reminder for pending resident appointment bookings
- `tenantNoReplyEscalationJob` — 72-hour tenant no-reply escalation email to Property Manager
- `contractorPhotoReminderJob` — Daily reminder for technicians to upload completion photos & reports
- `invoiceReminderJob` — Automated invoice & Google Review reminders (max 2)

### Runtime Safety (`config/runtimeSafety.js`)
To prevent local development sessions from accidentally sending live SMS or localhost links to real tenants:
- **Schedulers**: Disabled by default in local development (`NODE_ENV=development`) and always blocked if `FRONTEND_URL` points to `localhost`. Automatically preserved in production (`NODE_ENV=production` / Railway) or when `ENABLE_SCHEDULERS=true` with a public `FRONTEND_URL`. Set `ENABLE_SCHEDULERS=false` to explicitly disable anywhere.
- **SMS Mock Mode**: Set `SMS_MODE=mock` in local development (or when `FRONTEND_URL` is `localhost` without `ALLOW_LIVE_SMS_IN_DEV=true`) to simulate SMS locally with zero Twilio/n8n HTTP calls. Production runtimes never auto-mock SMS.

---

## Local Development Setup

### Prerequisites
- **Node.js** `v18+` (tested on `v24.x`)
- **MySQL** `8.0+` (local or dedicated staging instance — **never point local development to the live production database**)

### 1. Backend Setup
```bash
cd "nexus-fms backend"
npm install
```

Copy `.env.example` to `.env` and configure local/staging values:
```env
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:5173

# Use a LOCAL or STAGING MySQL database
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASS=your_local_password
DB_NAME=nexus_fms_db

JWT_SECRET=your_local_jwt_secret
JWT_EXPIRES_IN=7d

# Local Safety Guards
ENABLE_SCHEDULERS=false
SMS_MODE=mock
```

Initialize schema on a fresh local database *(do NOT run against an existing staging/production database)*:
```bash
node init-db-schema.js
```

Start the backend server:
```bash
npm run dev
# or
node server.js
```

Verify health endpoint: `http://localhost:5000/api/v1/health`

### 2. Frontend Setup
```bash
cd "nexus-fms frontend"
npm install
```

Configure `nexus-fms frontend/.env`:
```env
VITE_API_BASE_URL=http://localhost:5000/api/v1
```

Start the Vite dev server:
```bash
npm run dev
```

Build for production:
```bash
npm run build
```

---

## Operational & Deployment Notes

- **Database Safety**: Always take a full `mysqldump` backup before running any schema migration (e.g., `scripts/migrate-preserve-staff-history.sql`). Never run destructive migrations automatically.
- **Staff Archival**: Deleting a technician who has historical reports, photos, or job records automatically soft-deactivates the account (`users.is_active = 0`) so all historical records remain intact.
- **Sorting Semantics**:
  - **Booking Date** sorting strictly uses `booking_requests.booked_date` (original appointment booking date) and is unaffected by later reschedules (`work_orders.scheduled_date`).
  - **Uploaded Date** sorting uses `created_at` with cross-browser UTC component parsing (`src/utils/dateSort.js`) for full Safari/iOS compatibility.
