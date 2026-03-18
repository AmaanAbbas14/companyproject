# Backend Explained In Hinglish

Ye file tumhare project ke backend ko detail me samjhane ke liye bani hai. Iska maksad ye hai ki tum easily samajh sako:

- backend ka structure kya hai
- request app me enter kahan hoti hai
- auth kaise kaam karta hai
- routes kis controller ko hit karti hain
- controllers DB se kaise baat karte hain
- services ka role kya hai
- payments, notifications, subscriptions aur history ka flow kaise kaam karta hai

Backend root:

- [backend](/Users/amaanabbas/p/Society/society-subscription/backend)

## 1. Backend Kya Use Kar Raha Hai

Is backend me main stack hai:

- `Node.js`
- `Express`
- `PostgreSQL`
- `JWT auth`
- `Passport Google OAuth`
- `Razorpay`
- `Firebase Admin`
- `SMTP email`

Simple language me:

- Express request handle karta hai
- Postgres data store karta hai
- JWT login ke baad identity maintain karta hai
- Passport Google sign-in ke liye hai
- Razorpay online payments ke liye hai
- Firebase push notifications ke liye hai
- email service reminders / reset links ke liye hai

## 2. Backend Folder Structure

Important folders/files:

- [app.js](/Users/amaanabbas/p/Society/society-subscription/backend/app.js)
- [server.js](/Users/amaanabbas/p/Society/society-subscription/backend/server.js)
- [config/db.js](/Users/amaanabbas/p/Society/society-subscription/backend/config/db.js)
- [routes](/Users/amaanabbas/p/Society/society-subscription/backend/routes)
- [controllers](/Users/amaanabbas/p/Society/society-subscription/backend/controllers)
- [queries](/Users/amaanabbas/p/Society/society-subscription/backend/queries)
- [services](/Users/amaanabbas/p/Society/society-subscription/backend/services)
- [middleware](/Users/amaanabbas/p/Society/society-subscription/backend/middleware)
- [tests](/Users/amaanabbas/p/Society/society-subscription/backend/tests)
- [scripts/seed.js](/Users/amaanabbas/p/Society/society-subscription/backend/scripts/seed.js)

Iska role roughly aisa hai:

- `routes` decide karti hain request kahan jayegi
- `controllers` business logic chalate hain
- `queries` SQL centralized rakhte hain
- `services` reusable external/business helpers hain
- `middleware` common request processing handle karta hai

## 3. Entry Point: `server.js`

File:

- [server.js](/Users/amaanabbas/p/Society/society-subscription/backend/server.js)

Ye backend ka actual boot file hai.

Isme kya hota hai:

1. `.env` load hoti hai
2. `app.js` import hota hai
3. port decide hota hai
4. express server listen karta hai

Simple meaning:

- ye file sirf server ko start karti hai
- actual request handling `app.js` me hoti hai

## 4. Main Express App: `app.js`

File:

- [app.js](/Users/amaanabbas/p/Society/society-subscription/backend/app.js)

Ye backend ka central wiring file hai.

Isme ye kaam hote hain:

- Express app create hota hai
- `cors()` enable hota hai
- `express.json()` enable hota hai
- raw body capture hoti hai
- `morgan` logging hoti hai
- `passport.initialize()` hota hai
- health route define hoti hai
- admin/user/payment/auth routes mount hoti hain
- global error handler last me lagta hai

Important line-level concepts:

- `app.use(cors())`
  - frontend aur backend different ports par chal sakein

- `express.json({ verify: ... })`
  - request body parse hoti hai
  - saath me `req.rawBody` save hota hai
  - webhook verification jaisi cheezon me useful

- `passport.initialize()`
  - Google OAuth strategy ready hoti hai

- `app.use("/api/admin", adminRoutes)`
- `app.use("/api/user", userRoutes)`
- `app.use("/api/payments", paymentRoutes)`
- `app.use("/auth", authRoutes)`

Matlab backend route groups me organize hai.

## 5. DB Connection: `config/db.js`

File:

- [db.js](/Users/amaanabbas/p/Society/society-subscription/backend/config/db.js)

Ye file PostgreSQL connection manage karti hai.

Iska kaam:

- database URL read karna
- pool create karna
- baaki app ko `pool.query(...)` dena

Pool ka fayda:

- har request nayi DB connection manually open/close nahi karti
- performance better hoti hai

Practical use:

- almost har controller yahi pool import karta hai

## 6. Middleware Layer

Backend me 3 important middleware files hain:

