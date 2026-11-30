# NEXORA Supabase database migrations

Run these migrations in filename order against the intended Supabase project. Do not run production migrations until the project and a recent database backup have been confirmed.

## Required order

1. `20261122_credits_ledger.sql`
2. `20261122_generation_jobs_update.sql`
3. `20261122_nexora_storage.sql`
4. `20261122_usage_limits.sql`
5. `20261128_credit_idempotency_hardening.sql`
6. `20261128_tron_usdt_payments.sql`
7. `20261129_credit_and_payment_hardening.sql`
8. `20261129_nexora_security_fk_indexes.sql`
9. `20261129_payment_invoice_unique_amount.sql`
10. `20261129_generation_quota_reservation.sql`
11. `20261129_rls_auth_initplan_optimization.sql`
12. `20261129_generation_request_idempotency.sql`

Paste each complete file into Supabase Dashboard → SQL Editor → New query and run it once, in order. The functions use `SECURITY DEFINER`, a fixed `search_path`, and grant execution only to `service_role`; never expose the service-role key in browser code.

## Verify after applying

Run:

```sql
select
  to_regprocedure('public.nexora_adjust_credits(uuid,bigint,text,uuid,text,text,jsonb)') is not null as credit_adjust_rpc_exists,
  to_regprocedure('public.nexora_spend_credits(uuid,bigint,text,text,jsonb)') is not null as credit_spend_rpc_exists,
  to_regprocedure('public.nexora_settle_tron_invoice(uuid,text,text,bigint,numeric)') is not null as tron_settlement_rpc_exists,
  to_regclass('public.credit_accounts') is not null as credit_accounts_exists,
  to_regclass('public.credit_transactions') is not null as credit_transactions_exists,
  to_regclass('public.payment_invoices') is not null as payment_invoices_exists,
  to_regprocedure('public.nexora_reserve_generation_job(uuid,text,text,integer,uuid)') is not null as generation_quota_rpc_exists,
  exists (select 1 from information_schema.columns where table_schema='public' and table_name='generation_jobs' and column_name='request_id') as generation_request_id_exists;
```

All eight values should be `true`. Also confirm that RLS is enabled on `credit_accounts`, `credit_transactions`, and `payment_invoices`. The quota reservation RPC must be executable by `service_role` and not by `authenticated`. Verify the owner-scoped RLS policies use `(select auth.uid())` so the auth lookup can be planned once per statement.

## Generation quota regression test

Run these transactional regressions against a development database after applying the final migration:

- `supabase/tests/generation_quota_reservation.sql` verifies quota limits, duplicate request replay, prompt-mismatch rejection, and cached completed results.
- `supabase/tests/credit_idempotency.sql` verifies repeated spend and refund requests create only one ledger entry each.
- `supabase/tests/tron_settlement.sql` verifies invoice settlement, duplicate callback protection, and rejection of a transaction reused on another invoice.

Each test creates temporary auth/database rows inside a transaction and rolls everything back.

## AI request retry behavior

The chat client sends a UUID idempotency key for each user submission and reuses it when retrying after a network interruption. The server binds the credit ledger key to the user, request UUID, studio, and prompt fingerprint. The quota reservation RPC returns the prior job status and cached answer for duplicate requests, so an in-progress request is not sent to an AI provider twice and a completed answer can be replayed without a second charge.

## Important

- Applying SQL does not configure OAuth providers, provider API keys, cron secrets, or the TRON receive address.
- Do not test settlement by manually inserting a paid invoice. Use a small confirmed USDT TRC20 test transfer after verifying the receive address and invoice amount.
- `payment_invoices` intentionally has RLS enabled with no client-facing policies: invoice reads and writes must go through authenticated server routes using the service role, never direct browser table access.
- Keep the SQL Editor execution result and migration history as evidence. A file being present in GitHub does not mean it has been applied to Supabase.
