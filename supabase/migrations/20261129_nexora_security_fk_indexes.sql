-- NEXORA security and FK-index cleanup.
-- Trigger execution of handle_new_user remains available; direct API execution is revoked.
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.rls_auto_enable() from public, anon, authenticated;

create index if not exists credit_transactions_created_by_idx
  on public.credit_transactions(created_by)
  where created_by is not null;

create index if not exists generation_jobs_project_id_idx
  on public.generation_jobs(project_id)
  where project_id is not null;
