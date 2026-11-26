# Practice #12: Compare code-based and low-code solutions

| | |
|---|---|
| Student | Anuarbek Alibek |
| Student ID | 24B031648 |
| Class time | Thursday, 14:00 |
| Date | 26 November 2026 |
| AI tool | Bolt.new |
| Code-based track | Smart Campus checker from Practices #06–#11, Git branch `p12-contract`, checkpoint tag `p12-baseline`. Live demo: https://smart-campus-room-av-03pt.bolt.host/?view=contract (Bolt project `bolt.new/~/sb1-qmajeju5`, republished 26 November 2026) |
| Low-code track | Appsmith Cloud, free plan, app "Smart Campus Low-code Checker". Public link: https://app.appsmith.com/app/smart-campus-low-code-checker/page1-6b07fbf2a11da8c85e01aa0b?now=08:00 |
| Repository | https://github.com/alibekn6/smart-campus-practice-12 (source code, this report, screenshots, evidence, Appsmith export `practice-12/lowcode/appsmith-export.json`) |

**Summary.** The same feature was built twice against one shared contract: start time + duration + room status in, `available` / `reasonCode` / `message` out. Both implementations pass **8/8** shared test cases in a real browser at 1280 px and 390 px. The code-based version reuses the existing rule engine and adds 15 unit tests (**95/95** pass). The low-code version needed a 60-line JavaScript object for the rules and has 3 open defects. It took about 9 times longer to build and repair (≈ 18 vs ≈ 2 minutes) and about 2.5 times longer in total. **Recommendation: keep the code-based solution.**

## Task #01: Freeze the baseline

| Item | Value |
|---|---|
| Version | Tag `p12-baseline` = Practice #11 final commit `fc09992` (Bolt Version 14). New work is only on branch `p12-contract`. |
| Booking data | `src/sampleData.ts`: 4 fictional rooms, 4 fictional bookings. The contract uses room **Aurora Hall** and its bookings **B1 09:00–10:00 "CS 101 Lecture"** and **B2 12:00–13:00 "Faculty Meeting"**. |
| Expected behaviour | `checkBooking()`: validation (start after now, 0 < duration ≤ 120, end ≤ 24:00) → blocked → overlap (touching is allowed). The bookings are never changed. |
| Checks | `npx vitest run`: 7 files, **80 passed**; `npm run lint`, `npm run typecheck`, `npm run build`: passed |
| Bolt copy | The same SHA-256 over 26 project files in the Bolt terminal and locally: `2b5987f3b7980fd2` |

The booking rules (`booking.ts`, `availability.ts`, `sampleData.ts`) were **not changed** in this practice (`git diff --stat p12-baseline` touches only new files, `main.tsx` and `AGENTS.md`).

