# NEXORA AI — Changelog

## 1.2.0 — 2026-11-29

### Credit and payment hardening
- Require idempotency keys for all server-side credit adjustments and reject mismatched replays.
- Validate TRON transaction hashes, sender addresses, transfer timestamps, and positive confirmed amounts before invoice settlement.
- Compare transaction hashes case-insensitively to prevent duplicate settlement through mixed-case hashes.

### Reliability
- Added bounded timeouts to AI authentication and generation-job history requests across chat, image, audio, video, music, and transcription routes.
- Added an ordered Supabase migration guide with post-application verification SQL.

### Validation status
- The 1.2.0 code is awaiting its CI build.
- Database migration files are committed to GitHub but have not been applied to Supabase yet.
- Live OAuth, provider, and TRON end-to-end tests remain blocked on connected services and credentials.

---

## 1.1.0 — 2026-11-28

### Security and reliability
- Hardened the credit ledger RPCs against concurrent duplicate requests by serializing operations on idempotency keys.
- Rejects reuse of an idempotency key for a different user, amount, or transaction type.
- Validates positive purchase/refund amounts and bounds idempotency key length.
- Added bounded timeouts to daily usage checks and admin dashboard data requests.
- Encodes user identifiers in daily usage database filters.

### Validation
- The previous application build and TypeScript checks passed on commit `22795216b6d7ab536eb2ceca7730ec8ac2a51f48`.
- The 1.1.0 branch build is running; this release is not production-approved until that run passes and the new Supabase migration is applied and tested.
- OAuth providers, live AI provider calls, and TRON USDT settlement still require external credentials and end-to-end tests.
