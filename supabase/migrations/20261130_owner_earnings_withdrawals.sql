-- Owner-only gross earnings and manually settled USDT withdrawals.
create table if not exists public.owner_payout_requests (
  id uuid primary key default gen_random_uuid(),
  amount_usdt numeric(20,6) not null check (amount_usdt > 0),
  payout_address text not null check (payout_address ~ '^T[1-9A-HJ-NP-Za-km-z]{33}$'),
  status text not null default 'requested' check (status in ('requested','approved','paid','rejected')),
  txid text unique,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  paid_at timestamptz,
  check ((status <> 'paid') or (txid is not null and paid_at is not null))
);
create index if not exists owner_payout_requests_created_idx on public.owner_payout_requests(created_at desc);
alter table public.owner_payout_requests enable row level security;
revoke all on public.owner_payout_requests from public, anon, authenticated;
grant select, insert, update, delete on public.owner_payout_requests to service_role;

create or replace function public.nexora_owner_request_payout(p_amount numeric, p_address text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  gross numeric(20,6);
  reserved numeric(20,6);
  payout_id uuid;
begin
  if p_amount is null or p_amount <= 0 or p_amount <> round(p_amount, 6) then
    raise exception 'Invalid payout amount';
  end if;
  if p_address is null or p_address !~ '^T[1-9A-HJ-NP-Za-km-z]{33}$' then
    raise exception 'Invalid TRON payout address';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('nexora-owner-payout-ledger', 0));
  select coalesce(sum(usdt_amount),0) into gross from public.payment_invoices where status = 'paid';
  select coalesce(sum(amount_usdt),0) into reserved from public.owner_payout_requests where status in ('requested','approved','paid');
  if p_amount > gross - reserved then raise exception 'Insufficient available earnings'; end if;
  insert into public.owner_payout_requests(amount_usdt,payout_address,status)
  values (p_amount,p_address,'requested') returning id into payout_id;
  return jsonb_build_object('id',payout_id,'status','requested','available_after',gross-reserved-p_amount);
end;
$$;

create or replace function public.nexora_owner_update_payout(p_id uuid,p_status text,p_txid text default null,p_note text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare payout public.owner_payout_requests%rowtype;
begin
  if p_status not in ('approved','paid','rejected') then raise exception 'Invalid payout transition'; end if;
  perform pg_advisory_xact_lock(hashtextextended('nexora-owner-payout-ledger', 0));
  select * into payout from public.owner_payout_requests where id=p_id for update;
  if not found then raise exception 'Payout request not found'; end if;
  if payout.status not in ('requested','approved') then raise exception 'Payout request is already closed'; end if;
  if p_status='paid' then
    if p_txid is null or p_txid !~* '^[0-9a-f]{64}$' then raise exception 'A valid TRON transaction hash is required'; end if;
    update public.owner_payout_requests set status='paid',txid=lower(p_txid),paid_at=now(),updated_at=now(),note=coalesce(p_note,note) where id=p_id;
  elsif p_status='approved' then
    update public.owner_payout_requests set status='approved',updated_at=now(),note=coalesce(p_note,note) where id=p_id;
  else
    update public.owner_payout_requests set status='rejected',updated_at=now(),note=coalesce(p_note,note) where id=p_id;
  end if;
  return jsonb_build_object('id',p_id,'status',p_status);
end;
$$;
revoke all on function public.nexora_owner_request_payout(numeric,text) from public,anon,authenticated;
revoke all on function public.nexora_owner_update_payout(uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.nexora_owner_request_payout(numeric,text) to service_role;
grant execute on function public.nexora_owner_update_payout(uuid,text,text,text) to service_role;
