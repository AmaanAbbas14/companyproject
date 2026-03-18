# Society Subscription Management Project Handoff

Ye document pure project ka deep handoff note hai. Iska goal hai ki agar tum, koi aur developer, ya future team member is repo ko uthaye, to usko samajh aa jaye:

- project ka overall structure kya hai
- frontend kis backend endpoint se baat karta hai
- kaunsi database table kis kaam ke liye use hoti hai
- admin aur resident flows kaise kaam karte hain
- edge cases kaise handle kiye gaye hain
- kahaan strict validations hain aur kyun hain

Is document ko Hinglish me intentionally likha gaya hai taaki fast aur practical understanding mile.

## 1. Project Ka High-Level Overview

Ye project society subscription management system hai jisme 2 major portals hain:

- `Admin Portal`
  - society management team ke liye
  - flats manage karna
  - subscriptions manage karna
  - monthly bills generate karna
  - manual payments enter karna
  - reports aur notifications dekhna

- `Resident Portal`
  - flat resident ke liye
  - dashboard
  - subscriptions history
  - detailed monthly bill
  - online payment
  - profile aur notifications

Tech stack broad level par:

- `Frontend`: Next.js App Router
- `Backend`: Express.js
- `Database`: PostgreSQL
- `Auth`: Google OAuth based flow with DB user mapping
- `Payments`: Razorpay style online flow + admin manual payment flow
- `Notifications`: DB-backed + FCM support hooks

## 2. Folder Structure Samjho

### Root Level

- [backend](/Users/amaanabbas/p/Society/society-subscription/backend)
  - Express backend
- [frontend](/Users/amaanabbas/p/Society/society-subscription/frontend)
  - Next.js app
- [database](/Users/amaanabbas/p/Society/society-subscription/database)
  - schema and SQL files
- [docs](/Users/amaanabbas/p/Society/society-subscription/docs)
  - documentation

### Backend Important Structure

- [controllers](/Users/amaanabbas/p/Society/society-subscription/backend/controllers)
  - actual business logic
- [routes](/Users/amaanabbas/p/Society/society-subscription/backend/routes)
  - API route mapping
- [queries](/Users/amaanabbas/p/Society/society-subscription/backend/queries)
  - reusable SQL query strings
- [services](/Users/amaanabbas/p/Society/society-subscription/backend/services)
  - helper services like history, email, passport
- [config/db.js](/Users/amaanabbas/p/Society/society-subscription/backend/config/db.js)
  - DB connection

### Frontend Important Structure

- [frontend/app](/Users/amaanabbas/p/Society/society-subscription/frontend/app)
  - route pages
- [frontend/components](/Users/amaanabbas/p/Society/society-subscription/frontend/components)
  - shared UI components
- [frontend/services/api.js](/Users/amaanabbas/p/Society/society-subscription/frontend/services/api.js)
  - API call wrappers
- [frontend/services/useAuthGuard.js](/Users/amaanabbas/p/Society/society-subscription/frontend/services/useAuthGuard.js)
  - frontend route guard

## 3. Backend Architecture Ka Core Pattern

Backend mostly is pattern par kaam karta hai:

1. Route request receive hoti hai
2. Route controller function call karta hai
3. Controller validation karta hai
4. Controller direct `pool.query(...)` ya `client.query(...)` se DB hit karta hai
5. Transaction-needed cases me `BEGIN / COMMIT / ROLLBACK`
6. Result frontend ko JSON me return hota hai

Important route files:

- [adminRoutes.js](/Users/amaanabbas/p/Society/society-subscription/backend/routes/adminRoutes.js)
- [userRoutes.js](/Users/amaanabbas/p/Society/society-subscription/backend/routes/userRoutes.js)
- [paymentRoutes.js](/Users/amaanabbas/p/Society/society-subscription/backend/routes/paymentRoutes.js)
- [authRoutes.js](/Users/amaanabbas/p/Society/society-subscription/backend/routes/authRoutes.js)

Auth + RBAC:

- backend middleware admin routes ko protect karta hai
- resident admin endpoints access nahi kar sakta
- `requireRole("admin")` aur `requireRole("resident")` use hota hai

## 4. Database Connection Kaise Kaam Karta Hai

DB config:

- [db.js](/Users/amaanabbas/p/Society/society-subscription/backend/config/db.js)

