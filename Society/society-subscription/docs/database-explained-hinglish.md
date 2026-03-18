# Database Explained In Hinglish

Ye file tumhare project ki database ko table-by-table samjhane ke liye bani hai. Goal ye hai ki tum schema ko dekh kar confuse na ho, balki clearly samajh pao:

- kaunsi table kis kaam ki hai
- har column ka kya matlab hai
- relations kaise kaam karte hain
- app ke kaunse feature me kaunsi table use hoti hai
- kis jagah history preserve hoti hai aur kis jagah current state store hoti hai

Source schema:

- [schema.sql](/Users/amaanabbas/p/Society/society-subscription/database/schema.sql)

## 1. DB Ka High-Level Structure

Is project ki database ko agar simple language me dekhein, to ye 6 main parts me divided hai:

1. `society setup`
2. `users and flats`
3. `subscription/billing`
4. `payments`
5. `notifications`
6. `history tracking`

Matlab:

- kaun society hai
- kaun user hai
- kaunsa flat kis type ka hai
- us flat par kitna monthly charge lagta hai
- kis month ka bill bana ya nahi
- payment hui ya pending hai
- admin ne kya notification bheji
- kaun kab kis flat me tha

## 2. Important Design Idea

Is DB me ek bahut important concept use hua hai:

- `current state`
- `historical state`

### Current State

Current state wo hota hai jo abhi active hai.

Example:

- abhi ka active flat
- abhi ka current resident
- abhi ka active subscription plan
- abhi ke pending monthly bills

### Historical State

Historical state wo hota hai jo pehle tha, aur jise future me reports ya audit ke liye preserve rakhna zaroori hai.

Example:

- pehle ka owner
- pehle ka resident
- pehle ki society assignment
- old payments
- old plans ka breakdown/version

Ye project isi wajah se robust hai, kyunki jab flat deactivate hota hai tab uski old history delete nahi hoti.

## 3. `societies` Table

Ye table society master information store karti hai.

Schema section:

