/**
 * Unit tests for the booking decision used by the Smart Campus page (improved suite).
 *
 * Code under test (real module, unchanged): src/lib/booking.ts
 *   - canBook(request)      -> boolean; the specified interface (true = Available, false = Unavailable)
 *   - checkBooking(request) -> decision object; the function App.tsx actually calls.
 *     canBook wraps it, and every row checks that both give the same decision.
 *
 * Cases: AC1–AC6, the reviewed case table T01–T17 (expected values unchanged) and new rows T18–T28
 * (T20 was proposed by the AI and rejected in review: now = -1 is not defined by AC1).
 * Default fixture: now = 540 (09:00), blocked = false, bookings = [{ start: 600, end: 660 }].
 * Times are minutes after midnight on the same day.
 *
 * Changes against the first suite (evidence/first-suite/booking.test.ts):
 *   - Every row also names the exact decision the page must render (`outcome`), so
 *     `.not.toBe("available")` no longer accepts a wrong kind of rejection.
 *   - The fake system clock is pinned to 06:00, deliberately different from the supplied `now`.
 *   - New boundary rows T18–T28 (without T20). T22 and T23 failed on availability.ts until
 *     validateInterval was fixed to reject non-numeric times (implementation fix, not a test change).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Interval } from "../types";
import { canBook, checkBooking, type BookingRequest } from "./booking";

// ---------------------------------------------------------------------------
// Fixed time
// ---------------------------------------------------------------------------

/** The supplied current time for every row that does not override it: 09:00. */
const NOW = 540;

beforeEach(() => {
  // booking.ts must use the supplied `now`, never the system clock. The clock is pinned so no
  // result depends on when the suite runs, but to 06:00, a value different from every supplied
  // `now`: an implementation that read Date instead of request.now fails T02 and T19.
  // (The first suite pinned it to 09:00 == NOW, which hid exactly that defect.)
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 9, 15, 6, 0, 0)); // local 06:00 == minute 360
});

afterEach(() => {
  vi.useRealTimers();
});

// ---------------------------------------------------------------------------
// Fresh fixtures and the exact decision
// ---------------------------------------------------------------------------

/** Template only. It is never passed to the code under test; each request gets fresh copies. */
const DEFAULT_BOOKINGS: readonly Interval[] = [{ start: 600, end: 660 }];

/** The decision the page must render for a row. */
type Outcome =
  | "available" // { status: "available" } -> "Available" banner
  | "blocked" // { status: "unavailable" }, reason names the block (AC3) -> "Unavailable" banner
  | "overlap" // { status: "unavailable" }, reason names the overlap (AC4) -> "Unavailable" banner
  | "invalid"; // { status: "invalid" } -> message(s) under the inputs (AC1/AC2, AC6)

type ErrorField = "startTime" | "endTime";
type FieldMessages = { startTime?: string; endTime?: string };
type Decision = ReturnType<typeof checkBooking>;

interface Row {
  id: string;
  /** The "Candidate start–end / changed input" column of the case table. */
  title: string;
  start: number;
  end: number;
  /** Overrides the default fixture (540). */
  now?: number;
  /** Overrides the default fixture (false). */
  blocked?: boolean;
  /** Overrides the default fixture ([{ start: 600, end: 660 }]). */
  bookings?: readonly Interval[];
  /** Case-table column: true = Available, false = Unavailable. */
  expected: boolean;
  /** Which kind of decision the page must show; must agree with `expected`. */
  outcome: Outcome;
  /** For "invalid": the input that must carry the message, where AC1 makes it unambiguous. */
  field?: ErrorField;
}

const NON_BLANK = /\S/;

function freshBookings(template: readonly Interval[] = DEFAULT_BOOKINGS): Interval[] {
  return template.map((b) => ({ start: b.start, end: b.end }));
}

/** Builds a brand-new request (new object, new bookings array, new booking objects). */
function makeRequest(row: Row): BookingRequest {
  return {
    start: row.start,
    end: row.end,
    now: row.now ?? NOW,
    blocked: row.blocked ?? false,
    bookings: freshBookings(row.bookings),
  };
}

