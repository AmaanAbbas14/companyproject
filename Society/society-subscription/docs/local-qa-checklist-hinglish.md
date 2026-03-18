# Local QA Checklist (Hinglish)

Ye file tumhare project ko local machine par manually test karne ke liye bani hai. Iska goal simple hai: tum step-by-step check kar sako ki frontend, backend, database, auth, payments, subscriptions, notifications, aur edge cases expected tarike se kaam kar rahe hain.

## 1. Start Karne Se Pehle

Ensure ye cheezein ready hon:

- PostgreSQL chal raha ho
- backend `.env` configured ho
- frontend `.env.local` configured ho
- database schema applied ho
- seed data ya test users available hon

Recommended commands:

```bash
cd /Users/amaanabbas/p/Society/society-subscription/backend
npm test
```

Expected:

- `37/37` tests pass

```bash
cd /Users/amaanabbas/p/Society/society-subscription/frontend
npm run dev:clean
```

Expected:

- frontend `localhost:3000` par open ho
- missing chunk / `.next` wale errors na aayein

Backend ko alag terminal me chalao:

```bash
cd /Users/amaanabbas/p/Society/society-subscription/backend
npm start
```

Expected:

- backend `localhost:4000` par chalna chahiye

## 2. Health Check

Browser ya Postman me:

- `GET http://localhost:4000/health`

Expected:

- response `ok` ya healthy payload mile

## 3. Landing Page

Open:

- `http://localhost:3000/`

Check:

- page load ho
- resident aur admin portal links/CTA visible hon
- design broken na ho

Expected:

- koi server error ya hydration error nahi aani chahiye

## 4. Admin Login Flow

Open:

- `http://localhost:3000/admin/login`

Check:

- login form open ho
- Google continue / current login mechanism visible ho
- forgot password link visible ho

Test:

1. invalid credentials try karo
2. valid admin login try karo

Expected:

- invalid login par error aaye
- valid login par `/admin/dashboard` open ho
- localStorage me token aur user save ho

## 5. Resident Login Flow

Open:

- `http://localhost:3000/login`

Check:

- resident login form visible ho
- forgot password link visible ho

Test:

1. invalid login
2. valid resident login

Expected:

- invalid par error
- valid par `/dashboard`

## 6. Forgot Password Flow

Resident:

- `/forgot-password`
- valid resident email enter karo

Admin:

- `/admin/forgot-password`
- valid admin email enter karo

Expected:

- success message mile
- local/dev mode me reset link response se mil sakta hai
- reset page open hoke new password set ho jana chahiye

Reset pages:

- `/reset-password?token=...`
- `/admin/reset-password?token=...`

Expected:

- new password submit hone ke baad success
- new password se login ho jana chahiye

## 7. Admin Dashboard

Open:

- `/admin/dashboard`

Check:

- stats visible hon:
  - total flats
  - total collected
  - pending payments
  - pending amount
- charts visible hon
- recent data sections load hon

Expected:

- page blank ya crash na ho
- numbers backend se aa rahe hon

## 8. Admin Flats Page

Open:

- `/admin/flats`

### 8.1 Add Flat

Test:

1. `Add Flat`
2. `flat_number` enter karo
3. `flat_type` select karo
4. resident assign kiye bina save karo

Expected:

- flat create ho
- list me visible ho
- duplicate active flat number reject ho

### 8.2 Assign Resident

Test:

1. edit flat
2. resident assign karo
3. save

Expected:

- resident flat se linked ho
- list me reflected ho

### 8.3 Create Resident

Same page par resident create section test karo:

1. name
2. email
3. phone

Expected:

- resident create ho
- default password message aaye
- resident dropdown me visible ho

### 8.4 Deactivate Flat

Test:

1. ek billed ya paid flat ko deactivate karo

Expected:

- flat active list se remove ho sakta hai
- old payments/history preserve rahe
- same flat number future me reuse ho sake