- [auth.js](/Users/amaanabbas/p/Society/society-subscription/backend/middleware/auth.js)
- [asyncHandler.js](/Users/amaanabbas/p/Society/society-subscription/backend/middleware/asyncHandler.js)
- [errorHandler.js](/Users/amaanabbas/p/Society/society-subscription/backend/middleware/errorHandler.js)

### 6.1 `auth.js`

Isme 2 main functions hain:

- `auth`
- `requireRole`

#### `auth`

Kaam:

- `Authorization: Bearer <token>` header padhta hai
- JWT verify karta hai
- decoded user `req.user` me daal deta hai

Fail cases:

- token missing -> `401`
- invalid token -> `401`

#### `requireRole(role)`

Kaam:

- `req.user.role` check karta hai
- role mismatch par `403 Forbidden`

Use:

- admin routes ko resident se protect karna
- resident routes ko admin se protect karna

### 6.2 `asyncHandler.js`

Kaam:

- async controller functions me try/catch boilerplate kam karta hai
- thrown error ko next middleware tak pass karta hai

Simple meaning:

- controller error aaye to app crash nahi karegi
- error global handler tak pohonch jayegi

### 6.3 `errorHandler.js`

Kaam:

- final error response bhejna
- standardized JSON error response dena

## 7. Route Groups

Backend 4 main route groups me divided hai:

1. admin routes
2. user routes
3. payment routes
4. auth routes

## 8. Admin Routes

File:

- [adminRoutes.js](/Users/amaanabbas/p/Society/society-subscription/backend/routes/adminRoutes.js)

Route design:

- `POST /api/admin/login`
- baaki sab protected admin routes

Important idea:

- login public hai
- login ke baad `router.use(auth, requireRole("admin"))`
- uske baad saari routes admin-only ho jati hain

### Admin route categories

- dashboard
- profile
- flats
- subscriptions
- monthly records
- manual payment
- reports
- notifications
- users / roles
- societies

## 9. User Routes

File:

- [userRoutes.js](/Users/amaanabbas/p/Society/society-subscription/backend/routes/userRoutes.js)

Structure:

- `POST /api/user/login`
- baaki sab `auth + requireRole("resident")`

Resident route categories:

- dashboard
- subscription history
- subscription detail
- receipt
- profile
- password change
- notification token save
- notifications list

## 10. Payment Routes

File:

- [paymentRoutes.js](/Users/amaanabbas/p/Society/society-subscription/backend/routes/paymentRoutes.js)

Routes:

- `POST /api/payments/order`
- `POST /api/payments/verify`
- `POST /api/payments/webhook`

Meaning:

- resident order create karta hai
- successful payment verify hoti hai
- webhook external callback handle karta hai

## 11. Auth Routes

File:

- [authRoutes.js](/Users/amaanabbas/p/Society/society-subscription/backend/routes/authRoutes.js)

Ye login se thoda alag auth utilities ke liye hai:

- Google OAuth
- forgot password
- reset password

Routes:

- `/auth/google`
- `/auth/google/callback`
- `/auth/forgot-password`
- `/auth/reset-password`

## 12. Backend Request Flow Ek Example Se

Chalo ek request ka full flow samajhte hain.

Example:

- resident dashboard open hota hai

Frontend request:

- `GET /api/user/dashboard`

Backend flow:

1. route `userRoutes.js` me match hoti hai
2. `auth` JWT verify karta hai
3. `requireRole("resident")` role check karta hai
4. `userController.userDashboard` run hota hai
5. controller DB queries chalata hai
6. JSON response frontend ko milti hai

Ye hi high-level pattern almost har feature me repeat hota hai.

## 13. Controllers Ka Role

Controllers project ka dimaag hain.

Folder:

- [controllers](/Users/amaanabbas/p/Society/society-subscription/backend/controllers)

Controllers decide karti hain:

- request valid hai ya nahi
- kaunsi query chalani hai
- kaunsa service call karna hai
- response kya bhejna hai

Important controller files:

- `authController.js`
- `adminController.js`
- `flatController.js`
- `subscriptionController.js`
- `monthlyRecordController.js`
- `paymentController.js`
- `notificationController.js`
- `reportController.js`
- `userController.js`
- `userAdminController.js`
- `societyController.js`
- `pdfReports.js`

## 14. `authController.js`

File:

- [authController.js](/Users/amaanabbas/p/Society/society-subscription/backend/controllers/authController.js)

Is controller ka kaam:

- admin login
- resident login
- forgot password
- reset password

### Admin Login

- admin credentials verify
- role check
- JWT issue

