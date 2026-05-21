# Database Table Map

This file maps product features to the database tables that support them.

## Core master data

| Feature area | Primary tables | Purpose |
| --- | --- | --- |
| Society registry | `societies` | Stores society identity, code, go-live, active status |
| Users and roles | `users` | Resident and staff accounts with `super_admin/admin/manager/accountant/resident` roles |
| Flats | `flats` | Flat master data, contact info, society link, soft-deactivation |

## Billing and payments

| Feature area | Primary tables | Purpose |
| --- | --- | --- |
| Subscription pricing | `subscription_plans` | Effective-dated pricing by flat type |
| Plan versions | `subscription_plan_breakdown_versions` | Breakdown snapshots for receipts, reports, notifications |
| Monthly billing | `monthly_records` | One bill per flat/month/year with status and payment state |
| Payment ledger | `payments` | Final payment entries for each billed cycle |
| Payment observability | `payment_event_logs` | Manual payment, verify, webhook, retry, and failure history |

## Notifications and reminders

| Feature area | Primary tables | Purpose |
| --- | --- | --- |
| Notices | `notifications` | In-app notice master records |
| Targeted notices | `notification_recipients` | Resident targeting for selected notices |
| Push registration | `notification_tokens` | FCM tokens per user |
| Reminder queue | `scheduled_reminders` | Cron-generated due reminders for email/push/WhatsApp |

## Admin operations and trust

| Feature area | Primary tables | Purpose |
| --- | --- | --- |
| Audit trail | `audit_logs` | Who changed what and when |
| Resident self-service | `resident_requests` | Issues, payment disputes, profile requests |
| Defaulter follow-up | `recovery_notes` | Recovery comments and follow-up dates for overdue bills |

## Historical tracking

| Feature area | Primary tables | Purpose |
| --- | --- | --- |
| Flat-to-society history | `flat_society_assignments` | Society movement timeline |
| Ownership history | `flat_ownership_history` | Owner changes over time |
| Resident assignment history | `flat_resident_assignments` | Occupancy and assignment timeline |

## Feature-to-table quick map

| Requested feature | Tables |
| --- | --- |
| Auto reminders | `scheduled_reminders`, `notifications`, `notification_recipients`, `notification_tokens` |
| Bulk import/export | `users`, `flats`, `subscription_plans`, `monthly_records` |
| Defaulter management | `monthly_records`, `recovery_notes`, `flats`, `users` |
| Receipt system / statements | `payments`, `monthly_records`, `subscription_plan_breakdown_versions`, `flats`, `users` |
| Advanced reports | `payments`, `monthly_records`, `flats`, `societies` |
| Role system | `users`, `audit_logs` |
| Audit log | `audit_logs` |
| Resident self-service | `resident_requests`, `users`, `flats` |
| Online payment expansion | `payments`, `payment_event_logs`, `monthly_records` |

## Notes

- `schema.sql` is the fresh-install source of truth.
- `common.sql` is the aligned reference schema.
- `migrations.sql` contains additive upgrade steps for older databases.