### 8.5 Reuse Flat Number

Test:

1. deactivated flat ke same number se naya flat banao

Expected:

- create ho jana chahiye
- active duplicate still block hona chahiye

## 9. Admin Subscription Plans

Open:

- `/admin/subscriptions`

### 9.1 Add Plan

Test:

1. flat type select karo
2. amount dalo
3. `effective_from` first day of month rakho
4. optional `effective_to` dalo

Expected:

- plan create ho
- table me show ho

### 9.2 Invalid Effective From

Test:

1. `effective_from` month ke first day ke alawa do

Expected:

- backend reject करे

### 9.3 Edit Plan

Test:

1. existing plan par `Edit`
2. amount ya `effective_to` change karo

Expected:

- existing plan update ho
- unsafe overlap reject ho

### 9.4 Backdated Plan

Test:

1. older missing month ke liye historical plan add karo

Expected:

- allowed ho agar overlap na ho

## 10. Admin Monthly Records

Open:

- `/admin/monthly-records`

### 10.1 Month Selection

Test:

1. different month select karo

Expected:

- us month ke records load hon

### 10.2 Generate Selected Month

Test:

1. `Generate Selected Month`

Expected:

- missing eligible bills create ho
- already existing month par proper error ya safe handling ho

### 10.3 Backfill All Gaps

Test:

1. `Backfill All Gaps`

Expected:

- historical missing records generate hon

### 10.4 Filters

Check:

- `All`
- `Paid`
- `Pending`
- `Not Billable / Missing Plan`

Expected:

- counts aur table rows status ke hisaab se change hon

### 10.5 Mark Paid

Test:

1. ek pending record par paid action use karo

Expected:

- payment record create ho
- status `PAID`

## 11. Admin Manual Payment Entry

Open:

- `/admin/payment-entry`

### 11.1 Existing Pending Bill

Test:

1. flat select karo
2. month choose karo
3. payment mode select karo
4. amount blank chhodo

Expected:

- full amount se payment record ho

### 11.2 Missing Bill Auto-Creation

Test:

1. aisa flat/month choose karo jahan record missing ho but plan valid ho
2. submit

Expected:

- system pehle monthly bill create kare
- phir payment mark kare

### 11.3 Invalid Month / Plan Missing

Test:

1. aisa month choose karo jahan plan hi na ho

Expected:

- clear error message aaye

### 11.4 Double Payment

Test:

1. same flat/month dubara submit karo

Expected:

- reject ho

## 12. Admin Reports

Open:

- `/admin/reports`

Check:

- monthly report load ho
- yearly report load ho
- amounts, pending, mode breakdown visible ho

Expected:

- CSV/PDF export buttons agar configured hain to working hon

## 13. Admin Notifications

Open:

- `/admin/notifications`

### 13.1 Send To All

Test:

1. title
2. message
3. audience `All Residents`
4. send

Expected:

- notification DB me save ho
- info message me push/email delivery summary aaye

### 13.2 Send To Selected

Test:

1. selected residents choose karo
2. send

Expected:

- sirf selected residents ko notification visible ho

## 14. Admin Profile

Open:

- `/admin/profile`

Check:

- admin profile update
- password change
- user role manager

### 14.1 Role Change

Test:

1. kisi resident ko admin banao
2. kisi admin ko resident banao

Expected:

- role update ho
- current admin apna khud ka admin role remove na kar sake

## 15. Resident Dashboard

Open:

- `/dashboard`

Check:

- current month status
- pending amount
- payment history overview
- notifications summary
- flat info

Expected:

- no crash
- data resident-specific ho

## 16. Resident Notification Bell

Check:

- top nav me bell icon
- badge count
- dropdown list

Expected:

- admin ke bheje hue notifications yahan show hon
- selected notification sirf selected resident ko dikhe

Note:

- bell currently DB/API based hai
- browser push Firebase ke through alag se aayega