### Resident Login

- resident credentials verify
- resident JWT issue

### Forgot Password

- email identify
- reset token generate
- email or dev-link return

### Reset Password

- token verify
- new password save

## 15. `adminController.js`

File:

- [adminController.js](/Users/amaanabbas/p/Society/society-subscription/backend/controllers/adminController.js)

Kaam:

- admin dashboard stats
- admin profile update
- password change

Dashboard me ye data combine hota hai:

- total flats
- total collected
- pending count
- pending amount
- payment trends
- payment mode breakdown

Matlab ye controller ek aggregation controller hai.

## 16. `flatController.js`

File:

- [flatController.js](/Users/amaanabbas/p/Society/society-subscription/backend/controllers/flatController.js)

Kaam:

- flats list
- flat create
- flat detail
- flat update
- flat deactivate

Important business logic:

- duplicate active flat number block
- flat type validate
- optional resident assign
- history rows create
- deactivate par delete nahi, soft deactivate
- old payments/history preserve
- same flat number later reuse allow

Ye project ke most important controllers me se ek hai.

## 17. `subscriptionController.js`

File:

- [subscriptionController.js](/Users/amaanabbas/p/Society/society-subscription/backend/controllers/subscriptionController.js)

Kaam:

- plans list
- new plan create
- existing plan edit

Important rules:

- `flat_type` valid hona chahiye
- `effective_from` first day of month hona chahiye
- overlapping plans reject
- bounded plan `effective_to` allowed
- historical plan backfill support
- billed timelines par unsafe updates block

Ye controller mid-year plan change edge case handle karta hai.

## 18. `monthlyRecordController.js`

File:

- [monthlyRecordController.js](/Users/amaanabbas/p/Society/society-subscription/backend/controllers/monthlyRecordController.js)

Kaam:

- monthly records list
- selected month generation
- historical pending generation
- mark paid

Important logic:

- every active flat ke liye status derive karna
- missing plan wale flats ko issues category me dikhana
- already billed month ko duplicate generate na karna
- historical gaps backfill karna

Ye admin monthly records page ka backend heart hai.

## 19. `paymentController.js`

File:

- [paymentController.js](/Users/amaanabbas/p/Society/society-subscription/backend/controllers/paymentController.js)

Ye controller online aur manual dono payment flow handle karta hai.

Main responsibilities:

- Razorpay order create
- Razorpay verify
- webhook handle
- admin manual payment

Important edge case handling:

- duplicate payment reject
- same bill twice pay nahi ho sakta
- partial invalid manual payment reject
- missing monthly record ho to manual payment se pehle create karna
- flat/month validity check

Ye financial correctness ke liye critical controller hai.

## 20. `notificationController.js`

File:

- [notificationController.js](/Users/amaanabbas/p/Society/society-subscription/backend/controllers/notificationController.js)

Kaam:

- notifications list
- admin notification create
- resident notification token save

Iske under 3 layers ka kaam hota hai:

1. DB me notification save
2. selected recipients save
3. Firebase/email send attempt

Important:

- selected residents validation hoti hai
- token table se push tokens fetch hote hain
- resident side notifications DB se visible hoti hain

## 21. `reportController.js`

File:

- [reportController.js](/Users/amaanabbas/p/Society/society-subscription/backend/controllers/reportController.js)

Kaam:

- monthly financial report
- yearly report

Data sources:

- payments
- monthly_records
- payment modes

Use:

- admin reports page

## 22. `userController.js`

File:

- [userController.js](/Users/amaanabbas/p/Society/society-subscription/backend/controllers/userController.js)

Resident-facing main logic isi file me hai.

Features:

- resident dashboard
- subscription history
- subscription detail
- payment receipt
- profile update
- password change

Is controller ka main goal hai:

- resident ko sirf apna data dikhna chahiye
- doosre flat/user ka data leak nahi hona chahiye

## 23. `userAdminController.js`

File:

- [userAdminController.js](/Users/amaanabbas/p/Society/society-subscription/backend/controllers/userAdminController.js)

Kaam:

- resident list
- resident create
- role update
- resident delete

Important rule:

- current admin apna khud ka admin role remove nahi kar sakta

Ye admin profile page ke user role manager me use hota hai.

## 24. `societyController.js`

File:

- [societyController.js](/Users/amaanabbas/p/Society/society-subscription/backend/controllers/societyController.js)

Kaam:

- society create
- society list

Ye future multi-society support ke liye useful hai.

## 25. `pdfReports.js`

File:

