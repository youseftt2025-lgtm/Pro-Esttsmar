# AUJ Educational Platform — Interactive Frontend Preview

Bilingual (**Arabic RTL / English LTR**) implementation preview derived from the **AUJ System Handbook v4.0** and Engineering Documentation Suite (`AUJ-DOC-01` through `AUJ-DOC-09`), styled with **AUJ Brand & Design System 1.0** tokens.

## Honest Runtime Disclosure (Critical)

The approved target production architecture in the AUJ documentation is:
- **Frontend**: Next.js (App Router) + TypeScript + Tailwind CSS + shadcn/ui (`apps/web`)
- **Backend**: NestJS modular monolith + REST `/api/v1` + OpenAPI/Swagger (`apps/api`)
- **Database**: PostgreSQL 16+ + Prisma ORM (`49` entities, `NUMERIC(14,2)` ledger)
- **Jobs**: `pg-boss` (`apps/worker`, no Redis on Day 1)
- **Auth**: Server-side sessions, `HttpOnly` Secure `auj_sid` cookie, CSRF, Argon2id, mandatory staff MFA
- **Infra**: Single-server Docker Compose (explicitly **NOT** High Availability)

**This Google AI Studio workspace is provisioned as a React 19 + Vite 8 + Tailwind CSS v4 + Express 4 preview on port 3000.** It does **not** run Next.js, NestJS, PostgreSQL, Prisma, `pg-boss`, or Docker.

Therefore:
- This repository **does NOT claim** to satisfy the full production Next.js + NestJS + PostgreSQL stack.
- All records, metrics, payments, and accounts use synthetic **`DEMO DATA` / `DEMO MODE`** stored strictly in React memory.
- **Zero authentication tokens** are stored in `localStorage` or `sessionStorage` (only UI language preference `ar` / `en`).
- Components, i18n catalogs, pure business rules (`src/domain/rules.ts`), and typed `/api/v1` contracts (`src/types/api-contracts.ts`, `src/services/api-client.ts`) are decoupled so they can port cleanly into the target `pnpm` monorepo `apps/web`.

## Implemented Highlights

1. **Public Website (AR RTL / EN LTR)**
   - Home with AUJ navy hero, Cairo studio photography, demo counter (`128` registered / `112` studying / `7` tracks), 4-step journey, differentiators, FAQ, and final CTA.
   - 7 Learning Tracks catalog with category/level filters and full Track Detail curriculum pages (unapproved prices shown strictly as placeholders `[TBA — OD-BIZ-06]`).
   - Waitlist & Pricing page with validated form and UTM capture.
   - Instructors & 3-member Capstone Committee overview.
   - Public Certificate Verification (`AUJ-2026-DA-001` issued, `AUJ-2026-FL-009` revoked, non-existent) exposing minimal non-PII data only.
   - Legal & Operational Policies index (`POL-01`..`POL-20`) marked pending Egyptian counsel review.
   - Architecture Reality Check, Open Decisions Register (`OD-*`), and Security Controls checklist (`SEC-*`) honestly marked `not_implemented` / `demo_simulated` / `not_tested`.

2. **Auth Preview**
   - Demo role switcher across all **8 roles** (`student`, `instructor`, `ta`, `operations`, `academic_lead`, `marketing`, `accountant`, `system_admin`).
   - 72-hour Invitation Activation preview enforcing **NIST SP 800-63B-4** passphrase validation (15+ chars single-factor / 8+ with MFA, breached-password rejection, zero arbitrary composition rules) and explicit dated consents.

3. **Student Portal (10 views + Mobile Bottom Nav)**
   - Dashboard, Schedule & Materials (`.ics` export, `Africa/Cairo`), Attendance & Excuse Requests (interim v4.0 held-only formula excluding cancelled and approved excused sessions), Assignments & Capstone (**draft grades strictly stripped** per `REQ-BIZ-02`), Cohort Questions Hub (hidden posts excluded), Support & Tickets (internal staff notes excluded), Installments & Receipts (explicit `REQ-BIZ-03` non-suspension guarantee), Certificate Eligibility & Preview, Notifications, Profile & Settings (DSR export request + logout-all confirm dialog).

4. **Role-Scoped Staff / Admin Portal**
   - RBAC-filtered sidebar and service-layer guards mirroring Handbook v4.0 Appendix D.
   - Separation of duties: TAs cannot approve excuses, publish final grades, or access finance/certificates; Operations cannot self-approve refunds; Accountant is read-only + dual-approval refund sign-off; Marketing accesses waitlist leads/UTM only.
   - System Monitoring Console (6 tabs, System Admin only) + Read-only Append-Only Audit Log.

## Running Checks Locally

```bash
# Pure domain unit tests (node:test)
npx tsx --test src/domain/rules.test.ts

# Type check / lint & Vite production build
npm run lint
npm run build
```

## Status Disclaimer

No external penetration test, live PostgreSQL concurrency test, Playwright E2E/axe-core suite, or Egyptian legal counsel sign-off has been executed in this preview. All `OD-*` Open Decisions remain open until formally approved by AUJ owners and legal counsel.
