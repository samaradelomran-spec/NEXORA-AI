# Atomic Generation Quota Reservation Implementation Plan

> **For agentic workers:** Execute this plan inline in the current session. Steps use checkbox syntax for tracking.

**Goal:** Make daily generation limits race-safe so simultaneous requests cannot exceed a user's configured daily quota.

**Architecture:** Keep the existing application-side quota precheck for fast feedback, then reserve the generation job through a single PostgreSQL security-definer RPC. The RPC serializes reservations per user, service type, and UTC day, counts quota-consuming jobs, and inserts the job atomically. A request UUID makes retries idempotent.

**Tech Stack:** Next.js 15, TypeScript, Supabase Postgres/PostgREST, PostgreSQL advisory transaction locks.

**Spec:** Existing NEXORA product constraints and current daily quota behavior; no separate spec file was supplied.

## Global Constraints

- Do not merge PR #11 or publish production.
- Preserve existing package prices and AI provider configuration.
- Keep quota windows in UTC to match the existing implementation.
- Failed jobs do not consume the daily generation quota.
- Only the Supabase service role may execute the reservation RPC.
- Keep user-facing API errors in Arabic, matching current route behavior.

## Review Focus

- Two simultaneous requests for the same user/service/day must not both exceed the final available slot.
- A repeated request UUID must return the same job instead of consuming another slot.
- Failed jobs must not count toward the quota.
- A zero quota must reject all new jobs.
- Missing service-role configuration or database errors must fail closed and refund charged credits.

---

### Task 1: Atomic quota reservation

**Files:**
- Create: `supabase/migrations/20261129_generation_quota_reservation.sql`
- Create: `supabase/tests/generation_quota_reservation.sql`
- Modify: `lib/server/generation-jobs.ts`
- Modify: `app/api/ai/chat/route.ts`

**Interfaces:**
- Add `reserveGenerationJob(args)` returning either `{ ok: true, jobId, used, limit }` or `{ ok: false, reason: "limit" | "database", used, limit }`.
- Add RPC `public.nexora_reserve_generation_job(p_owner_id uuid, p_service_type text, p_prompt text, p_daily_limit integer, p_request_id uuid) returns jsonb`.

- [ ] Add the SQL regression test and run it before the migration; expected failure is the missing RPC.
- [ ] Add the migration: nullable request UUID with unique partial index, quota lookup index, advisory lock, atomic count-and-insert, service-role-only grants.
- [ ] Apply migration and run the SQL regression test in a transaction that rolls back its test rows.
- [ ] Add the typed server helper and recover a timed-out RPC result by looking up the same request UUID.
- [ ] Replace direct job insertion in the chat route with the atomic reservation helper; preserve the existing credit refund path.
- [ ] Run TypeScript, lint, and production build checks; inspect the resulting diff.