Ye 2 ways support karta hai:

- `DATABASE_URL`
- fallback individual env vars (`DB_HOST`, `DB_USER`, etc.)

Meaning:

- deployment me tum direct connection string use kar sakte ho
- local me traditional host/user/password setup bhi chal sakta hai

## 5. Database Schema Overview

Main schema:

- [schema.sql](/Users/amaanabbas/p/Society/society-subscription/database/schema.sql)

Important tables aur unka role:

### `societies`

Purpose:

- society master table
- name, code, created date, go-live date

### `users`

Purpose:

- admin and resident users

Important fields:

- `email`
- `password`
- `google_id`
- `role`
- `flat_id`

Meaning:

- resident ka current flat `users.flat_id` se linked ho sakta hai
- Google login users ko `google_id` se map kiya jata hai

### `flats`

Purpose:

- actual flat records

Important fields:

- `flat_number`
- `flat_type`
- `owner_name`
- `email`
- `phone`
- `society_id`
- `is_active`
- `deleted_at`

Important design:

- flat deletion hard delete nahi hai
- deactivate/soft delete pattern use hua hai

### `subscription_plans`

Purpose:

- flat type wise subscription amount timeline

Important fields:

- `flat_type`
- `monthly_amount`
- `effective_from`
- `effective_to`

Important business rule:

- `effective_from` month ka first day hona chahiye
- overlapping ranges allowed nahi

### `monthly_records`

Purpose:

- har flat ka ek month-specific bill/status

Important fields:

- `flat_id`
- `month`
- `year`
- `amount`
- `status`
- `payment_mode`
- `payment_date`

Yahi monthly billing ka core table hai.

### `payments`

Purpose:

- actual payment ledger

Important fields:

- `flat_id`
- `month`
- `year`
- `amount`
- `payment_mode`
- `transaction_id`

Important:

- same flat + month + year par unique protection hai
- same bill 2 baar pay nahi ho sakta

### History Tables

- `flat_society_assignments`
- `flat_ownership_history`
- `flat_resident_assignments`

Purpose:

- flat ke assignments ka timeline preserve karna
- historical billing aur audit ke liye useful

### `subscription_plan_breakdown_versions`

Purpose:

- subscription plans ka detailed charge breakdown preserve karna

Ye detailed bill page me use hota hai.

### Notification Tables

- `notifications`
- `notification_recipients`
- `notification_tokens`

Purpose:

- notification content
- targeted recipients
- FCM device/browser tokens

## 6. Frontend to Backend Mapping

Ye sabse important practical section hai.

### Admin Login

Frontend:

- [admin/login/page.js](/Users/amaanabbas/p/Society/society-subscription/frontend/app/admin/login/page.js)

Backend:

- auth + Google flow

Behavior:

- Google login ke baad DB me user create/update hota hai
- admin login me role `admin` rakha jata hai

### Admin Dashboard

Frontend:

- [admin/dashboard/page.js](/Users/amaanabbas/p/Society/society-subscription/frontend/app/admin/dashboard/page.js)

Backend:

- [adminController.js](/Users/amaanabbas/p/Society/society-subscription/backend/controllers/adminController.js)
- route: `GET /api/admin/dashboard`

Returns:

- total flats
- total collected
- pending payments count
- pending amount
- current month collection rate
- payment mode breakdown
- monthly trend
- pending list
- recent payments

### Flats Management

Frontend:

- [admin/flats/page.js](/Users/amaanabbas/p/Society/society-subscription/frontend/app/admin/flats/page.js)

Backend:

- [flatController.js](/Users/amaanabbas/p/Society/society-subscription/backend/controllers/flatController.js)

Routes:

- `GET /api/admin/flats`
- `POST /api/admin/flats`
- `PUT /api/admin/flats/:id`
- `DELETE /api/admin/flats/:id`

Behavior:

- flat create
- edit
- deactivate
- resident assignment
- history entry create

### Subscriptions Management

Frontend:

- [admin/subscriptions/page.js](/Users/amaanabbas/p/Society/society-subscription/frontend/app/admin/subscriptions/page.js)

Backend:

- [subscriptionController.js](/Users/amaanabbas/p/Society/society-subscription/backend/controllers/subscriptionController.js)

