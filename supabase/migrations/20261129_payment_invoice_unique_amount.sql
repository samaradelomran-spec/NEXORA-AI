-- Ensure every invoice has a globally unique six-decimal USDT amount.
-- The TRON scanner matches confirmed transfers to invoices by exact amount and time.
create unique index if not exists payment_invoices_usdt_amount_uidx
  on public.payment_invoices (usdt_amount);
