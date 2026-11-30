-- Keep invoice amounts unique only while an invoice is pending.
-- The scanner also matches the confirmed transfer timestamp to the invoice window,
-- so paid/expired invoice amounts can safely be reused by later customers.
drop index if exists public.payment_invoices_usdt_amount_uidx;

create unique index if not exists payment_invoices_pending_amount_unique
  on public.payment_invoices (usdt_amount)
  where status = 'pending';