Routes:

- `GET /api/admin/subscriptions`
- `POST /api/admin/subscriptions`
- `PUT /api/admin/subscriptions/:id`

Behavior:

- new plan add
- bounded plan with `effective_to`
- existing plan edit
- no overlap
- no invalid month-start
- billed range edit protection

### Monthly Records

Frontend:

- [admin/monthly-records/page.js](/Users/amaanabbas/p/Society/society-subscription/frontend/app/admin/monthly-records/page.js)

Backend:

- [monthlyRecordController.js](/Users/amaanabbas/p/Society/society-subscription/backend/controllers/monthlyRecordController.js)

Routes:

- `GET /api/admin/monthly-records`
- `POST /api/admin/monthly-records/generate`
- `POST /api/admin/monthly-records/pending`
- `POST /api/admin/monthly-records/:id/mark-paid`

Behavior:

- selected month ke liye every active flat show hota hai
- missing bill ho to derived pending status dikh sakti hai
- admin mark paid kar sakta hai
- selected month generate ho sakta hai
- all gaps historical backfill ho sakte hain

### Manual Payment Entry

Frontend:

- [admin/payment-entry/page.js](/Users/amaanabbas/p/Society/society-subscription/frontend/app/admin/payment-entry/page.js)

Backend:

- [paymentController.js](/Users/amaanabbas/p/Society/society-subscription/backend/controllers/paymentController.js)

Route:

- `POST /api/admin/payment-entry`

Behavior:

- cash/UPI/manual payment support
- missing monthly record auto-create
- mark paid

### Reports

Frontend:

- [admin/reports/page.js](/Users/amaanabbas/p/Society/society-subscription/frontend/app/admin/reports/page.js)

Backend:

- [reportController.js](/Users/amaanabbas/p/Society/society-subscription/backend/controllers/reportController.js)

Routes:

- `GET /api/admin/reports/monthly`
- `GET /api/admin/reports/yearly`

### Notifications

Frontend:

- [admin/notifications/page.js](/Users/amaanabbas/p/Society/society-subscription/frontend/app/admin/notifications/page.js)

Backend:

- [notificationController.js](/Users/amaanabbas/p/Society/society-subscription/backend/controllers/notificationController.js)

Behavior:

- all residents
- selected residents
- DB persistence
- FCM/browser notification token flow

### Admin Profile / User Roles

Frontend:

- [admin/profile/page.js](/Users/amaanabbas/p/Society/society-subscription/frontend/app/admin/profile/page.js)

Backend:

- [adminController.js](/Users/amaanabbas/p/Society/society-subscription/backend/controllers/adminController.js)
- [userAdminController.js](/Users/amaanabbas/p/Society/society-subscription/backend/controllers/userAdminController.js)

Behavior:

- admin profile update
- password change
- role management

### Resident Dashboard

Frontend:

- [dashboard/page.js](/Users/amaanabbas/p/Society/society-subscription/frontend/app/dashboard/page.js)

Backend:

- [userController.js](/Users/amaanabbas/p/Society/society-subscription/backend/controllers/userController.js)

Returns:

- current month status
- pending amount
- payment history overview
- notifications

### Resident Monthly Subscriptions List

Frontend:

- [subscriptions/page.js](/Users/amaanabbas/p/Society/society-subscription/frontend/app/subscriptions/page.js)

Backend:

- route: `GET /api/user/subscriptions`

Shows:

- amount
- status
- payment mode
- receipt access
- full payment history

### Resident Detailed Subscription Page

Frontend:

- [subscriptions/[month]/page.js](/Users/amaanabbas/p/Society/society-subscription/frontend/app/subscriptions/[month]/page.js)

Backend:

- route: `GET /api/user/subscriptions/:year/:month`
- receipt route: `GET /api/user/receipt/:id`

Shows:

- full breakdown of charges
- payment date
- payment mode
- transaction and receipt info

### Resident Pay Now

Frontend:

- [pay-now/page.js](/Users/amaanabbas/p/Society/society-subscription/frontend/app/pay-now/page.js)

Backend:

- [paymentController.js](/Users/amaanabbas/p/Society/society-subscription/backend/controllers/paymentController.js)

Behavior:

- online payment order create
- payment verify
- receipt generate

## 7. Authentication and Access Control