- [pdfReports.js](/Users/amaanabbas/p/Society/society-subscription/backend/controllers/pdfReports.js)

Kaam:

- monthly records ka PDF generate karna

Use:

- admin monthly records page par download PDF

## 26. Query Files Ka Role

Folder:

- [queries](/Users/amaanabbas/p/Society/society-subscription/backend/queries)

In files ka kaam:

- SQL strings ko controllers se alag rakhna
- code cleaner banana
- SQL reuse easy banana

Important files:

- [flatQueries.js](/Users/amaanabbas/p/Society/society-subscription/backend/queries/flatQueries.js)
- [monthlyQueries.js](/Users/amaanabbas/p/Society/society-subscription/backend/queries/monthlyQueries.js)
- [notificationQueries.js](/Users/amaanabbas/p/Society/society-subscription/backend/queries/notificationQueries.js)
- [paymentQueries.js](/Users/amaanabbas/p/Society/society-subscription/backend/queries/paymentQueries.js)
- [reportQueries.js](/Users/amaanabbas/p/Society/society-subscription/backend/queries/reportQueries.js)
- [subscriptionQueries.js](/Users/amaanabbas/p/Society/society-subscription/backend/queries/subscriptionQueries.js)
- [userQueries.js](/Users/amaanabbas/p/Society/society-subscription/backend/queries/userQueries.js)

Pattern:

- controller data validate karta hai
- query file SQL provide karti hai
- DB result response me jata hai

## 27. Services Ka Role

Folder:

- [services](/Users/amaanabbas/p/Society/society-subscription/backend/services)

Services reusable helpers ya external integrations handle karti hain.

Important services:

- `jwt.js`
- `passport.js`
- `razorpay.js`
- `email.js`
- `fcm.js`
- `history.js`

### 27.1 `jwt.js`

Kaam:

- JWT sign karna
- auth login response me token banana

### 27.2 `passport.js`

Kaam:

- Google OAuth strategy configure karna
- Google profile ko DB user se map karna

Important:

- `google_id` save hota hai
- existing email/user reuse ho sakta hai
- role state ke according admin/resident mapping hoti hai

### 27.3 `razorpay.js`

Kaam:

- Razorpay client initialize karna
- order generation me use hota hai

### 27.4 `email.js`

Kaam:

- password reset mails
- notification emails

Fallback behavior:

- SMTP missing ho to graceful skip possible

### 27.5 `fcm.js`

Kaam:

- Firebase Admin initialize karna
- token list par multicast push bhejna

Important:

- config missing ho to safe skip karta hai

### 27.6 `history.js`

Kaam:

- flat history tables me insert/update helpers

Ye soft-delete aur assignment tracking ko cleaner banata hai.

## 28. Auth Flow Backend Level Par

### Local Login

1. frontend login form submit karta hai
2. `/api/admin/login` ya `/api/user/login` hit hota hai
3. controller user verify karta hai
4. JWT sign hoti hai
5. frontend token save karta hai

### Protected Route

1. frontend request ke saath bearer token bhejta hai
2. `auth` middleware token verify karta hai
3. `req.user` set hota hai
4. `requireRole` role validate karta hai
5. controller execute hota hai

### Google Login

1. frontend `/auth/google?role=...` open karta hai
2. Google callback aata hai
3. Passport user resolve karta hai
4. JWT issue hoti hai
5. frontend callback page token save karti hai

## 29. Billing Flow Backend Level Par

Pure backend flow ko simple sequence me samjho:

1. Admin flat create karta hai
   - `flatController`
   - optional history write

2. Admin subscription plan create karta hai
   - `subscriptionController`
   - breakdown version save

3. Admin month generate karta hai
   - `monthlyRecordController`
   - plan resolve hota hai
   - `monthly_records` rows banti hain

4. Resident pay karta hai ya admin manual entry karta hai
   - `paymentController`
   - payment save hoti hai
   - record `PAID` hota hai

5. Dashboard/reports
   - `adminController` / `reportController`
   - aggregated data response

## 30. Notification Flow Backend Level Par

### In-App Notification Flow

1. admin `/api/admin/notifications` hit karta hai
2. `notificationController.createNotification`
3. `notifications` me row insert
4. selected mode ho to `notification_recipients` insert
5. resident `/api/user/notifications` fetch karta hai

### Push Notification Flow

1. resident token save karta hai `/api/user/notifications/token`
2. token `notification_tokens` me save hota hai
3. admin notification bhejta hai
4. backend `fcm.sendToTokens(...)` call karta hai

### Email Notification Flow

