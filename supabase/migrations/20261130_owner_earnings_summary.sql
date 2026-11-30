-- Aggregate all paid invoices in SQL so the owner ledger is not truncated by REST row limits.
create or replace function public.nexora_owner_earnings_summary()
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'gross', coalesce((select sum(usdt_amount) from public.payment_invoices where status='paid'),0),
    'reserved', coalesce((select sum(amount_usdt) from public.owner_payout_requests where status in ('requested','approved','paid')),0),
    'paid_out', coalesce((select sum(amount_usdt) from public.owner_payout_requests where status='paid'),0)
  );
$$;
revoke all on function public.nexora_owner_earnings_summary() from public,anon,authenticated;
grant execute on function public.nexora_owner_earnings_summary() to service_role;