Important concept:

- frontend guard alag hota hai
- backend guard alag hota hai
- secure system ke liye backend guard mandatory hota hai

Frontend:

- [useAuthGuard.js](/Users/amaanabbas/p/Society/society-subscription/frontend/services/useAuthGuard.js)

Backend:

- role middleware routes me directly apply hota hai

Example:

- resident `/admin/flats` open kare
  - frontend ideally usko redirect karega
  - backend phir bhi `403` dega

Yani security backend level par enforced hai.

## 8. History-Based Design Kyun Important Hai

Project ka strongest part ye hai ki flat-related changes ko sirf overwrite nahi kiya gaya, timeline preserve ki gayi hai.

Matlab:

- owner change hua
- resident change hua
- society assignment change hua

To previous state lose nahi hoti.

Isse benefits:

- historical billing samajh aata hai
- audit trail milta hai
- reports trustworthy rehte hain
- flat deactivation ke baad bhi purane data survive karta hai

## 9. Edge Cases Kaise Handle Kiye Gaye

### Edge Case 1: Admin deletes flat but payments exist

Handled in:

- [flatController.js](/Users/amaanabbas/p/Society/society-subscription/backend/controllers/flatController.js)

Behavior:

- hard delete nahi hota
- flat deactivate hota hai
- `payments` preserved
- `monthly_records` preserved
- resident unlink ho sakta hai
- historical data reports me available rehta hai

Why important:

- financial history kabhi lose nahi honi chahiye

### Edge Case 2: User pays twice

Handled in:

- [paymentController.js](/Users/amaanabbas/p/Society/society-subscription/backend/controllers/paymentController.js)
- [monthlyRecordController.js](/Users/amaanabbas/p/Society/society-subscription/backend/controllers/monthlyRecordController.js)

Protection layers:

- existing payment total check
- duplicate transaction id check
- DB unique on `payments(flat_id, month, year)`
- already paid bill re-pay reject

Why important:

- accidental double payment
- webhook duplicate retry
- admin/user duplicate action

### Edge Case 3: Month record doesn’t exist yet

Handled in:

- [paymentController.js](/Users/amaanabbas/p/Society/society-subscription/backend/controllers/paymentController.js)
- [monthlyRecordController.js](/Users/amaanabbas/p/Society/society-subscription/backend/controllers/monthlyRecordController.js)

Behavior:

- admin manual payment ke time missing `monthly_record` auto-create ho sakta hai
- monthly records page missing bill ko derive karke pending show kar sakti hai

Why important:

- admin ka kaam missing data ki wajah se block na ho

### Edge Case 4: Plan changes mid-year

Handled in:

- [subscriptionController.js](/Users/amaanabbas/p/Society/society-subscription/backend/controllers/subscriptionController.js)

Rules:

- overlapping plan ranges reject
- `effective_from` first day of month
- `effective_to` optional but supported
- historical bounded plan allowed
- billed range mutation block

Why important:

- mid-year price revision real-world requirement hai
- but old months ka accounting break nahi hona chahiye

### Edge Case 5: Resident tries to access admin page

Handled in:

- frontend auth guard
- backend role middleware

Why important:

- UI hide karna enough nahi hota
- API level access block hona zaruri hai

### Edge Case 6: Flat deactivated but number should be reused

Handled in:

- flat deactivation logic
- active-flat partial unique pattern

Important:

- old history preserved
- new owner ke liye same flat number dobara use ho sakta hai

### Edge Case 7: Legacy invalid subscription date

Issue:

- old DB row me `effective_from` first day of month nahi tha

Handled:

- backend validation tighten ki gayi
- schema check add hua
- UI edit fallback normalize karta hai
- one-time DB fix applied

## 10. Subscription Breakdown Logic

Initial version me detail bill mostly single line maintenance tha.

Ab:

- plan ke saath breakdown versions store kiye ja sakte hain
- resident detailed page latest valid breakdown use karti hai

Practical meaning:

Future me tum ye breakdown rakh sakte ho:

- maintenance
- lift charges
- water
- parking
- sinking fund

Aur resident ko detail page par itemized breakdown dikhega.

## 11. Manual Payment Flow Ka Exact Logic

Admin manual payment flow important hai. Iska logic roughly:

