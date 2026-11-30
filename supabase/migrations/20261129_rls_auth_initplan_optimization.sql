-- Avoid per-row auth.uid() evaluation in RLS predicates.
-- Keep the same ownership rules and grants; only make the auth lookup init-plan eligible.

drop policy if exists "Users can read their own credit account" on public.credit_accounts;
create policy "Users can read their own credit account" on public.credit_accounts
for select to authenticated
using (owner_id = (select auth.uid()));

drop policy if exists "Users can read their own credit transactions" on public.credit_transactions;
create policy "Users can read their own credit transactions" on public.credit_transactions
for select to authenticated
using (owner_id = (select auth.uid()));

drop policy if exists "Users can create own jobs" on public.generation_jobs;
create policy "Users can create own jobs" on public.generation_jobs
for insert to authenticated
with check (owner_id = (select auth.uid()));

drop policy if exists "Users can update their own generation jobs" on public.generation_jobs;
create policy "Users can update their own generation jobs" on public.generation_jobs
for update to authenticated
using (owner_id = (select auth.uid()))
with check (owner_id = (select auth.uid()));

drop policy if exists "Users can view own jobs" on public.generation_jobs;
create policy "Users can view own jobs" on public.generation_jobs
for select to authenticated
using (owner_id = (select auth.uid()));

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile" on public.profiles
for update to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile" on public.profiles
for select to authenticated
using (id = (select auth.uid()));

drop policy if exists "Users can create own projects" on public.projects;
create policy "Users can create own projects" on public.projects
for insert to authenticated
with check (owner_id = (select auth.uid()));

drop policy if exists "Users can delete own projects" on public.projects;
create policy "Users can delete own projects" on public.projects
for delete to authenticated
using (owner_id = (select auth.uid()));

drop policy if exists "Users can update own projects" on public.projects;
create policy "Users can update own projects" on public.projects
for update to authenticated
using (owner_id = (select auth.uid()))
with check (owner_id = (select auth.uid()));

drop policy if exists "Users can view own projects" on public.projects;
create policy "Users can view own projects" on public.projects
for select to authenticated
using (owner_id = (select auth.uid()));

drop policy if exists "Users can view own subscription" on public.subscriptions;
create policy "Users can view own subscription" on public.subscriptions
for select to authenticated
using (owner_id = (select auth.uid()));
