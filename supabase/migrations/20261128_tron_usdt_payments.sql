-- NEXORA automated USDT TRC20 credit purchases.
create table if not exists public.payment_invoices (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  package_code text not null check (package_code in ('starter','creator','pro')),
  credits bigint not null check (credits > 0),
  usd_price numeric(10,2) not null check (usd_price > 0),
  usdt_amount numeric(20,6) not null check (usdt_amount > 0),
  status text not null default 'pending' check (status in ('pending','paid','expired','underpaid','review')),
  txid text unique,
  sender_address text,
  block_timestamp_ms bigint,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '45 minutes'),
  paid_at timestamptz
);
create index if not exists payment_invoices_owner_created_idx on public.payment_invoices(owner_id, created_at desc);
create index if not exists payment_invoices_pending_expiry_idx on public.payment_invoices(status, expires_at);
create unique index if not exists payment_invoices_pending_amount_unique
  on public.payment_invoices(usdt_amount) where status = 'pending';
alter table public.payment_invoices enable row level security;
revoke all on public.payment_invoices from anon, authenticated;
grant select, insert, update, delete on public.payment_invoices to service_role;

create or replace function public.nexora_settle_tron_invoice(
  p_invoice_id uuid,
  p_txid text,
  p_sender_address text,
  p_block_timestamp_ms bigint,
  p_confirmed_amount numeric
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare inv public.payment_invoices%rowtype; new_balance bigint;
begin
  select * into inv from public.payment_invoices where id = p_invoice_id for update;
  if not found then return jsonb_build_object('settled', false, 'reason', 'invoice_not_found'); end if;
  if inv.status = 'paid' then return jsonb_build_object('settled', true, 'duplicate', true); end if;
  if inv.status <> 'pending' then return jsonb_build_object('settled', false, 'reason', 'invoice_not_pending'); end if;
  if p_confirmed_amount <> inv.usdt_amount then return jsonb_build_object('settled', false, 'reason', 'amount_mismatch'); end if;
  if p_block_timestamp_ms < (extract(epoch from inv.created_at) * 1000)::bigint
     or p_block_timestamp_ms > (extract(epoch from inv.expires_at) * 1000)::bigint then
    return jsonb_build_object('settled', false, 'reason', 'outside_invoice_window');
  end if;
  if exists (select 1 from public.payment_invoices where txid = p_txid and id <> p_invoice_id) then
    return jsonb_build_object('settled', false, 'reason', 'transaction_already_used');
  end if;
  new_balance := public.nexora_adjust_credits(
    inv.owner_id, inv.credits,
    'شراء باقة ' || inv.package_code || ' عبر USDT TRC20',
    null, 'purchase', 'tron:' || p_txid,
    jsonb_build_object('invoice_id', inv.id, 'txid', p_txid, 'network', 'TRON', 'token', 'USDT', 'amount', inv.usdt_amount)
  );
  update public.payment_invoices
    set status = 'paid', txid = p_txid, sender_address = p_sender_address,
        block_timestamp_ms = p_block_timestamp_ms, paid_at = now()
    where id = p_invoice_id;
  return jsonb_build_object('settled', true, 'balance', new_balance, 'credits', inv.credits);
end;
$$;
revoke all on function public.nexora_settle_tron_invoice(uuid,text,text,bigint,numeric) from public, anon, authenticated;
grant execute on function public.nexora_settle_tron_invoice(uuid,text,text,bigint,numeric) to service_role;
