# Shared contract — Smart Campus Room Availability Checker (Practice #12)

One requirement sheet for **both** implementations: the code-based page (`?view=contract`) and the low-code Appsmith app.
Neither implementation may change these rules, texts or test inputs.

## User story

As a student, I want to enter a future start time and a duration for the campus room,
so that I can see at once whether the room is **Available** or **Unavailable** and why,
without changing any existing booking.

## Fictional data (fixed)

| Item | Value |
|---|---|
| Room | Aurora Hall, North Wing (fictional) |
| Existing booking B1 | 09:00–10:00, "CS 101 Lecture" |
| Existing booking B2 | 12:00–13:00, "Faculty Meeting" |
| Room status | `blocked` flag, default **off**; a switch simulates maintenance |
| Current time | `?now=HH:MM` in the URL (fixed test clock), otherwise the device clock at page load |

Times are on one day, in minutes after midnight (00:00 = 0, 24:00 = 1440). Intervals are half-open `[start, end)`, so a booking that only touches another one at an endpoint does not overlap.

## Acceptance criteria

| ID | Criterion |
|---|---|
| AC1 | The start time must be in the future (strictly later than the current time). |
| AC2 | The duration must be greater than zero and at most 120 minutes (whole minutes). |
| AC3 | A request that overlaps an existing booking is Unavailable. Touching an endpoint is not an overlap. |
| AC4 | A blocked room is Unavailable. |
| AC5 | The page shows a clear decision and never changes the existing bookings. |
| AC6 | Invalid input gets an understandable message; nothing is checked until the input is valid. |

## Inputs

| Input | Type | Rule |
|---|---|---|
| `startTime` | text `HH:MM` (00:00–23:59) | AC1 + format |
| `duration` | text or number, minutes | AC2: whole number 1–120 |
| `blocked` | boolean switch | AC4 |
| `bookings` | fixed list B1, B2 | AC3, read only (AC5) |
| `now` | minutes after midnight | AC1 reference clock |

## Outputs

| Output | Type | Meaning |
|---|---|---|
| `available` | boolean | `true` only for `AVAILABLE` |
| `reasonCode` | one of the codes below | why |
| `message` | text shown on the page | exact text below |

## Reason codes, order of checks and messages

The first rule that applies wins (validation first, then the room status, then the bookings).

| # | `reasonCode` | When | `available` | Visible message |
|---|---|---|---|---|
| 1 | `INVALID_START` | start is empty or not a valid `HH:MM` | false | `Enter the start time as HH:MM, for example 14:30.` |
| 2 | `INVALID_DURATION` | duration is empty, not a whole number, `0` or more than `120` | false | `Duration must be a whole number of minutes from 1 to 120.` |
| 3 | `START_IN_PAST` | start ≤ current time | false | `Start time must be later than the current time ({now}).` |
| 4 | `ENDS_AFTER_MIDNIGHT` | start + duration > 24:00 | false | `The booking must end by 24:00 on the same day.` |
| 5 | `ROOM_BLOCKED` | blocked switch is on | false | `Unavailable: Aurora Hall is blocked and cannot be booked.` |
| 6 | `OVERLAP` | `start < b.end && b.start < end` for some booking | false | `Unavailable: {start}-{end} overlaps the existing booking {b.start}-{b.end}.` |
| 7 | `AVAILABLE` | none of the above | true | `Available: Aurora Hall is free from {start} to {end}.` |

Codes 1–4 are validation results (AC6): the message is shown as an input error, not as a booking decision.
Messages never repeat the raw text the user typed (only parsed `HH:MM` values), so user input is never rendered as markup.

## Common test inputs (prepared before implementation)

All cases use the URL clock `now=08:00` and run in this order on one page load.

| Test | Start | Duration | Blocked | Expected `available` / `reasonCode` | Expected message |
|---|---|---|---|---|---|
| T1 valid free interval | 10:30 | 60 | off | true / `AVAILABLE` | `Available: Aurora Hall is free from 10:30 to 11:30.` |
| T2 overlap | 09:30 | 60 | off | false / `OVERLAP` | `Unavailable: 09:30-10:30 overlaps the existing booking 09:00-10:00.` |
| T3 blocked room | 14:00 | 60 | on | false / `ROOM_BLOCKED` | `Unavailable: Aurora Hall is blocked and cannot be booked.` |
| T4 duration = 0 | 10:30 | 0 | off | false / `INVALID_DURATION` | `Duration must be a whole number of minutes from 1 to 120.` |
| T5 duration = 121 | 10:30 | 121 | off | false / `INVALID_DURATION` | `Duration must be a whole number of minutes from 1 to 120.` |
| T6 past start time | 07:30 | 30 | off | false / `START_IN_PAST` | `Start time must be later than the current time (08:00).` |
| T7 adjacent interval | 10:00 | 120 | off | true / `AVAILABLE` | `Available: Aurora Hall is free from 10:00 to 12:00.` |
| T8 data unchanged | — | — | — | bookings after T1–T7 equal the bookings before | B1 09:00–10:00, B2 12:00–13:00 |

T7 starts exactly when B1 ends and ends exactly when B2 starts, with the maximum allowed duration.
