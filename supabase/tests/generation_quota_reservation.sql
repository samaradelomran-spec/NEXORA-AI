-- Integration regression test for atomic generation quota reservations.
-- Run against a development database. All inserted test rows are rolled back.
begin;

do $$
declare
  v_owner uuid := gen_random_uuid();
  v_request_one uuid := gen_random_uuid();
  v_request_two uuid := gen_random_uuid();
  v_request_three uuid := gen_random_uuid();
  v_first jsonb;
  v_repeat jsonb;
  v_second jsonb;
  v_third jsonb;
  v_admin jsonb;
  v_first_id uuid;
  v_mismatch_rejected boolean := false;
begin
  insert into auth.users (id, aud, role, email, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  values (v_owner, 'authenticated', 'authenticated', v_owner::text || '@nexora-test.invalid', '{}'::jsonb, '{}'::jsonb, now(), now());

  v_first := public.nexora_reserve_generation_job(v_owner, 'assistant', 'first prompt', 1, v_request_one);
  if (v_first->>'allowed')::boolean is distinct from true then
    raise exception 'Expected the first reservation to be allowed: %', v_first;
  end if;
  v_first_id := (v_first->>'job_id')::uuid;
  if coalesce((v_first->>'duplicate')::boolean, true) then
    raise exception 'The first reservation must not be marked duplicate: %', v_first;
  end if;

  v_repeat := public.nexora_reserve_generation_job(v_owner, 'assistant', 'first prompt', 1, v_request_one);
  if (v_repeat->>'job_id')::uuid is distinct from v_first_id
     or (v_repeat->>'duplicate')::boolean is distinct from true
     or v_repeat->>'status' <> 'processing' then
    raise exception 'Repeated request UUID must return the original job as a duplicate: %', v_repeat;
  end if;

  begin
    perform public.nexora_reserve_generation_job(v_owner, 'assistant', 'different prompt', 1, v_request_one);
  exception when others then
    v_mismatch_rejected := position('already belongs to another operation' in sqlerrm) > 0;
  end;
  if not v_mismatch_rejected then
    raise exception 'A reused request UUID with a different prompt must be rejected';
  end if;

  update public.generation_jobs set status = 'failed' where id = v_first_id;

  v_second := public.nexora_reserve_generation_job(v_owner, 'assistant', 'second prompt', 1, v_request_two);
  if (v_second->>'allowed')::boolean is distinct from true
     or coalesce((v_second->>'duplicate')::boolean, true) then
    raise exception 'Failed jobs must not consume quota and new reservations must not be duplicates: %', v_second;
  end if;

  update public.generation_jobs
    set status = 'completed', result = jsonb_build_object('provider', 'test', 'answer', 'cached answer')
    where id = (v_second->>'job_id')::uuid;
  v_repeat := public.nexora_reserve_generation_job(v_owner, 'assistant', 'second prompt', 1, v_request_two);
  if (v_repeat->>'duplicate')::boolean is distinct from true
     or v_repeat->>'status' <> 'completed'
     or v_repeat->'result'->>'answer' <> 'cached answer' then
    raise exception 'Completed duplicate requests must return the cached result: %', v_repeat;
  end if;

  v_third := public.nexora_reserve_generation_job(v_owner, 'assistant', 'third prompt', 1, v_request_three);
  if (v_third->>'allowed')::boolean is distinct from false then
    raise exception 'The daily limit must reject the next distinct request: %', v_third;
  end if;

  if (v_third->>'used')::integer <> 1 then
    raise exception 'Expected one quota-consuming job after failed-job exclusion: %', v_third;
  end if;

  if (public.nexora_reserve_generation_job(v_owner, 'zero-limit', 'zero', 0, gen_random_uuid())->>'allowed')::boolean
     is distinct from false then
    raise exception 'A zero daily limit must reject all new jobs';
  end if;

  v_admin := public.nexora_reserve_generation_job(v_owner, 'admin-limit', 'admin', 2147483647, gen_random_uuid());
  if (v_admin->>'allowed')::boolean is distinct from true then
    raise exception 'The maximum PostgreSQL integer quota must be accepted: %', v_admin;
  end if;
end;
$$;

rollback;