1. selected/all residents identify hote hain
2. `email.sendEmails(...)` call hota hai

## 31. Why This Backend Structure Good Hai

Is backend me separation kaafi achhi hai:

- routes thin hain
- controllers business logic handle karte hain
- queries SQL ko separate rakhti hain
- services external integrations handle karti hain
- middleware auth/error ko central rakhta hai

Ye future me maintain karna easy banata hai.

## 32. Edge Cases Backend Kaise Handle Karta Hai

### Admin Deletes Flat But Payments Exist

Actual behavior:

- hard delete nahi
- deactivate hota hai
- history aur payments remain

Relevant files:

- [flatController.js](/Users/amaanabbas/p/Society/society-subscription/backend/controllers/flatController.js)
- [history.js](/Users/amaanabbas/p/Society/society-subscription/backend/services/history.js)

### User Pays Twice

Handled in:

- [paymentController.js](/Users/amaanabbas/p/Society/society-subscription/backend/controllers/paymentController.js)

Protection:

- app-level checks
- DB unique constraint

### Month Record Doesn’t Exist Yet

Handled in:

- [paymentController.js](/Users/amaanabbas/p/Society/society-subscription/backend/controllers/paymentController.js)
- [monthlyRecordController.js](/Users/amaanabbas/p/Society/society-subscription/backend/controllers/monthlyRecordController.js)

Behavior:

- missing bill create karne ki koshish hoti hai if valid

### Plan Changes Mid-Year

Handled in:

- [subscriptionController.js](/Users/amaanabbas/p/Society/society-subscription/backend/controllers/subscriptionController.js)

Behavior:

- effective timeline maintained
- overlapping reject

### Resident Tries Admin Route

Handled in:

- [auth.js](/Users/amaanabbas/p/Society/society-subscription/backend/middleware/auth.js)
- [adminRoutes.js](/Users/amaanabbas/p/Society/society-subscription/backend/routes/adminRoutes.js)

Response:

- `403 Forbidden`

## 33. Testing Backend

Tests file:

- [api.test.js](/Users/amaanabbas/p/Society/society-subscription/backend/tests/api.test.js)

Ye tests verify karte hain:

- login
- forgot password
- dashboard
- monthly records
- flat edge cases
- subscription edge cases
- manual payment
- double payment prevention
- notifications visibility

Current confidence indicator:

- backend tests passing ho to core business rules healthy hain

## 34. Seed Script

File:

- [seed.js](/Users/amaanabbas/p/Society/society-subscription/backend/scripts/seed.js)

Kaam:

- initial DB data insert karna
- local demo/setup easy banana

Seed order important hota hai because:

- parent tables pehle
- child tables baad me

## 35. Typical Debugging Soch

Backend issue aaye to is order me dekhna best hai:

1. route hit ho rahi hai?
2. JWT/role pass ho raha hai?
3. controller validation fail ho rahi hai?
4. query result expected hai?
5. service external config missing to nahi?
6. DB constraint reject to nahi kar raha?

Ye order debugging fast banata hai.

## 36. Ek Full Example: Admin Manual Payment Entry

Request:

- `POST /api/admin/payment-entry`

Flow:

1. admin token verify
2. role admin verify
3. paymentController input validate karta hai
4. flat/month/year check hota hai
5. monthly bill missing hai to create karne ki koshish hoti hai
6. duplicate ya invalid payment block hoti hai
7. `payments` me row insert hoti hai
8. `monthly_records.status` update hota hai
9. success response frontend ko milti hai

Is example se tum backend architecture ki full style samajh sakte ho.

## 37. Final Mental Model

Backend ko ek line me samjho:

- routes request ko place tak le jaati hain
- middleware decide karta hai allowed hai ya nahi
- controllers business rule apply karte hain
- queries DB se data laati hain
- services external kaam karte hain
- response frontend ko mil jata hai

Ye backend kaafi clean style follow karta hai aur society subscription jaise CRUD + billing + auth + notification project ke liye suitable hai.

## 38. Best Reading Order

Agar tum backend ko practically samajhna chahte ho to ye order best hai:

1. [app.js](/Users/amaanabbas/p/Society/society-subscription/backend/app.js)
2. [auth.js](/Users/amaanabbas/p/Society/society-subscription/backend/middleware/auth.js)
3. route files
4. `authController.js`
5. `flatController.js`
6. `subscriptionController.js`
7. `monthlyRecordController.js`
8. `paymentController.js`
9. `notificationController.js`
10. query files
11. service files

Is order me padhoge to backend naturally samajh aayega.
