-- Return an explicit duplicate marker and prior job result for client retry safety.
create or replace function public.nexora_reserve_generation_job(
  p_owner_id uuid,
  p_service_type text,
  p_prompt text,
  p_daily_limit integer,
  p_request_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_day_start timestamptz := date_trunc('day', timezone('utc', now())) at time zone 'utc';
  v_used integer;
  v_job_id uuid;
  v_existing_owner uuid;
  v_existing_service text;
  v_existing_prompt text;
  v_existing_status text;
  v_existing_result jsonb;
begin
  if p_owner_id is null or p_request_id is null
     or nullif(trim(p_service_type), '') is null
     or p_daily_limit is null or p_daily_limit < 0
     or p_prompt is null or length(p_prompt) = 0 then
    raise exception 'Invalid generation reservation arguments';
  end if;

  perform pg_advisory_xact_lock(
    hashtextextended(
      p_owner_id::text || ':' || p_service_type || ':' || v_day_start::text,
      0
    )
  );

  select id, owner_id, service_type, prompt, status, result
    into v_job_id, v_existing_owner, v_existing_service,
         v_existing_prompt, v_existing_status, v_existing_result
  from public.generation_jobs
  where request_id = p_request_id;

  if v_job_id is not null then
    if v_existing_owner <> p_owner_id
       or v_existing_service <> p_service_type
       or v_existing_prompt <> p_prompt then
      raise exception 'Generation request id already belongs to another operation';
    end if;

    select count(*)::integer into v_used
    from public.generation_jobs
    where owner_id = p_owner_id
      and service_type = p_service_type
      and created_at >= v_day_start
      and status in ('processing', 'queued', 'completed');

    return jsonb_build_object(
      'allowed', true,
      'duplicate', true,
      'job_id', v_job_id,
      'status', v_existing_status,
      'result', coalesce(v_existing_result, '{}'::jsonb),
      'used', v_used,
      'daily_limit', p_daily_limit
    );
  end if;

  select count(*)::integer into v_used
  from public.generation_jobs
  where owner_id = p_owner_id
    and service_type = p_service_type
    and created_at >= v_day_start
    and status in ('processing', 'queued', 'completed');

  if v_used >= p_daily_limit then
    return jsonb_build_object(
      'allowed', false,
      'duplicate', false,
      'job_id', null,
      'status', null,
      'result', '{}'::jsonb,
      'used', v_used,
      'daily_limit', p_daily_limit
    );
  end if;

  insert into public.generation_jobs (
    owner_id, service_type, prompt, status, result, request_id
  ) values (
    p_owner_id, p_service_type, p_prompt, 'processing', '{}'::jsonb, p_request_id
  )
  returning id into v_job_id;

  return jsonb_build_object(
    'allowed', true,
    'duplicate', false,
    'job_id', v_job_id,
    'status', 'processing',
    'result', '{}'::jsonb,
    'used', v_used + 1,
    'daily_limit', p_daily_limit
  );
end;
$$;

revoke all on function public.nexora_reserve_generation_job(uuid, text, text, integer, uuid)
  from public, anon, authenticated;
grant execute on function public.nexora_reserve_generation_job(uuid, text, text, integer, uuid)
  to service_role;