- [schema.sql#L3](/Users/amaanabbas/p/Society/society-subscription/database/schema.sql#L3)

Columns:

- `id`
  - primary key
  - har society ka unique numeric ID

- `name`
  - society ka naam
  - required field

- `code`
  - short code ya identifier
  - unique hai
  - optional ho sakta hai

- `address`
  - society ka address

- `created_on`
  - society record kab create hui
  - default current date

- `go_live_on`
  - kab se society system me operational maani jayegi
  - optional

- `is_active`
  - society active hai ya nahi

- `created_at`
  - timestamp for audit

Constraint:

- `go_live_on >= created_on`
  - future ya same date valid hai
  - created date se pehle go-live allowed nahi

Use in project:

- admin jab society create karta hai
- flats ko society se map karne ke liye
- historical society assignment track karne ke liye

## 4. `users` Table

Ye table dono tarah ke users store karti hai:

- admin
- resident

Schema section:

- [schema.sql#L15](/Users/amaanabbas/p/Society/society-subscription/database/schema.sql#L15)

Columns:

- `id`
  - user ka primary key

- `name`
  - user ka naam

- `email`
  - unique email
  - login, notifications, password reset, identity ke liye important

- `google_id`
  - Google login se linked unique id
  - Auth0 hataane ke baad ye important ho gaya

- `password`
  - hashed password store hota hai
  - local login/reset password ke liye

- `role`
  - usually `admin` ya `resident`
  - authorization isi ke basis par hoti hai

- `phone`
  - contact number

- `flat_id`
  - current linked flat
  - ye current active mapping hai

- `created_at`
  - audit timestamp

Important relation:

- `flat_id -> flats.id`

Important unique constraint:

- `uq_users_flat`
  - ek flat ke saath ek hi current user link rahe
  - same active flat par multiple current resident links avoid karta hai

Use in project:

- admin login
- resident login
- Google login
- role management
- profile update
- password reset
- resident-flat mapping

## 5. `flats` Table

Ye core table hai jo society ke flats ko represent karti hai.

Schema section:

- [schema.sql#L27](/Users/amaanabbas/p/Society/society-subscription/database/schema.sql#L27)

Columns:

- `id`
  - flat ka unique ID

- `flat_number`
  - flat ka visible number, jaise `A-101`

- `owner_name`
  - current owner name snapshot

- `email`
  - flat owner contact email

- `phone`
  - flat owner contact phone

- `flat_type`
  - allowed values:
    - `2BHK`
    - `3BHK`
    - `4BHK`

- `society_id`
  - current linked society

- `is_active`
  - flat active hai ya nahi

- `deleted_at`
  - soft delete / deactivation timestamp

- `created_at`
  - record creation timestamp

Important index:

- `uq_flats_active_flat_number`
  - active/non-deleted flat numbers unique hone chahiye
  - isse active duplicate block hota hai
  - lekin deactivated flat number future me reuse ho sakta hai

Ye design bahut important hai:

- hard delete nahi
- soft deactivate
- history preserve
- same number reuse later

Use in project:

- admin flats page
- monthly billing
- payment entry
- reports
- resident flat summary

## 6. `subscription_plans` Table

Ye table batati hai ki har flat type ke liye monthly charge kitna hai.

Schema section:

- [schema.sql#L41](/Users/amaanabbas/p/Society/society-subscription/database/schema.sql#L41)

Columns:

- `id`
  - plan ID

- `flat_type`
  - kis flat type ke liye plan hai

- `monthly_amount`
  - monthly subscription amount

- `effective_from`
  - ye plan kab se start hua

- `effective_to`
  - ye plan kab tak valid raha
  - null matlab open-ended active plan

Important constraints:

- amount `> 0`
- `effective_to >= effective_from`
- `effective_from` month ke first day par hona chahiye

Important unique index:

- `(flat_type, effective_from)` unique
  - same type ka same date se duplicate plan nahi ho sakta

Ye table plan timeline manage karti hai:

Example:

- `2BHK -> ₹1500 from 2026-01-01 to 2026-06-30`
- `2BHK -> ₹1800 from 2026-07-01 onwards`

Use in project:

- admin subscriptions page
- monthly bill generation
- payment validation
- historical billing correctness

## 7. `monthly_records` Table

Ye table actual monthly bill status store karti hai.

Schema section:

- [schema.sql#L57](/Users/amaanabbas/p/Society/society-subscription/database/schema.sql#L57)

Columns:

- `id`
  - monthly record ID

- `flat_id`
  - kis flat ka monthly bill hai

- `month`
  - month number `1-12`

- `year`
  - billing year

- `amount`
  - us month ka charge amount

- `status`
  - normally `PAID` ya `PENDING`

- `payment_mode`
  - cash / upi / bank / online

- `payment_date`
  - actual payment time

Important unique rule:

- `(flat_id, month, year)` unique
  - ek flat ke ek month ka ek hi bill record hona chahiye

Ye table app ka heart hai because:

- dashboard isse data nikalta hai
- resident subscription history yahin se banti hai
- pending bills yahin se calculate hote hain
- admin monthly records page isi par based hai

## 8. `payments` Table

Ye table actual successful payment transactions ko store karti hai.

Schema section:

- [schema.sql#L69](/Users/amaanabbas/p/Society/society-subscription/database/schema.sql#L69)

Columns:

- `id`
  - payment record ID

- `flat_id`
  - kis flat ke liye payment hui

- `month`
  - kis billing month ki payment thi

- `year`
  - kis billing year ki payment thi

- `amount`
  - kitni amount pay hui

- `payment_mode`
  - payment kis mode se hui

- `transaction_id`
  - online payment reference / transaction reference

- `created_at`
  - payment timestamp

Important unique index:

- `uq_payments_bill (flat_id, month, year)`

Meaning:

- ek flat ke same month/year ke liye duplicate payment nahi honi chahiye

Ye double payment edge case ko handle karne me help karta hai.

Important difference between `payments` and `monthly_records`:

- `monthly_records` = bill status
- `payments` = actual transaction proof

Use in project:

- dashboard total collected
- payment history
- receipt
- double payment prevention
- admin manual payment
- resident online payment verify

## 9. `notifications` Table

Ye admin ke bheje gaye notifications ka master table hai.

Schema section:

- [schema.sql#L81](/Users/amaanabbas/p/Society/society-subscription/database/schema.sql#L81)

Columns:

- `id`
  - notification ID

- `title`
  - notification title

- `message`
  - actual message body

- `audience_type`
  - `all` ya `selected`

- `created_at`
  - kab bheja gaya

Use in project:

- admin notifications page
- resident bell dropdown
- resident dashboard notification list

## 10. `notification_recipients` Table

Ye selected notification recipients ke liye junction table hai.

Schema section:

- [schema.sql#L89](/Users/amaanabbas/p/Society/society-subscription/database/schema.sql#L89)

Columns:

- `notification_id`
  - kis notification ka mapping hai

- `user_id`
  - kaunse user ko milni chahiye

Primary key:

- `(notification_id, user_id)`

Matlab:

- same notification ek hi user ko duplicate map nahi hogi

Use case:

- agar admin `selected residents` ko notification bhejta hai
- to rows yahan banti hain

Resident notifications dekhte waqt:

- only mapped selected users ko hi wo notification dikhegi

## 11. `notification_tokens` Table

Ye Firebase/browser push notification tokens store karti hai.

Schema section:

- [schema.sql#L95](/Users/amaanabbas/p/Society/society-subscription/database/schema.sql#L95)

Columns:

- `id`
  - token row ID

- `user_id`
  - kis resident ka token hai

- `token`
  - Firebase/browser generated unique token

- `created_at`
  - token kab save hua

Important rule:

- token unique hai

Use in project:

- resident `Enable Notifications`
- backend FCM send
- admin push notification delivery

Important note:

- in-app bell notification `notifications` table se aati hai
- browser push notification `notification_tokens` + Firebase se aati hai

## 12. `flat_society_assignments` Table

Ye flat ka society assignment history track karti hai.

Schema section:

- [schema.sql#L102](/Users/amaanabbas/p/Society/society-subscription/database/schema.sql#L102)

Columns:

- `id`
  - assignment row ID

- `flat_id`
  - kaunsa flat

- `society_id`
  - kaunsi society

- `starts_on`
  - assignment start date

- `ends_on`
  - assignment end date

- `move_reason`
  - kyun change hua

- `created_at`
  - audit timestamp

Important checks:

- `ends_on >= starts_on`
- overlapping ranges same flat ke liye allowed nahi

Ye `EXCLUDE USING gist` se enforce hota hai.

Simple language me:

- ek flat ek hi date range me do societies me active nahi ho sakta

Use case:

- historical tracking
- audit trail
- future multi-society support

## 13. `flat_ownership_history` Table

Ye flat ka owner history maintain karti hai.

Schema section:

- [schema.sql#L119](/Users/amaanabbas/p/Society/society-subscription/database/schema.sql#L119)

Columns:

- `id`
  - ownership history row

- `flat_id`
  - kaunsa flat

- `owner_user_id`
  - agar owner user table me exist karta hai to uska ID

- `owner_name`
  - owner name snapshot

- `owner_email`
  - owner email snapshot

- `owner_phone`
  - owner phone snapshot

- `starts_on`
  - ownership start date

- `ends_on`
  - ownership end date

- `transfer_reason`
  - ownership change ka reason

- `created_at`
  - audit timestamp

Important:

- `owner_name` required hai
- overlapping owner periods same flat ke liye allowed nahi

Iska fayda:

- agar current user record badal bhi jaye
- old ownership info phir bhi safe rahe

## 14. `flat_resident_assignments` Table

Ye resident assignment history track karti hai.

Schema section:

- [schema.sql#L139](/Users/amaanabbas/p/Society/society-subscription/database/schema.sql#L139)

Columns:

- `id`
  - assignment row ID

- `flat_id`
  - kaunsa flat

- `user_id`
  - kaunsa resident user

- `assignment_type`
  - values:
    - `resident`
    - `tenant`
    - `family`
    - `other`

- `starts_on`
  - kab se resident assigned hua

- `ends_on`
  - kab tak raha

- `assignment_reason`
  - reason

- `created_at`
  - audit timestamp

Important rules:

- same flat par overlapping resident assignments allowed nahi
- same user ko overlapping flat occupancy allowed nahi

Meaning:

- ek user same period me do flats me active resident nahi ho sakta
- ek flat same period me do active resident assignments nahi rakh sakta

Use case:

- resident move history
- deactivation ke time resident unlink
- audit and future reports

## 15. `subscription_plan_breakdown_versions` Table

Ye advanced table hai jo subscription plan ka version history rakhti hai.

Schema section:

- [schema.sql#L162](/Users/amaanabbas/p/Society/society-subscription/database/schema.sql#L162)

Columns:

- `id`
  - version row ID

- `subscription_plan_id`
  - kis subscription plan ka version hai

- `version_no`
  - version number

- `breakdown`
  - JSONB format me charge breakdown
  - example:
    - maintenance
    - water
    - sinking fund

- `notification_snapshot`
  - plan ke time ka notification summary snapshot

- `report_snapshot`
  - report-specific snapshot

- `created_at`
  - kab version bana

- `created_by_user_id`
  - kis user/admin ne banaya

Important unique:

- `(subscription_plan_id, version_no)`

Use case:

- plan edit hone ke baad old breakdown history preserve rakhna
- historical bill detail me correct breakdown dikhana

## 16. Table Relations Simple Diagram Style

Samajhne ke liye simple relation chain:

- `societies -> flats`
- `flats -> monthly_records`
- `flats -> payments`
- `subscription_plans -> billing amount logic`
- `users -> flats`
- `notifications -> recipients -> users`
- `notification_tokens -> users`
- `flats -> ownership/resident/society history tables`
- `subscription_plans -> breakdown_versions`

## 17. Current State vs History Tables

### Current State Tables

- `users`
- `flats`
- `subscription_plans`
- `monthly_records`
- `payments`
- `notifications`
- `notification_tokens`

### History Tables

- `flat_society_assignments`
- `flat_ownership_history`
- `flat_resident_assignments`
- `subscription_plan_breakdown_versions`

Ye separation project ko production-like banata hai.

## 18. Billing Flow DB Level Par Kaise Chalta Hai

Step-by-step:

1. Admin flat banata hai
   - row `flats` me banti hai
   - agar resident assign hua to `users.flat_id` update ho sakta hai
   - history rows bhi ban sakti hain

2. Admin subscription plan banata hai
   - row `subscription_plans` me banti hai
   - breakdown version save hota hai

3. Monthly records generate hote hain
   - har eligible flat ke liye `monthly_records` row banti hai
   - amount matching plan se aata hai

4. Payment hoti hai
   - `payments` me transaction save hoti hai
   - `monthly_records.status = PAID`

5. Dashboard/report
   - `payments` aur `monthly_records` se stats nikalte hain

## 19. Notification Flow DB Level Par

### In-App Notification

1. admin send karta hai
2. row `notifications` me banti hai
3. agar selected audience hai to `notification_recipients` me rows banti hain
4. resident `/api/user/notifications` se fetch karta hai

### Push Notification

1. resident browser permission allow karta hai
2. FCM token `notification_tokens` me save hota hai
3. admin notification bhejta hai
4. backend token list fetch karta hai
5. Firebase ke through push jati hai

## 20. Deactivate Flat Flow DB Level Par

Jab admin flat deactivate karta hai:

- `flats.is_active = false`
- `flats.deleted_at` set hota hai
- old `payments` delete nahi hote
- old `monthly_records` delete nahi hote
- current resident unlink hota hai
- history tables me end dates set ho sakti hain

Ye kyun achha hai:

- financial history safe
- reports accurate
- same `flat_number` reuse possible

## 21. Double Payment Edge Case DB Level Par

Protection do layers par hai:

### App Logic

- controller check karta hai ki bill already paid hai ya nahi

### DB Rule

- `uq_payments_bill (flat_id, month, year)`

Matlab even if app logic miss kare, DB still duplicate same bill payment ko rok sakti hai.

## 22. Month Record Missing Edge Case

Ye kaise handle hota hai:

- admin payment entry me agar bill row nahi hai
- system pehle valid `monthly_records` row create kar sakta hai
- phir payment mark hoti hai

Isliye manual payment entry robust hai.

## 23. Plan Changes Mid-Year Edge Case

Ye `subscription_plans` timeline se solve hota hai:

- `effective_from`
- `effective_to`

Example:

- Jan to Jun = old rate
- Jul onward = new rate

Historical bills old plan ke hisaab se rahenge, naya month naya plan use karega.

## 24. Selected Notification Security

`notification_recipients` table important hai because:

- sab notifications sabko nahi dikhni chahiye
- selected resident notifications only mapped users ko hi visible hon

Ye privacy aur correct targeting ke liye important hai.

## 25. Why JSONB Breakdown Useful Hai

`subscription_plan_breakdown_versions.breakdown` JSONB me hai because:

- charges flexible rakhna easy hota hai
- fixed columns ki need nahi
- future me new heads add kar sakte ho

Example:

```json
[
  { "label": "Maintenance", "amount": 1200 },
  { "label": "Water", "amount": 200 },
  { "label": "Sinking Fund", "amount": 100 }
]
```

Ye UI me detailed bill breakdown dikhane ke liye useful hai.

## 26. Recommended SQL Queries Samajhne Ke Liye

### All users

```sql
SELECT * FROM users ORDER BY id;
```

### Active flats

```sql
SELECT * FROM flats
WHERE deleted_at IS NULL
ORDER BY id;
```

### Subscription timeline

```sql
SELECT * FROM subscription_plans
ORDER BY flat_type, effective_from;
```

### Monthly bills

```sql
SELECT * FROM monthly_records
ORDER BY year DESC, month DESC, flat_id;
```

### Payments

```sql
SELECT * FROM payments
ORDER BY created_at DESC;
```

### Notifications

```sql
SELECT * FROM notifications
ORDER BY created_at DESC;
```

### Notification recipients

```sql
SELECT * FROM notification_recipients
ORDER BY notification_id, user_id;
```

### Notification tokens

```sql
SELECT * FROM notification_tokens
ORDER BY created_at DESC;
```

### Resident assignment history

```sql
SELECT * FROM flat_resident_assignments
ORDER BY flat_id, starts_on;
```

## 27. Final Mental Model

Agar tum is DB ko ek line me yaad rakhna chaho, to ye socho:

- `users` batata hai kaun hai
- `flats` batata hai kya hai
- `subscription_plans` batata hai kitna charge lagega
- `monthly_records` batata hai kis month ka bill kya hai
- `payments` batata hai paisa actual me aaya ya nahi
- `notifications` batata hai admin ne kya bheja
- history tables batati hain pehle kya tha

Ye structure kaafi solid hai kyunki:

- current state bhi hai
- audit history bhi hai
- soft delete support hai
- financial correctness maintain hoti hai
- future scaling possible hai

## 28. Best Reading Order

Agar tum DB ko practically samajhna chahte ho, to is order me padhna best rahega:

1. `users`
2. `flats`
3. `subscription_plans`
4. `monthly_records`
5. `payments`
6. `notifications`
7. history tables
8. breakdown versions

Is order me padhoge to project ki full story naturally samajh aayegi.
