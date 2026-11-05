# AGENTS.md — Smart Campus room availability checker

Instructions for any AI agent (Bolt.new or another coding agent) working in this repository.
Read this file before proposing or making changes. Summarize its constraints back to the user before editing.

## Project

Smart Campus room availability checker (KBTU, AI-Driven Software Engineering, Practices #06–#09).
User story: as a student, I want to check a room's availability so that I can choose a valid booking time.

- One page. One room is selected at a time; fictional rooms and bookings only.
- A fixed "current time": `?now=HH:MM` in the URL, otherwise the system clock at page load.
- The only output is an Available / Unavailable decision (plus validation messages under the inputs).
- No login, no backend, no database, no saved bookings, no booking creation.
- `@supabase/supabase-js` in `package.json` is unused template baggage. Do not wire it up.

## Structure

| Path | Role |
|---|---|
| `src/lib/booking.ts` | `checkBooking(request)` and `canBook(request)`: the pure decision the page calls (AC1/AC2 validation, then AC3 blocked, then AC4 overlap). |
| `src/lib/availability.ts` | Pure rule helpers: `validateInterval` (AC1, AC2) and `overlapsExisting` (AC4); also the HH:MM helpers `minutesToLabel` / `labelToMinutes`. |
| `src/App.tsx` | The page: room choice, time inputs, Test mode, Reset, result. |
| `src/components/` | `RoomCard.tsx`, `Timeline.tsx`, `ResultBanner.tsx` (presentation only). |
| `src/sampleData.ts` | Fixtures: `rooms` and `bookings` (one shape: `{ id, roomId, start, end, label }`, minutes after midnight). |
| `src/types.ts` | Types and limits: `MINUTES_PER_DAY = 1440`, `MAX_BOOKING_MINUTES = 120`. |
| `src/lib/booking.test.ts` | Lesson #07 suite, 27 tests (T01–T28, no T20). |
| `src/lib/regression-bug-a.test.ts`, `src/lib/regression-bug-b.test.ts` | Practice #08 regression tests, 8 tests. |

Times are minutes after midnight on one day (0–1440). Intervals are half-open `[start, end)`.

## Accepted rules (acceptance contract; must not change)

| ID | Rule |
|---|---|
| AC1 | Accept only `0 <= start < end <= 1440` with `start` after the supplied current time. Reject `start >= end` and requests in the past. |
| AC2 | Reject a duration longer than 120 minutes (120 is allowed, 121 is not). |
| AC3 | Reject a blocked room. |
| AC4 | Reject an overlap with an existing booking; bookings that only touch at an endpoint are allowed. |
| AC5 | Return Available / Unavailable without changing the booking data (no mutation of fixtures or request objects). |
| AC6 | Clear feedback at desktop and narrow/mobile width: Available / Unavailable banner, validation messages under the inputs. |

The order of checks is part of the contract: validation (AC1/AC2) first, then blocked (AC3), then overlap (AC4).

## Engineering rules

- Prefer pure functions and minimal diffs. Apply at most 2 design patterns, and only with a written justification. ZERO patterns is a valid answer.
- No Singleton, Factory, class hierarchies, state libraries, context providers or new npm packages.
- Never mutate booking fixtures or request objects. Copy before sorting.
- Keep the existing UI: texts, layout, colours, Test mode, Reset and the responsive behaviour. Do not redesign.
- Do not weaken, delete or rename existing tests or assertions. Add new tests in new files or new `describe` blocks.
- The rule layer must use the supplied `now`, never `Date`. Only `App.tsx` reads the clock.
- Keep file names and exports stable unless the change is the point; update every import you break.

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Start the page (Vite). |
| `npx vitest run` | Run all tests. Expected before this practice: 3 files, 35 passed. |
| `npx vitest run src/lib/<file>.test.ts` | Run one test file. |
| `npm run typecheck` | `tsc --noEmit -p tsconfig.app.json`. |
| `npm run build` | Production build (Vite). |
| `npm run lint` | ESLint. |

## Verification (after every change)

1. `npx vitest run` must pass. Report the exact command and the number of passed/failed tests.
2. `npm run typecheck` and `npm run build` must pass.
3. Check the page at desktop and narrow width (AC6).
4. Report the changed files, the rationale (problem -> pattern or none -> expected benefit) and the remaining limitations.
5. Never claim that a test passed without running it. If you cannot run it, say so.

## Forbidden scope changes

- No login, backend, database, API, persistence, booking creation, calendar, notifications, analytics.
- No change to the acceptance contract AC1–AC6, to the fixture values, or to the public shape of `checkBooking` / `canBook` beyond what the requested change needs.
- No edits to `vite.config.ts`, `tsconfig*.json`, `eslint.config.js`, `tailwind.config.js` or `package.json` unless the requested change requires it and the reason is stated.
- No "while I'm here" cleanups, renames or comment rewrites outside the requested change.
