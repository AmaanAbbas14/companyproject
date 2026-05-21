# Society Subscription — Project features

This document summarizes how the **Society Subscription** app is structured and what it does, based on the **frontend** (Next.js App Router), **backend** (Express), and **PostgreSQL** schema.

## Architecture overview

| Layer | Role |
|--------|------|
| **Frontend** | Next.js app with admin routes under `/admin/*` and resident routes at the root; UI components, JWT stored in cookies, `fetch` to `/api/*` and `/auth/*`. |
| **Backend** | Express app mounting `/api/admin`, `/api/user`, `/api/payments`, and `/auth` (`backend/app.js`). |
| **Database** | PostgreSQL: societies, users, flats, subscription plans (with effective date ranges), monthly records, payments, notifications, FCM tokens, audit and operations tables (`database/schema.sql`). |

Next.js **rewrites** proxy `/api`, `/auth`, and `/health` to the API server (default `localhost:4000`) (`frontend/next.config.js`).

**Auth model:** JWT in `Authorization: Bearer` after login or OAuth callback. Backend `requireRole("admin")` accepts a **hierarchy** of staff roles (`accountant`, `manager`, `admin`, `super_admin`) via `backend/services/access.js`. Residents use `requireRole("resident")`.

**Note vs common training briefs:** Specs sometimes mention **Auth0** and **Stripe**. This codebase uses **email/password + JWT** for admin and user login, optional **Google OAuth** (Passport), and **Razorpay** for online payments—not Stripe.

---

## Admin portal (Next.js)

### 1. Admin login — `/admin/login`

- Email/password → `POST /api/admin/login`; token and user stored with cookies; redirect to dashboard (`frontend/app/admin/login/page.js`).
- **Google:** link to `/auth/google?role=admin`; callback issues JWT and redirects to `/oauth/callback` (`backend/routes/authRoutes.js`).
- Forgot/reset password flows under `/admin/forgot-password` and `/admin/reset-password`.

### 2. Admin dashboard — `/admin/dashboard`

- Aggregated stats from `GET /api/admin/dashboard` (protected after login).

### 3. Flats — `/admin/flats`

- CRUD: list/create/get/update/delete via `/api/admin/flats` (`backend/routes/adminRoutes.js`).
- UI uses shared table components (search/sort/pagination patterns as implemented on each page).
- **Deletes** use **soft delete** (`deleted_at`) in `flatController`, so historical rows (payments, monthly records) remain tied to the flat id.

### 4. Subscription plans — `/admin/subscriptions`

- Plans are **per flat type** (2BHK / 3BHK / 4BHK) with amounts and **effective date ranges**—supports **plan changes mid-year** by versioning effective windows (`subscription_plans` in `database/schema.sql`).
- APIs: list, create-style update, and edit by id.

### 5. Monthly records — `/admin/monthly-records`

- List records for a month/year; **generate** bills and **pending** generation endpoints; **mark paid** for a record.
- PDF export: `GET /api/admin/monthly-records/:month/:year/pdf`.

### 6. Manual payment entry — `/admin/payment-entry`

- `POST /api/admin/payment-entry` records offline payments (e.g. cash/UPI) for a flat and period.

### 7. Reports — `/admin/reports`

- Monthly and yearly financial reports, collection **trends**, **block-wise** analytics (`/api/admin/reports/*`).
- UI can trigger **CSV/PDF-style downloads** via authenticated `fetch` + blob download (`frontend/app/admin/reports/page.js`).

### 8. Notifications — `/admin/notifications`

- Admins create notifications; listing for history.
- **FCM:** residents register device tokens (`POST /api/user/notifications/token`); admin broadcast uses backend FCM. Frontend includes Firebase messaging wiring (`FcmRegister.js`, service worker under `public/`).

### 9. Admin profile — `/admin/profile`

- Update profile and change password: `PUT /api/admin/profile` and `PUT /api/admin/profile/password`.

### Extra admin capabilities

- **Users** — `/admin/users`: create/update/delete residents, role updates, CSV import/export (`userAdminController`).
- **Societies** — list/create societies.
- **Operations** — audit logs, resident requests, defaulters, recovery notes, payment event logs (`operationsController`).
- **Scheduler** — background jobs for reminder sync/processing when enabled (`backend/services/scheduler.js`).

Primary navigation: `frontend/components/AdminNav.js`.

---

## Resident portal (Next.js)

### 1. Login and signup — `/login`, `/signup`

- Resident login: `POST /api/user/login`.
- Signup flow for onboarding (`backend/routes/userRoutes.js`).

### 2. Dashboard — `/dashboard`

- `GET /api/user/dashboard`: summary for the logged-in resident’s flat (current period, pending, etc.).

### 3. Subscriptions list — `/subscriptions`

- `GET /api/user/subscriptions`: history with amount, status, payment mode; links toward detail/receipt flows.

### 4. Subscription detail — `/subscriptions/[month]`

- Period detail via `GET /api/user/subscriptions/:year/:month`.

### 5. Pay now — `/pay-now`

- **Razorpay** checkout: `POST /api/payments/order`, `POST /api/payments/verify`; webhook `POST /api/payments/webhook` (`backend/routes/paymentRoutes.js`).

### 6. Profile — `/profile`

- Update contact info and password; logout by clearing auth cookies (client-side pattern).

### Home and OAuth

- Landing: `frontend/app/page.js`, `HomePage` component.
- **`/oauth/callback`** handles token from Google redirect.

---

## Security and access control

- **JWT** verification on protected routes (`backend/middleware/auth.js`).
- **Client guard:** `frontend/services/useAuthGuard.js` redirects missing/invalid sessions; for `"admin"` it allows staff roles in `ADMIN_ROLES`. Residents without admin role hitting `/admin/*` are redirected to admin login.
- **API enforcement:** Unauthorized roles receive **403** when `hasRoleAccess` fails.

---

## Edge cases

| Scenario | Behavior (as implemented) |
|----------|---------------------------|
| **Admin deletes flat but payments exist** | Flats are **soft-deleted**; references remain; listings typically filter active flats. |
| **User pays twice** | Checks **already paid**; unique index on `(flat_id, month, year)` for payments and **duplicate transaction id** checks return **409** (`paymentController.js`). |
| **Month record doesn’t exist** | Online pay returns **404** “Monthly record missing”; admin can **generate** records first. |
| **Plan changes mid-year** | `subscription_plans` uses `effective_from` / `effective_to` (month boundaries); generation logic picks the plan valid for that period. |
| **Resident opens `/admin/flats`** | Frontend guard redirects to admin login; backend still requires admin JWT for API access. |

---

## Database highlights

- **Societies** and **flats** with optional temporal **society assignment** and **ownership history** (gist exclusion constraints prevent overlapping ranges).
- **Residents** linked to flats via `flat_resident_assignments`.
- **monthly_records** — one row per flat per month/year (bill + status).
- **payments** — money events; unique per flat/month/year at DB level.
- **audit_logs**, **resident_requests**, **recovery_notes** for operations and traceability.

---

## Configuration and ops

- **Env-driven:** JWT secret, DB URL, Razorpay keys, Google OAuth client, Firebase/FCM, email (password reset), cron toggles for reminders.
- **Health check:** `GET /health`.
- **Tests:** `backend/tests/api.test.js`.