<figure><img src="evidence/ui/00-baseline-desktop.png" style="max-height:80mm"><figcaption>Figure 1. Baseline (Practice #11 final), Aurora Hall 10:00–11:00 → Available.</figcaption></figure>

## Task #02: Shared contract (one sheet for both solutions)

**User story.** As a student, I want to enter a future start time and a duration for the campus room, so that I see at once whether it is Available or Unavailable and why, without changing any existing booking.

| ID | Acceptance criterion |
|---|---|
| AC1 | The start time must be in the future (strictly later than the current time). |
| AC2 | Duration must be greater than zero and at most 120 minutes (whole minutes). |
| AC3 | Overlapping an existing booking → Unavailable. Touching an endpoint is not an overlap. |
| AC4 | Blocked room → Unavailable. |
| AC5 | A clear decision is shown and the existing bookings never change. |
| AC6 | Invalid input gets an understandable message; nothing is checked until it is valid. |

| | Contract |
|---|---|
| Inputs | `startTime` (`HH:MM`), `duration` (whole minutes), `blocked` (switch), fixed fictional `bookings` B1 and B2 (read only), `now` = `?now=HH:MM` in the URL (test clock), otherwise the device clock |
| Outputs | `available` (boolean), `reasonCode`, `message` (visible text) |
| Order of checks (first wins) | 1 `INVALID_START` → 2 `INVALID_DURATION` → 3 `START_IN_PAST` → 4 `ENDS_AFTER_MIDNIGHT` → 5 `ROOM_BLOCKED` → 6 `OVERLAP` → 7 `AVAILABLE` |
| Messages | Fixed texts, e.g. `Unavailable: 09:30-10:30 overlaps the existing booking 09:00-10:00.` Messages never repeat raw user input. |

The full sheet with all 7 messages is `docs/CONTRACT.md`. The test inputs were written **before** either implementation, in `docs/contract-tests.json`, and both UI test scripts read that same file.

## Task #03: Code-based solution

| File | Role |
|---|---|
| `src/lib/contract.ts` (new) | Three separate steps: `validateContractInput` (format, AC2) → `decideAvailability` (calls the **existing** `checkBooking`, so AC1/AC3/AC4 are not re-implemented) → `messageFor` (text only). |
| `src/components/ContractView.tsx` (new) | The page: bookings table (read only), start time, duration, blocked switch, Check and Reset, and a result panel with the decision, message and reason code. It uses a responsive grid (2 columns on desktop, 1 on mobile). |
| `src/main.tsx` | `?view=contract` opens the new page; the default page is unchanged. |
| `src/lib/contract.test.ts` (new) | T1–T8 and C1–C7 (other codes, boundaries, order of checks, markup in input): 15 tests. |

<div class="grid">
<figure><img src="evidence/ui/live-desktop-T2.png"><figcaption>Figure 2. Code-based, published site, 1280 px: T2 overlap.</figcaption></figure>
<figure><img src="evidence/ui/live-mobile-T6.png"><figcaption>Figure 3. Code-based, published site, 390 px: T6 past start time (field error + amber panel).</figcaption></figure>
</div>

## Task #04: Low-code solution (Appsmith)

**Build.** I created a new Appsmith Cloud app and skipped the "Connect a datasource" step, since no datasource is needed. It has 10 widgets: title, clock/room text, bookings **Table**, **Input** `inStart`, **Input** `inDuration`, **Switch** `swBlocked`, **Button** `btnCheck`, and 3 result **Text** widgets. The button runs `{{Checker.check()}}`. The result is kept with `storeValue("result", …)` and shown with bindings such as `{{appsmith.store.result.message}}`. Editing an input clears the old result (`onTextChanged`).

**Where code was necessary.** Appsmith has no visual rule builder for "interval overlaps a list of bookings" or for an ordered list of reason codes. So the rules are a **JS object `Checker`**, about 60 lines (`lowcode/Checker.js`). It is a second copy of the rules, not the shared engine. Before deploying, I ran it offline against the same test file: 7/7 (`scripts/check_lowcode_logic.cjs`).

**Labelled limitations: incomplete or simulated behaviour**

| # | What | Status |
|---|---|---|
| L1 | Bookings are a JS array inside the app (**simulated data**, no datasource). The clock uses `?now=` the same way as the code version. | By design |
| L2 | Business rules are hand-written JS, not visual configuration (see above). | Platform limit |
| L3 | **D1:** if Check is clicked less than about 0.3 s after typing, no result is shown, because the debounced clear-on-edit handler runs after the click. It was seen in the first security probe run, where the inputs were filled and Check clicked immediately. | **Open defect** |
| L4 | **D2:** fixed layout at 390 px: labels and the button are cut off ("Check avai", "Start time (HH:…", table columns "b…", "CS 1."). It is still usable, but not fully responsive. | **Open defect** |
| L5 | **D3:** the table widget shows Search, Download and pagination by default. My attempt to switch them off through the property pane failed (the controls were not reachable within the time). | **Open defect** |
| L6 | Git is not connected (Appsmith offers "Connect Git"). The only version artefact is the JSON export. | Not done |

<div class="grid">
<figure><img src="evidence/lowcode/04-editor-widgets.png"><figcaption>Figure 4. Appsmith editor: the 10 widgets.</figcaption></figure>
<figure><img src="evidence/lowcode/03-js-object-checker.png"><figcaption>Figure 5. The JS object <code>Checker</code> (rules in code).</figcaption></figure>
<figure><img src="evidence/ui/low-desktop-T2.png"><figcaption>Figure 6. Low-code, public app (anonymous browser), 1280 px: T2 overlap.</figcaption></figure>
<figure><img src="evidence/ui/low-mobile-T6.png"><figcaption>Figure 7. Low-code, 390 px: T6. Labels and button text are cut off (D2).</figcaption></figure>
</div>

## Task #05: Identical tests (T1–T8)

All cases ran with `now=08:00`, in this order, on one page load, by two scripts that read the same `docs/contract-tests.json`: `scripts/ui_contract.py` (code) and `scripts/ui_lowcode.py` (low-code, anonymous browser, no Appsmith login). "Observed" is the visible `available / reasonCode` plus the message, compared exactly with the expected text.

| Test | Input (start, duration, blocked) | Expected | Observed: code-based | Observed: low-code |
|---|---|---|---|---|
| T1 valid free interval | 10:30, 60, off | true / `AVAILABLE` "…free from 10:30 to 11:30." | true / `AVAILABLE`, same text ✔ | true / `AVAILABLE`, same text ✔ |
| T2 overlap | 09:30, 60, off | false / `OVERLAP` "09:30-10:30 overlaps … 09:00-10:00." | false / `OVERLAP`, same text ✔ | false / `OVERLAP`, same text ✔ |
| T3 blocked room | 14:00, 60, **on** | false / `ROOM_BLOCKED` | false / `ROOM_BLOCKED` ✔ | false / `ROOM_BLOCKED` ✔ |
| T4 duration = 0 | 10:30, 0, off | false / `INVALID_DURATION` | validation error ✔ | validation error ✔ |
| T5 duration = 121 | 10:30, 121, off | false / `INVALID_DURATION` | validation error ✔ | validation error ✔ |
| T6 past start | 07:30, 30, off | false / `START_IN_PAST` "…current time (08:00)." | validation error ✔ | validation error ✔ |
| T7 adjacent interval | 10:00, 120, off | true / `AVAILABLE` "…from 10:00 to 12:00." | true / `AVAILABLE` ✔ | true / `AVAILABLE` ✔ |
| T8 data unchanged | bookings before vs after T1–T7 | B1 09:00-10:00, B2 12:00-13:00 | identical ✔ (also unit test with frozen objects) | identical ✔ (table text) |
| **Total** | | | **8/8** at 1280 px and 390 px, local and published | **8/8** at 1280 px and 390 px, public app |

Extra code-based evidence: 15 Vitest tests in `contract.test.ts`, 95/95 in total, locally and in the Bolt terminal. The low-code app has no automated unit tests: its only tests are these browser runs.

## Task #06: Engineering effort

Wall-clock times were measured with timestamps in `evidence/runs/00-time-log.txt` and the file times of each step's scripts. In both tracks the work was done with the AI assistant, so the numbers compare the two *ways of building*, not my typing speed.

| Phase | Code-based | Low-code |
|---|---|---|
| Setup | 1.1 min (copy repo, `npm ci`, baseline) | 3.7 min (sign-in, workspace, skip datasource, empty app) |
| Implementation | 2.3 min (contract layer, page, 15 tests) | ≈ 8 min (JS object, drag 10 widgets, bind properties) |
| Debugging / repair | 0 min (all tests passed on the first run) | ≈ 9.5 min (Button card would not drop; a resize reflowed `inStart` off the column; two text bindings were lost; table options not reachable) |
| Testing | 0.8 min local UI + security probe; 6 min Bolt upload, hash check, tests and publish; 1 min live tests | 5.4 min (deploy, make public, T1–T8 at 2 widths, security probe, export) |
| **Build and repair** | **≈ 2 min** | **≈ 18 min** |
| Acceptance tests passed | 8/8 | 8/8 |
| Unresolved defects | 0 found | 3 (D1–D3) |

| | Code-based | Low-code |
|---|---|---|
| How changes are reviewed | `git diff`, unit tests, lint/typecheck/build, the same hash locally and in Bolt | Clicking through the editor; no diff without Git; browser tests only |
| Export | Normal source files (Vite + React + TS), runs anywhere with `npm` | One 57 KB JSON in Appsmith's own schema (server schema 13.0), with widget positions; imports only into Appsmith |
| Version control | Git: branch `p12-contract`, tags, public GitHub repository | Appsmith keeps edit vs deployed versions; Git connect possible but not set up |

**Measured vs impression.** *Measured:* the times, test counts, defects, the 390 px truncation, the export size and the headers. *Impression (not measured):* the visual editor is quick for a static form, but every rule ended up in JavaScript anyway. Changing the layout by dragging was the slowest and most fragile part.

## Task #07: Security review

| Check | Code-based | Low-code (Appsmith) |
|---|---|---|
| Input validation (injection) | Regex parse of `HH:MM` and duration; all other input → validation code | Same rules in `Checker` |
| Output handling (XSS) | React escapes text; SAST grep: no `dangerouslySetInnerHTML`, `innerHTML`, `eval` | Text widgets show bound strings. The default Text widget shows `Hello {{appsmith.user.name \|\| appsmith.user.email}}` (viewer identity); I replaced it |
| DAST (manual, own apps only) | 8 payloads (`<img onerror>`, `<script>`, `' OR '1'='1`, `{{7*7}}`) + `?now=<img…>`: **0 dialogs, 0 injected elements**, validation message shown | 10 payloads (also `{{appsmith.user.email}}`, to check that bindings are not evaluated) + `?now=<img…>`: **0 dialogs, 0 injected elements** |
| Permissions / sharing | Public static site; no login, no data. Editing the Bolt project needs my account | App is **public (view only)**. Free plan: inviting someone gives access to **all apps in the workspace**, with no app-level roles. Least privilege is limited |
| Secrets | None (grep, no `.env`) | None; the export has no datasources and no credentials |
| Connectors | None (no `fetch`/WebSocket in `src`) | None (`datasourceList` is empty; the onboarding datasource step was skipped) |
| Data exposure | Only fictional data | Table **Download** is on by default (D3); the JS rules are sent to the browser (no secrets in them) |
| SCA (dependencies) | `npm audit --omit=dev`: **0**. Dev tools: 24 advisories (vitest/vite chain, not shipped). I must update them | Platform and widget libraries are updated by Appsmith (cloud); I cannot see or audit them. `customJSLibList` is empty |
| HTTP headers (passive) | bolt.host: HSTS only; **no CSP, X-Frame-Options or nosniff** (not configurable on the free host) | CSP is present but weak: `script-src … 'unsafe-eval' *`, **`frame-ancestors *`** (can be framed); `nosniff` |
| AI agent / accounts | Bolt review ran in **Plan mode** (no file changes); the browser session was used only for my own Bolt and Appsmith projects | Appsmith sign-in with Google (name and e-mail shared with Appsmith) |
| Not done | No scanner was run against bolt.host, Appsmith or Cloudflare: only typed inputs on my own apps and one passive `HEAD` request | Same |

**Takeaways.** (1) Low-code did not remove any security work. I still wrote the validation, and had to find and replace an unsafe default (viewer e-mail in a Text widget) and a data-export default (D3). (2) In the code-based version I can inspect every control (SAST, SCA, tests), but hosting headers are weak and the 24 dev advisories are my responsibility. (3) In Appsmith the platform owns the CSP and the updates. They are not visible to me and not configurable on the free plan.

## Comparison matrix

| Criterion | Code-based | Low-code |
|---|---|---|
| Functional tests | **8 / 8** (+ 15 unit tests, 95/95 total) | **8 / 8** (browser only) |
| Build and repair time | **≈ 2 min** (+ 1 min setup, 6 min publish/verify) | **≈ 18 min** (+ 4 min setup, 5 min deploy/test) |
| Customization | Full: exact texts, responsive grid, reuse of the existing engine | Widgets + properties; rules needed JS; fixed layout cuts labels at 390 px; defaults hard to change |
| Security controls | Owned and verifiable (escaping, SAST, SCA, tests); weak host headers | Mostly platform-owned (CSP, updates); public link, workspace-wide sharing; unsafe defaults to remove |
| Versioning / portability | Git, branches, tags, public repo; standard stack, any host | In-platform versions + 57 KB Appsmith-only JSON; Git optional (not set up) |
| Ongoing cost | $0 (Bolt free plan, free bolt.host); cost = my time for dependency updates | $0 (Appsmith free cloud); paid plan needed for app-level roles; vendor lock-in |

**Recommendation.** For the Smart Campus checker I keep the **code-based** solution. The low-code version reached the same 8/8, but this feature is pure rules: the rules had to be written in JavaScript anyway, there are no unit tests, and the rules are now duplicated. It also took about 9 times longer to build and repair, and it left 3 open defects. Low-code would be the better choice for an internal admin screen over a real datasource (CRUD tables, forms), where the visual widgets do most of the work.

## AI assistant review (comparison prompt)

I sent the slide's comparison prompt to Bolt in Plan mode, with the evidence above as context. Its answer, verbatim:

> *Run: Bolt.new, Plan mode (no file changes), project sb1-qmajeju5, 26 November 2026 15:03; full chat text in evidence/prompts/01-bolt-answer-raw.txt*  
>
> I have both implementations' evidence and the shared contract. Here is the comparison, in 12 bullets.  
>
> Correctness — code-based is stronger. It delegates to the same tested checkBooking engine (59 tests pass) plus 15 new contract tests; the Appsmith JS object re-implements the rules from scratch, so AC1–AC6 can drift silently. Verify: diff the JS object's logic against src/lib/contract.ts; any divergence is drift.  
>
> Correctness gap in Appsmith (observed): a click &lt;0.3 s after typing shows no result — the clear-on-edit handler runs after the click. This is an event-ordering bug the code-based version structurally cannot have (single synchronous handleCheck). Verify: type a valid start, click Check within 0.3 s; code page shows a result, Appsmith shows none.  
>
> Reason-code mapping risk (code-based, unverified): decideAvailability infers START_IN_PAST vs ENDS_AFTER_MIDNIGHT from which field has an error, not from the rule itself. If checkBooking ever reports both errors, or a new one, the mapping breaks. Verify: checkBooking({start:1440,end:1441,now:540,...}) — confirm which code is returned; contract tests don't cover end=1441 (end boundary).  
>
> Test evidence is not equivalent. Code-based: 95/95 repeatable, checked into the repo, runnable headless. Appsmith: T1–T8 run manually in an anonymous browser; no automation, no artifacts. Verify: re-run T1–T8 in Appsmith after any edit; nothing regresses them automatically.  
>
> Manual tests already caught real defects in Appsmith: truncated "Check avai" label and default table Search/Download at 390 px. These are contract-text/mutation-surface violations (T8-adjacent: the table offers export of the fixture data). Verify: export from the table widget at 390 px; if B1/B2 download, AC5's "read only" is violated in spirit.  
>
> Portability — code-based wins. It's plain React + Vite, deployable anywhere. Appsmith free plan is Appsmith Cloud only (no self-host, no Git on free plan means no version control of the app). Verify: try connecting Git in Appsmith free plan; if blocked, the app has no history/rollback.  
>
> Cost — Appsmith free plan is $0 but paid in constraints: no Git, Appsmith Cloud branding/hosting lock-in, and the public-app setting means anyone with the URL can use it. Code-based: static hosting costs ~$0 too (bolt.host or any CDN). Verify: check Appsmith plan limits page for Git/version-control gating.  
>
> Security — Appsmith CSP is weaker. 'unsafe-eval' plus frame-ancestors * means the public app can be framed by any site (clickjacking) and its JS sandbox relies on eval. Low-code ≠ secure by default. Verify: embed the Appsmith URL in an &lt;iframe&gt; on any external page; if it loads, clickjacking is possible; also check response headers for frame-ancestors.  
>
> Security — code-based is stronger but not perfect: no secrets, no dangerouslySetInnerHTML, 0 production vulnerabilities; but bolt.host sends no CSP and no X-Frame-Options. Same clickjacking exposure as Appsmith, just via header absence rather than a weak policy. Verify: curl -sI &lt;bolt.host url&gt; | grep -i "content-security\|x-frame".  
>
> Unsupported assumption 1 (both): "no one will enter 24:00 or a duration boundary in the low-code app." Appsmith's JS object was hand-written; the contract pins end ≤ 24:00 (reason code 4). Verify: run start=23:00, duration=60 (end=24:00 exactly, AVAILABLE) and 23:01/60 (ENDS_AFTER_MIDNIGHT) in Appsmith; the code-based one has tests pinned to this via REG-E6/E7.  
>
> Unsupported assumption 2 (Appsmith): "the anonymous browser test equals real usage." A public app means any visitor can open dev tools, edit the JS object at runtime? No — but they can export data via the table widget, and there is no auth on the app at all. Verify: open the app URL in a private window; confirm no login and that the table's Download works without auth.  
>
> Unsupported assumption 3 (code-based): "the fixed clock ?now= is honored everywhere." getCurrentMinutes reads the clock only at page load/Reset. If someone edits the URL ?now= after load, the header shows a stale time and decisions silently use the old clock. Verify: load with ?now=08:00, change the URL to ?now=20:00 without reload, check — the header still shows 08:00.  
>
> Summary: both implementations pass T1–T8 as run, but the code-based one has repeatable, versioned test evidence, a shared rule engine, and a cleaner dependency story; the Appsmith app's re-implemented rules, event-ordering bug, mobile truncation, and weaker CSP are real, observed gaps. The main shared security gap is missing/weak frame-ancestors on both hosts — worth fixing in code-based hosting config, and can't be fixed at all on the Appsmith free plan.  

**My check of Bolt's points** (`evidence/runs/24-review-claims-check.txt`):

| Bolt point | My verification | Label |
|---|---|---|
| Rules can drift: the JS object is a second copy | True by construction. Today both give identical results on T1–T8 and on the 24:00 boundary | **Confirmed** (risk) |
| D1 click-after-typing bug is low-code only | Seen in my probe; the code page uses one synchronous handler | **Confirmed** |
| `START_IN_PAST` / `ENDS_AFTER_MIDNIGHT` mapping is inferred from the error field | True. But end > 24:00 *is* covered by test C4 (23:30 + 60), and start 24:00 is rejected earlier as `INVALID_START` | **Partly unsupported** (risk accepted, the claim "not covered" is wrong) |
| Low-code evidence is not repeatable | Partly wrong: my low-code T1–T8 run *is* a script with saved JSONL output. It is right that Appsmith has no unit tests and nothing re-runs automatically | **Partly unsupported** |
| Table Download works without auth | The anonymous view shows **Download** and "Sign in" | **Confirmed** (D3) |
| "Free plan: no self-host, no Git" | Wrong: the editor shows "Connect Git", and Appsmith Community can be self-hosted. I did not connect Git | **Unsupported** |
| Weak framing protection on both hosts | Headers: Appsmith `frame-ancestors *`; bolt.host has no `X-Frame-Options`/CSP | **Confirmed** (passive headers) |
| Boundary 23:00+60 / 23:01+60 untested in low-code | Ran it: both apps → `AVAILABLE` / `ENDS_AFTER_MIDNIGHT` | **Checked, no defect** |
| `?now=` goes stale if the URL is edited without reload | Editing the address bar reloads the page, so the clock is re-read | **Unsupported** |
| "59 tests pass" | Wrong number: 80 old + 15 new = 95 | **Factual error** |


## AI-use reflection

- **Where Bolt helped:** it drafted the contract layer and the page, and wrote the JS object. It also reviewed the comparison without changing files (Plan mode).
- **What I verified myself:** every test result above comes from a real run (logs in `evidence/runs/`), and the Bolt copy was checked with the same file hash. The low-code JS was tested offline before deploying.
- **What AI did not catch:** the low-code timing defect D1 and the unsafe Text widget default were found by my own browser runs, not by the assistant.
- **Lesson:** AI makes the code-based track very fast, because it can write and test code directly. On a visual platform, the slow part is still the manual drag-and-drop work.

## Appendix: evidence files

| File | Content |
|---|---|
| `evidence/runs/01–02` | Baseline tests, lint, typecheck, build |
| `evidence/runs/05–08` | Code-based UI T1–T8 (desktop, mobile), tests 95/95, lint/typecheck/build |
| `evidence/runs/09–11` | SCA (`npm audit`), SAST grep, DAST probe (local) |
| `evidence/runs/12–14` | Low-code UI T1–T8 (desktop, mobile), DAST probe |
| `evidence/runs/15–18` | Bolt: hash before/after upload, tests 95/95, lint/typecheck/build |
| `evidence/runs/19–23` | Live code-based T1–T8, live DAST, HTTP headers of both apps |
| `evidence/runs/00-time-log.txt` | Effort timestamps |
| `lowcode/appsmith-export.json`, `lowcode/Checker.js` | Low-code export and its JS object |

<div class="grid">
<figure><img src="evidence/bolt/17-bolt-tests.png"><figcaption>Figure 8. Bolt terminal: 8 files, 95 tests passed.</figcaption></figure>
<figure><img src="evidence/lowcode/05-share-public.png"><figcaption>Figure 9. Appsmith share dialog: "Make application public" on.</figcaption></figure>
</div>