/** Asserts the exact decision kind, not just "something other than available". */
function expectDecision(decision: Decision, outcome: Outcome, field?: ErrorField): void {
  switch (outcome) {
    case "available":
      expect(decision).toEqual({ status: "available" });
      return;
    case "blocked":
      expect(decision).toEqual({ status: "unavailable", reason: expect.stringMatching(/blocked/i) });
      return;
    case "overlap":
      expect(decision).toEqual({ status: "unavailable", reason: expect.stringMatching(/overlap/i) });
      return;
    case "invalid": {
      expect(decision.status).toBe("invalid");
      const errors: FieldMessages = decision.status === "invalid" ? decision.errors : {};
      // App.tsx shows these under the inputs and no banner; with no message the user would see nothing.
      const shown = [errors.startTime, errors.endTime].filter(
        (m): m is string => typeof m === "string" && NON_BLANK.test(m)
      );
      expect(shown.length).toBeGreaterThan(0);
      if (field) expect(errors[field]).toMatch(NON_BLANK);
      return;
    }
  }
}

/**
 * Runs one table row. Asserts the exact decision and that the request,
 * including the existing booking data, is unchanged afterwards.
 */
function checkRow(row: Row): void {
  // The two expectation columns of a row must agree.
  expect(row.expected, `${row.id}: expected and outcome disagree`).toBe(row.outcome === "available");

  // 1) canBook: the specified interface
  const request = makeRequest(row);
  const bookingsRef = request.bookings;

  expect(canBook(request)).toBe(row.expected);

  expect(request).toEqual(makeRequest(row)); // start, end, now, blocked, bookings (contents and order) unchanged
  expect(request.bookings).toBe(bookingsRef); // bookings array not replaced

  // 2) checkBooking: the call App.tsx makes; must give the exact decision the page renders
  const pageRequest = makeRequest(row);
  expectDecision(checkBooking(pageRequest), row.outcome, row.field);
  expect(pageRequest).toEqual(makeRequest(row));
}

function runRows(rows: Row[]): void {
  for (const row of rows) {
    it(`${row.id} ${row.title} -> ${row.expected}`, () => checkRow(row));
  }
}

// ---------------------------------------------------------------------------
// Reviewed case table (T01–T17) plus proposed rows (T18–T28)
// ---------------------------------------------------------------------------

describe("AC1: accept only 0 <= start < end <= 1440 with start after the current time", () => {
  runRows([
    // "after" the current time: start === now must be rejected
    { id: "T02", title: "540–570 (starts now)", start: 540, end: 570, expected: false, outcome: "invalid", field: "startTime" },
    { id: "T03", title: "720–720 (zero duration)", start: 720, end: 720, expected: false, outcome: "invalid" },
    { id: "T04", title: "750–720 (reversed)", start: 750, end: 720, expected: false, outcome: "invalid" },
    { id: "T05", title: "1380–1441 (past day end)", start: 1380, end: 1441, expected: false, outcome: "invalid", field: "endTime" },
    { id: "T15", title: "1380–1440 (ends exactly at day end)", start: 1380, end: 1440, expected: true, outcome: "available" },

    // Proposed: the untested sides of the AC1 boundaries
    { id: "T18", title: "541–570 (starts 1 minute after now)", start: 541, end: 570, expected: true, outcome: "available" },
    { id: "T19", title: "539–570 (starts 1 minute before now)", start: 539, end: 570, expected: false, outcome: "invalid", field: "startTime" },
    { id: "T21", title: "1439–1440 (last minute of the day, 1-minute booking)", start: 1439, end: 1440, expected: true, outcome: "available" },

    // Proposed: not a number. AC1 accepts "only when 0 <= start < end <= 1440", which NaN never satisfies.
    // These two FAIL on the current availability.ts: every comparison with NaN is false, so no check rejects it.
    { id: "T22", title: "NaN–720 (start is not a number)", start: Number.NaN, end: 720, expected: false, outcome: "invalid" },
    { id: "T23", title: "660–NaN (end is not a number)", start: 660, end: Number.NaN, expected: false, outcome: "invalid" },
  ]);
});

describe("AC2: reject a booking longer than 120 minutes", () => {
  runRows([
    { id: "T06", title: "720–840 (120 minutes)", start: 720, end: 840, expected: true, outcome: "available" },
    { id: "T07", title: "720–841 (121 minutes)", start: 720, end: 841, expected: false, outcome: "invalid" },
  ]);
});

