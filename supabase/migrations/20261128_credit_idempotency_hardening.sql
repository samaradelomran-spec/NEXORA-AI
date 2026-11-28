-- NEXORA credit ledger hardening.
-- Serialize operations by idempotency key so concurrent retries cannot race
-- between the duplicate check and the balance mutation.

create or replace function public.nexora_adjust_credits(
  p_owner_id uuid,
  p_amount bigint,
  p_description text,
  p_created_by uuid default null,
  p_transaction_type text default 'admin_adjustment',
  p_idempotency_key text default null,
  p_metadata jsonb default '{}'::jsonb
) returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  new_balance bigint;
  existing_tx public.credit_transactions%rowtype;
begin
  if p_owner_id is null then raise exception 'Credit owner is required'; end if;
  if p_amount = 0 then raise exception 'Credit adjustment cannot be zero'; end if;
  if p_transaction_type not in ('purchase','admin_adjustment','refund') then
    raise exception 'Invalid credit transaction type';
  end if;
  if p_transaction_type in ('purchase','refund') and p_amount < 0 then
    raise exception 'Purchase and refund amounts must be positive';
  end if;
  if p_idempotency_key is not null then
    if length(p_idempotency_key) < 8 or length(p_idempotency_key) > 200 then
      raise exception 'Invalid idempotency key';
    end if;
    perform pg_advisory_xact_lock(hashtextextended(p_idempotency_key, 0));
    select * into existing_tx
      from public.credit_transactions
      where idempotency_key = p_idempotency_key;
    if found then
      if existing_tx.owner_id <> p_owner_id
         or existing_tx.amount <> p_amount
         or existing_tx.transaction_type <> p_transaction_type then
        raise exception 'Idempotency key reused with different credit operation';
      end if;
      select balance into new_balance
        from public.credit_accounts where owner_id = p_owner_id;
      return coalesce(new_balance, 0);
    end if;
  end if;

  insert into public.credit_accounts(owner_id, balance)
  values (p_owner_id, 0)
  on conflict (owner_id) do nothing;

  update public.credit_accounts
    set balance = balance + p_amount, updated_at = now()
    where owner_id = p_owner_id and balance + p_amount >= 0
    returning balance into new_balance;

  if new_balance is null then
    raise exception 'Insufficient credits or account update failed';
  end if;

  insert into public.credit_transactions(
    owner_id, amount, transaction_type, description, idempotency_key, created_by, metadata
  ) values (
    p_owner_id, p_amount, p_transaction_type, left(coalesce(p_description, 'Credit adjustment'), 240),
    p_idempotency_key, p_created_by, coalesce(p_metadata, '{}'::jsonb)
  );

  return new_balance;
end;
$$;

create or replace function public.nexora_spend_credits(
  p_owner_id uuid,
  p_amount bigint,
  p_description text,
  p_idempotency_key text,
  p_metadata jsonb default '{}'::jsonb
) returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  new_balance bigint;
  existing_tx public.credit_transactions%rowtype;
begin
  if p_owner_id is null then raise exception 'Credit owner is required'; end if;
  if p_amount <= 0 then raise exception 'Spend amount must be positive'; end if;
  if p_idempotency_key is null or length(p_idempotency_key) < 8 or length(p_idempotency_key) > 200 then
    raise exception 'A valid idempotency key is required';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_idempotency_key, 0));
  select * into existing_tx
    from public.credit_transactions
    where idempotency_key = p_idempotency_key;
  if found then
    if existing_tx.owner_id <> p_owner_id
       or existing_tx.amount <> -p_amount
       or existing_tx.transaction_type <> 'usage' then
      raise exception 'Idempotency key reused with different credit operation';
    end if;
    select balance into new_balance
      from public.credit_accounts where owner_id = p_owner_id;
    return coalesce(new_balance, 0);
  end if;

  update public.credit_accounts
    set balance = balance - p_amount, updated_at = now()
    where owner_id = p_owner_id and balance >= p_amount
    returning balance into new_balance;

  if new_balance is null then raise exception 'Insufficient credits'; end if;

  insert into public.credit_transactions(
    owner_id, amount, transaction_type, description, idempotency_key, metadata
  ) values (
    p_owner_id, -p_amount, 'usage', left(coalesce(p_description, 'AI generation'), 240),
    p_idempotency_key, coalesce(p_metadata, '{}'::jsonb)
  );

  return new_balance;
end;
$$;

revoke all on function public.nexora_adjust_credits(uuid,bigint,text,uuid,text,text,jsonb) from public, anon, authenticated;
revoke all on function public.nexora_spend_credits(uuid,bigint,text,text,jsonb) from public, anon, authenticated;
grant execute on function public.nexora_adjust_credits(uuid,bigint,text,uuid,text,text,jsonb) to service_role;
grant execute on function public.nexora_spend_credits(uuid,bigint,text,text,jsonb) to service_role;
