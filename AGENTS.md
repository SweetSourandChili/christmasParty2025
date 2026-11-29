# KIKI // AFTER HOURS 2026 — Workspace Rules

Always follow these rules for every conversation in this repository:

1. **Read Project Docs First**: Before making architectural or feature changes, read `SPEC.md`, `TODO.md`, and `CHANGELOG.md` at the repository root.
2. **Keep Docs Updated After Each Step**: After completing any implementation step or fix, briefly update:
   - `CHANGELOG.md` (what changed and which files were touched),
   - `TODO.md` (check off completed items and add newly surfaced tasks),
   - `SPEC.md` (if routes, models, pricing logic, or core behaviors changed).
3. **Preserve 2025 Data (NON-NEGOTIABLE)**:
   - Never wipe, reset, or destructively alter legacy 2025 MongoDB collections (`User`, `Performance`, `PerformanceRegistration`, `PerformanceComment`, `PerformanceVote`, `Event`, `EventRegistration`, `Ticket`, `Feedback`, `Task`, `AppSettings`, `Log`).
   - Never run `npm run db:reset`, `npx prisma db push --accept-data-loss`, or the legacy `prisma/seed.ts`.
   - Use `npm run seed:2026` (`prisma/seed-2026.ts`) for non-destructive 2026 setup.
4. **Pricing vs. Public Guest Count Separation**:
   - Public landing displays use `getDisplayEnrolledCount(realCount)` from `src/lib/guestCount.ts` (maps `0→6`, `3→7`, ..., exact at `15+`).
   - Split-pool pricing (`src/lib/pricing2026.ts`, `src/lib/edition2026.ts`) and Admin Financials must **always** use the true database enrollment count.
5. **Next.js 16 & MongoDB Safety**:
   - Dynamic API route `params` are `Promise<{ ... }>` and must be `await`ed.
   - Any client component using `useSearchParams()` must be wrapped in `<Suspense>`.
   - `User.phone` has no `@unique` constraint in Prisma and OAuth users without a phone receive `oauth:<uuid>` placeholders (hidden in UI via `src/lib/phone.ts`) to avoid legacy MongoDB `E11000` duplicate-null collisions.
6. **Verify Before Finishing**: Run `./node_modules/.bin/tsc --noEmit --pretty false && npm run build` after code changes.
7. **Never Run Functional/Integration Tests Against Production DB**: Never execute DB-mutating integration tests (`npm run test:integration`) against the production `DATABASE_URL`; keep automated verification strictly local (`npm test`) unless a dedicated `TEST_DATABASE_URL` (localhost/staging) is active.