describe("AC3: reject the request when the selected room is blocked", () => {
  runRows([
    { id: "T13", title: "660–720, blocked = true", start: 660, end: 720, blocked: true, expected: false, outcome: "blocked" },

    // Proposed: a blocked room with no bookings at all (like Crescent Lab in sampleData)
    {
      id: "T24",
      title: "660–720, blocked = true, bookings = []",
      start: 660,
      end: 720,
      blocked: true,
      bookings: [],
      expected: false,
      outcome: "blocked",
    },
  ]);
});

describe("AC4: reject overlaps with existing bookings; touching endpoints allowed", () => {
  runRows([
    { id: "T01", title: "660–720 (touching after)", start: 660, end: 720, expected: true, outcome: "available" },
    { id: "T08", title: "570–600 (touching before)", start: 570, end: 600, expected: true, outcome: "available" },
    { id: "T09", title: "630–690 (partial overlap)", start: 630, end: 690, expected: false, outcome: "overlap" },
    { id: "T10", title: "570–690 (contains booking)", start: 570, end: 690, expected: false, outcome: "overlap" },
    { id: "T11", title: "615–645 (inside booking)", start: 615, end: 645, expected: false, outcome: "overlap" },
    { id: "T12", title: "600–660 (identical interval)", start: 600, end: 660, expected: false, outcome: "overlap" },
    { id: "T14", title: "630–690, bookings = []", start: 630, end: 690, bookings: [], expected: true, outcome: "available" },
    {
      id: "T16",
      title: "750–800, bookings = [{600–660}, {780–840}] (overlaps only the second booking)",
      start: 750,
      end: 800,
      bookings: [
        { start: 600, end: 660 },
        { start: 780, end: 840 },
      ],
      expected: false,
      outcome: "overlap",
    },

    // Proposed: one minute past each touching boundary (the false side of T01 and T08)
    { id: "T25", title: "659–720 (overlaps the booking's last minute)", start: 659, end: 720, expected: false, outcome: "overlap" },
    { id: "T26", title: "570–601 (overlaps the booking's first minute)", start: 570, end: 601, expected: false, outcome: "overlap" },

    // Proposed: several bookings
    {
      id: "T27",
      title: "660–780, bookings = [{600–660}, {780–840}] (fills the gap, touches both)",
      start: 660,
      end: 780,
      bookings: [
        { start: 600, end: 660 },
        { start: 780, end: 840 },
      ],
      expected: true,
      outcome: "available",
    },
    {
      id: "T28",
      title: "630–690, bookings = [{780–840}, {600–660}] (unsorted, overlaps the second listed)",
      start: 630,
      end: 690,
      bookings: [
        { start: 780, end: 840 },
        { start: 600, end: 660 },
      ],
      expected: false,
      outcome: "overlap",
    },
  ]);
});

describe("AC5: clear Available / Unavailable decision without changing existing booking data", () => {
  it("T17 several checks (available, overlap, blocked, invalid) on one bookings array leave it unchanged", () => {
    // One shared bookings array, reused by every check below.
    const bookings: Interval[] = freshBookings(); // [{ start: 600, end: 660 }]
    const elementRefs = [...bookings];
    const on = (start: number, end: number, blocked = false): BookingRequest => ({
      start,
      end,
      now: NOW,
      blocked,
      bookings,
    });

    // canBook: exact decisions
    expect(canBook(on(660, 720))).toBe(true); // available
    expect(canBook(on(630, 690))).toBe(false); // overlap
    expect(canBook(on(660, 720, true))).toBe(false); // blocked
    expect(canBook(on(750, 720))).toBe(false); // invalid (reversed)

    // checkBooking (what the page calls): the exact decision kind, on the same array
    expectDecision(checkBooking(on(660, 720)), "available");
    expectDecision(checkBooking(on(630, 690)), "overlap");
    expectDecision(checkBooking(on(660, 720, true)), "blocked");
    expectDecision(checkBooking(on(750, 720)), "invalid");

    // Booking data unchanged: same contents, length and order (toEqual), same element objects
    expect(bookings).toEqual([{ start: 600, end: 660 }]);
    bookings.forEach((b, i) => expect(b).toBe(elementRefs[i]));
  });
});

// AC6, desktop and narrow/mobile layout, is a page-level requirement. It cannot be checked
// through canBook/checkBooking and stays with the UI evidence (evidence/ui). The unit-level part,
// "understandable validation feedback", is covered above: every "invalid" decision must carry a
// non-blank message, on the start field for T02/T19 and on the end field for T05.