## 17. Resident Firebase Notification Setup

Dashboard par:

- `Enable Notifications`

Test:

1. button click karo
2. browser permission allow karo

Expected:

- token save success message aaye
- `notification_tokens` table me token save ho

Agar ye nahi hota:

- browser permission check karo
- secure context check karo
- Firebase env verify karo

## 18. Resident Subscriptions List

Open:

- `/subscriptions`

Check:

- amount
- status
- payment mode
- receipt link
- details link / pay now

Expected:

- records list backend se aaye

## 19. Resident Subscription Detail

Open:

- `/subscriptions/YYYY-MM`

Check:

- full breakdown
- payment date
- payment mode
- receipt/transaction info

Expected:

- detail current resident ke bill ka hi aaye

## 20. Resident Pay Now

Open:

- `/pay-now`

Test:

1. pending bill select ya preloaded bill use karo
2. order create karo
3. verify path run karo

Expected:

- order generate ho
- successful payment ke baad record `PAID`

### Double Payment Edge Case

Same bill ko dubara verify/pay try karo

Expected:

- reject ho

## 21. Resident Profile

Open:

- `/profile`

Test:

1. name/phone/email update
2. password update
3. logout

Expected:

- profile save ho
- password change ho
- logout ke baad login route par wapas jao

## 22. Access Control

### Resident Trying Admin Route

Test:

- resident login ke baad `/admin/flats` open karo

Expected:

- access block ho
- redirect ya unauthorized behavior aaye

### Admin Trying Resident-only Flow

Test:

- admin se resident-only route open karke देखो

Expected:

- role mismatch par proper guard ho

## 23. Edge Cases Jo Zaroor Test Karne Hain

### Flat Delete / Deactivate With History

Expected:

- history remain
- hard delete na ho

### User Pays Twice

Expected:

- second payment reject

### Month Record Missing

Expected:

- manual payment ya generation se create ho jaye when valid

### Plan Changes Mid-Year

Expected:

- overlapping plans reject
- bounded timeline valid

### Missing Subscription Plan

Expected:

- clear error
- bill generation skip ya block ho depending on flow

## 24. DB Checks

Useful SQL checks:

```sql
SELECT * FROM flats ORDER BY id DESC;
SELECT * FROM subscription_plans ORDER BY id DESC;
SELECT * FROM monthly_records ORDER BY id DESC;
SELECT * FROM payments ORDER BY id DESC;
SELECT * FROM notifications ORDER BY id DESC;
SELECT * FROM notification_tokens ORDER BY id DESC;
```

Use cases:

- flat creation/deactivation verify karna
- plan timeline verify karna
- bill generation verify karna
- payment insertion verify karna
- notification save/token save verify karna

## 25. Known Practical Notes

- Firebase push tabhi visible hoga jab resident browser notification permission allow kare aur token save ho
- in-app bell notification DB/API se already visible hoti hai
- Next.js dev cache issue kabhi aaye to frontend se `npm run dev:clean` use karo

## 26. Final Done Checklist

Project local machine par ready tab maan sakte ho jab ye sab pass ho:

- backend tests pass
- frontend build pass
- admin login works
- resident login works
- forgot/reset password works
- flats create/edit/deactivate works
- subscription add/edit works
- monthly records generate/filter/mark-paid works
- payment entry works
- reports open
- notifications send and show
- resident dashboard/subscriptions/profile works
- double payment blocked
- role-based access blocked correctly
- notification bell resident side par show hoti hai

## 27. Recommended Demo Flow

Agar tum demo dena chahte ho, ye order best rahega:

1. admin login
2. flat create
3. subscription plan create
4. monthly record generate
5. manual payment entry
6. dashboard stats
7. notification send
8. resident login
9. resident dashboard
10. bell notification
11. subscriptions history
12. detailed bill
13. profile update

Is sequence me project ka end-to-end story clear dikhegi.
