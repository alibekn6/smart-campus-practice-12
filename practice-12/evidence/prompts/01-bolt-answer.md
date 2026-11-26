<!-- Bolt.new, Plan mode (no file changes), project sb1-qmajeju5, 26 November 2026 15:03; full chat text in evidence/prompts/01-bolt-answer-raw.txt -->

I have both implementations' evidence and the shared contract. Here is the comparison, in 12 bullets.

Correctness — code-based is stronger. It delegates to the same tested checkBooking engine (59 tests pass) plus 15 new contract tests; the Appsmith JS object re-implements the rules from scratch, so AC1–AC6 can drift silently. Verify: diff the JS object's logic against src/lib/contract.ts; any divergence is drift.

Correctness gap in Appsmith (observed): a click <0.3 s after typing shows no result — the clear-on-edit handler runs after the click. This is an event-ordering bug the code-based version structurally cannot have (single synchronous handleCheck). Verify: type a valid start, click Check within 0.3 s; code page shows a result, Appsmith shows none.

Reason-code mapping risk (code-based, unverified): decideAvailability infers START_IN_PAST vs ENDS_AFTER_MIDNIGHT from which field has an error, not from the rule itself. If checkBooking ever reports both errors, or a new one, the mapping breaks. Verify: checkBooking({start:1440,end:1441,now:540,...}) — confirm which code is returned; contract tests don't cover end=1441 (end boundary).

Test evidence is not equivalent. Code-based: 95/95 repeatable, checked into the repo, runnable headless. Appsmith: T1–T8 run manually in an anonymous browser; no automation, no artifacts. Verify: re-run T1–T8 in Appsmith after any edit; nothing regresses them automatically.

Manual tests already caught real defects in Appsmith: truncated "Check avai" label and default table Search/Download at 390 px. These are contract-text/mutation-surface violations (T8-adjacent: the table offers export of the fixture data). Verify: export from the table widget at 390 px; if B1/B2 download, AC5's "read only" is violated in spirit.

Portability — code-based wins. It's plain React + Vite, deployable anywhere. Appsmith free plan is Appsmith Cloud only (no self-host, no Git on free plan means no version control of the app). Verify: try connecting Git in Appsmith free plan; if blocked, the app has no history/rollback.

Cost — Appsmith free plan is $0 but paid in constraints: no Git, Appsmith Cloud branding/hosting lock-in, and the public-app setting means anyone with the URL can use it. Code-based: static hosting costs ~$0 too (bolt.host or any CDN). Verify: check Appsmith plan limits page for Git/version-control gating.

Security — Appsmith CSP is weaker. 'unsafe-eval' plus frame-ancestors * means the public app can be framed by any site (clickjacking) and its JS sandbox relies on eval. Low-code ≠ secure by default. Verify: embed the Appsmith URL in an <iframe> on any external page; if it loads, clickjacking is possible; also check response headers for frame-ancestors.

Security — code-based is stronger but not perfect: no secrets, no dangerouslySetInnerHTML, 0 production vulnerabilities; but bolt.host sends no CSP and no X-Frame-Options. Same clickjacking exposure as Appsmith, just via header absence rather than a weak policy. Verify: curl -sI <bolt.host url> | grep -i "content-security\|x-frame".

Unsupported assumption 1 (both): "no one will enter 24:00 or a duration boundary in the low-code app." Appsmith's JS object was hand-written; the contract pins end ≤ 24:00 (reason code 4). Verify: run start=23:00, duration=60 (end=24:00 exactly, AVAILABLE) and 23:01/60 (ENDS_AFTER_MIDNIGHT) in Appsmith; the code-based one has tests pinned to this via REG-E6/E7.

Unsupported assumption 2 (Appsmith): "the anonymous browser test equals real usage." A public app means any visitor can open dev tools, edit the JS object at runtime? No — but they can export data via the table widget, and there is no auth on the app at all. Verify: open the app URL in a private window; confirm no login and that the table's Download works without auth.

Unsupported assumption 3 (code-based): "the fixed clock ?now= is honored everywhere." getCurrentMinutes reads the clock only at page load/Reset. If someone edits the URL ?now= after load, the header shows a stale time and decisions silently use the old clock. Verify: load with ?now=08:00, change the URL to ?now=20:00 without reload, check — the header still shows 08:00.

Summary: both implementations pass T1–T8 as run, but the code-based one has repeatable, versioned test evidence, a shared rule engine, and a cleaner dependency story; the Appsmith app's re-implemented rules, event-ordering bug, mobile truncation, and weaker CSP are real, observed gaps. The main shared security gap is missing/weak frame-ancestors on both hosts — worth fixing in code-based hosting config, and can't be fixed at all on the Appsmith free plan.