1. admin flat select karta hai
2. month/year select karta hai
3. backend check karta hai
   - flat valid hai?
   - month valid hai?
   - plan exist karta hai?
   - bill already paid to nahi?
4. agar monthly record missing hai aur billable hai to create hota hai
5. `payments` me insert hota hai
6. `monthly_records` status `PAID` hota hai

Yahi reason hai ki monthly-records page se bhi “Mark Paid” practically admin payment-entry flow use karke stable bana diya gaya.

## 12. Dashboard Logic Summary

### Admin Dashboard

Focus:

- society financial health
- collection trend
- pending amount
- payment mode breakdown
- recent payments

### Resident Dashboard

Focus:

- current month ka bill
- pending amount
- payment history overview
- notifications

## 13. Notifications Flow

Resident notifications 2 ways se aati hain:

- saved DB notifications
- foreground browser push notification updates

Admin side:

- general notification
- selected residents notification

Resident side:

- dashboard aur notifications endpoint se list

## 14. Reports Flow

Reports backend:

- monthly report
- yearly report
- CSV and PDF support

Iska matlab business/accounting export ke liye base ready hai.

## 15. Testing Ka Status

Backend me automated test suite kaafi useful hai.

Covered areas include:

- auth
- role changes
- payment order
- receipt access restriction
- subscription detail
- admin mark paid
- notification visibility
- duplicate flat rejection
- deactivation with history preservation
- flat history creation
- subscription overlap validation
- effective_to support
- monthly generation edge cases
- manual payment auto-record creation
- double payment rejection
- dashboard summary
- monthly records listing
- resident dashboard payload

Latest verified state:

- backend tests passed: `36/36`
- frontend build passed

## 16. Important Validations Jo Yaad Rakhne Chahiye

### Flats

- active duplicate flat number reject
- billed flat ka number/type change restricted ho sakta hai

### Subscription Plans

- flat type allowed set me hona chahiye
- positive amount
- first day of month start
- no overlap
- billed range unsafe update reject

### Payments

- duplicate bill payment reject
- duplicate transaction reject
- partial invalid manual payment reject

### Monthly Records

- invalid month/year reject
- future billing generate reject

## 17. Agar Future Me Extend Karna Ho To Kahaan Se Start Karna

### Agar aur charge heads add karne hain

Start from:

- [subscriptionController.js](/Users/amaanabbas/p/Society/society-subscription/backend/controllers/subscriptionController.js)
- [subscription_plan_breakdown_versions](/Users/amaanabbas/p/Society/society-subscription/database/schema.sql)

### Agar society-wise analytics chahiye

Start from:

- `reports`
- `admin dashboard`
- `flats.society_id`

### Agar partial payments support karni hai

Current system mostly full-bill philosophy follow karta hai.

Ye change karne ke liye update karna padega:

- `payments` aggregation rules
- `monthly_records.status` transition
- payment entry UI
- resident dashboard pending calculation

### Agar audit logs aur detailed admin action logs chahiye

Ek separate `activity_logs` table add karna best rahega.

## 18. Known Practical Notes

- Next.js dev cache kabhi-kabhi corrupt ho rahi thi
  - clean script add ki gayi
- receipt direct API link browser auth issue create kar sakta hai
  - isliye receipt access mostly detail page route se safer hai
- live DB aur repo schema ko aligned rakhna important hai
  - especially flat uniqueness and subscription date constraints

## 19. Final Practical Summary

Project ka current design strong isliye hai kyunki:

- sirf CRUD nahi, real business rules enforce kiye gaye
- financial history preserve hoti hai
- subscription timeline proper hai
- billing month-wise deterministic hai
- admin aur resident responsibilities clearly split hain
- edge cases soch kar flows banaye gaye hain

Simple words me:

- `flats` represent identity + lifecycle
- `subscription_plans` represent pricing timeline
- `monthly_records` represent bill state
- `payments` represent actual money movement
- history tables represent traceability
- dashboards represent summary views

Ye separation hi system ko maintainable banata hai.

## 20. Recommended Next Maintenance Habit

Har significant feature change ke saath ye 4 cheezein ek saath karna best rahega:

1. backend validation update
2. frontend form update
3. DB constraint/schema update if needed
4. ek regression test add

Isi approach ki wajah se current project ka behavior kaafi stable hua hai.
