# AGENTS.md — Smart Campus room availability checker

Instructions for any AI agent (Bolt.new or another coding agent) working in this repository.
Read this file before proposing or making changes. Summarize its constraints back to the user before editing.

## Project

Smart Campus room availability checker (KBTU, AI-Driven Software Engineering, Practices #06–#09).
User story: as a student, I want to check a room's availability so that I can choose a valid booking time.

- One page. Exactly one room is selected and checked at a time. The fixtures are four fictional rooms (r1–r4) and four fictional bookings; do not add, rename or remove them, and never add real people, real rooms or real schedules.
- A fixed "current time": `?now=HH:MM` in the URL, otherwise the system clock at page load.
- The only output is an Available / Unavailable decision (plus validation messages under the inputs).
- Practice #11 scope amendment (approved by the student): an optional "Explain availability" text under the decision. It only explains the deterministic decision, never changes it. It uses a clearly labelled mock adapter (`src/lib/explain.ts`); a real LLM call must run server-side, never with an API key in the browser. `?llm=timeout|error|no-key|bad-output` simulates failures.
- No login, no backend, no database, no saved bookings, no booking creation.
- `@supabase/supabase-js` in `package.json` is unused template baggage. Do not wire it up.

## Structure

| Path | Role |
|---|---|
| `src/lib/booking.ts` | `checkBooking(request)` and `canBook(request)`: the pure decision the page calls (AC1/AC2 validation, then AC3 blocked, then AC4 overlap). |
| `src/lib/availability.ts` | Pure rule helpers: `validateInterval` (AC1, AC2) and `overlapsExisting` (AC4). |
| `src/lib/time.ts` | HH:MM helpers `minutesToLabel` / `labelToMinutes` (presentation only, no rules). |
| `src/App.tsx` | The page: room choice, time inputs, Test mode, Reset, result. |
| `src/components/` | `RoomCard.tsx`, `Timeline.tsx`, `ResultBanner.tsx` (presentation only). |
| `src/sampleData.ts` | Fixtures: `rooms` and `bookings` (one shape: `{ id, roomId, start, end, label }`, minutes after midnight). |
| `src/types.ts` | Types and limits: `MINUTES_PER_DAY = 1440`, `MAX_BOOKING_MINUTES = 120`. |
| `src/lib/booking.test.ts` | Lesson #07 suite, 27 tests (T01–T28, no T20). |
| `src/lib/regression-bug-a.test.ts`, `src/lib/regression-bug-b.test.ts` | Practice #08 regression tests, 8 tests. |
| `src/lib/refactor-regression.test.ts` | Practice #09 regression tests, 17 tests. |
| `src/lib/explain.ts` | Explanation contract: `toExplainInput`, input/output validation, prompt, fallback, `explainAvailability`, mock adapter. No booking rules. |
| `src/components/ExplainPanel.tsx` | "Explain availability" button and the labelled explanation box. |
| `src/lib/explain.test.ts`, `src/lib/review-regression.test.ts` | Practice #11 tests: 14 feature tests (E01–E14) and 7 review regression tests. |
| `src/lib/contract.ts` | Practice #12 shared contract (`docs/CONTRACT.md`): one room, start + duration in, `{ available, reasonCode, message }` out; validation, then the decision via `checkBooking`, then the message. |
| `src/components/ContractView.tsx` | Practice #12 contract page, opened with `?view=contract` (`src/main.tsx` chooses the page and reads the clock for it). |
| `src/lib/contract.test.ts` | Practice #12 shared test cases T1–T8 and 7 contract checks (15 tests). |
| `docs/CONTRACT.md`, `docs/contract-tests.json` | The shared requirement sheet and test inputs used by both the code-based and the low-code (Appsmith) implementation. |
| `src/lib/end-time-regression.test.ts` | Practice #10 regression tests for the 24:00 end time (`parseEndTime` in `time.ts`), 7 tests. |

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
- The rule layer must use the supplied `now`, never `Date`. Only the pages (`App.tsx`, `main.tsx` for the contract page) read the clock.
- Keep file names and exports stable unless the change is the point; update every import you break.

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Start the page (Vite). |
| `npx vitest run` | Run all tests. Current expected baseline: 8 files, 95 passed (run the command for the live count). |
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

## Review gate

- Propose a diff and wait for explicit human approval before applying any change that was not dictated line by line.
- A change is accepted only after the human has read the diff and the real output of `npx vitest run`, `npm run typecheck` and `npm run build`.
- Diagnosis aids (agent skills, review bots) that may not run tests; the verification above still applies before any change is accepted.

## Forbidden scope changes

- No login, backend, database, API, persistence, booking creation, calendar, notifications, analytics.
- No secrets, API keys, tokens or credentials: not in code, not in env files, not in config.
- No outbound network calls, webhooks or external service integrations. Agents never deploy or publish; publishing is done by the human owner after review.
- No change to the acceptance contract AC1–AC6, to the fixture values, or to the public shape of `checkBooking` / `canBook` beyond what the requested change needs.
- No edits to `vite.config.ts`, `tsconfig*.json`, `eslint.config.js`, `tailwind.config.js` or `package.json` unless the requested change requires it and the reason is stated.
- No "while I'm here" cleanups, renames or comment rewrites outside the requested change.
