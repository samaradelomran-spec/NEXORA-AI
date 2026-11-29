-- Credit spend/refund idempotency regression. All test rows are rolled back.
begin;

do $$
declare
  v_owner uuid := gen_random_uuid();
  v_seed_key text := 'nexora-test-seed-' || gen_random_uuid()::text;
  v_spend_key text := 'nexora-test-spend-' || gen_random_uuid()::text;
  v_refund_key text := 'nexora-test-refund-' || gen_random_uuid()::text;
  v_seed_balance bigint;
  v_first_spend bigint;
  v_repeat_spend bigint;
  v_first_refund bigint;
  v_repeat_refund bigint;
  v_usage_count integer;
  v_refund_count integer;
begin
  insert into auth.users (id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data)
  values (v_owner, 'authenticated', 'authenticated', 'nexora-credit-regression-' || v_owner::text || '@example.invalid', '', now(), now(), now(), '{}'::jsonb, '{}'::jsonb);

  v_seed_balance := public.nexora_adjust_credits(v_owner, 100, 'test seed', null, 'admin_adjustment', v_seed_key, '{}'::jsonb);
  v_first_spend := public.nexora_spend_credits(v_owner, 45, 'test usage', v_spend_key, '{}'::jsonb);
  v_repeat_spend := public.nexora_spend_credits(v_owner, 45, 'test usage', v_spend_key, '{}'::jsonb);
  if v_first_spend <> 55 or v_repeat_spend <> 55 then
    raise exception 'Spend idempotency failed: %, %', v_first_spend, v_repeat_spend;
  end if;

  v_first_refund := public.nexora_adjust_credits(v_owner, 45, 'test refund', null, 'refund', v_refund_key, '{}'::jsonb);
  v_repeat_refund := public.nexora_adjust_credits(v_owner, 45, 'test refund', null, 'refund', v_refund_key, '{}'::jsonb);
  if v_first_refund <> 100 or v_repeat_refund <> 100 then
    raise exception 'Refund idempotency failed: %, %', v_first_refund, v_repeat_refund;
  end if;

  select count(*) into v_usage_count
  from public.credit_transactions where owner_id = v_owner and idempotency_key = v_spend_key;
  select count(*) into v_refund_count
  from public.credit_transactions where owner_id = v_owner and idempotency_key = v_refund_key;

  if v_usage_count <> 1 or v_refund_count <> 1 then
    raise exception 'Expected one usage and one refund row, got %, %', v_usage_count, v_refund_count;
  end if;
end;
$$;

rollback;
