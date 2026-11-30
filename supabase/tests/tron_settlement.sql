-- TRON invoice settlement regression. Uses synthetic chain data and rolls everything back.
begin;

do $$
declare
  v_owner uuid := gen_random_uuid();
  v_invoice uuid;
  v_replay_invoice uuid;
  v_txid text := repeat('a', 64);
  v_sender text := 'T' || repeat('1', 33);
  v_settled jsonb;
  v_duplicate jsonb;
  v_reuse jsonb;
  v_balance bigint;
  v_purchase_count integer;
begin
  insert into auth.users (id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data)
  values (v_owner, 'authenticated', 'authenticated', 'nexora-tron-regression-' || v_owner::text || '@example.invalid', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb);

  insert into public.payment_invoices (owner_id, package_code, credits, usd_price, usdt_amount, status, expires_at)
  values (v_owner, 'starter', 30, 4, 123.456789, 'pending', now() + interval '45 minutes')
  returning id into v_invoice;

  v_settled := public.nexora_settle_tron_invoice(
    v_invoice, v_txid, v_sender, (extract(epoch from now()) * 1000)::bigint, 123.456789
  );
  if coalesce((v_settled->>'settled')::boolean, false) is not true
     or (v_settled->>'balance')::bigint <> 30 then
    raise exception 'Invoice settlement failed: %', v_settled;
  end if;

  v_duplicate := public.nexora_settle_tron_invoice(
    v_invoice, v_txid, v_sender, (extract(epoch from now()) * 1000)::bigint, 123.456789
  );
  if coalesce((v_duplicate->>'duplicate')::boolean, false) is not true then
    raise exception 'Duplicate settlement was not idempotent: %', v_duplicate;
  end if;

  insert into public.payment_invoices (owner_id, package_code, credits, usd_price, usdt_amount, status, expires_at)
  values (v_owner, 'starter', 30, 4, 123.456790, 'pending', now() + interval '45 minutes')
  returning id into v_replay_invoice;

  v_reuse := public.nexora_settle_tron_invoice(
    v_replay_invoice, upper(v_txid), v_sender, (extract(epoch from now()) * 1000)::bigint, 123.456790
  );
  if v_reuse->>'reason' <> 'transaction_already_used' then
    raise exception 'A transaction must not settle two invoices: %', v_reuse;
  end if;

  select balance into v_balance from public.credit_accounts where owner_id = v_owner;
  select count(*) into v_purchase_count
  from public.credit_transactions where owner_id = v_owner and idempotency_key = 'tron:' || v_txid;

  if v_balance <> 30 or v_purchase_count <> 1 then
    raise exception 'Expected one 30-credit purchase, got balance %, purchases %', v_balance, v_purchase_count;
  end if;
end;
$$;

rollback;
