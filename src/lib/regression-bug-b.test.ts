/**
 * Regression tests for BUG-B (Practice #08): the availability check sorted the caller's bookings
 * array in place, so checking a room changed the booking data (AC5).
 *
 * REG-B1 is the test proposed by the bug-detector skill run (evidence/ai/bug-b/with-skill.md),
 * REG-B3 comes from the run without the skill. REG-B2 is my own addition: it runs the page's
 * functions on a deeply frozen array, so any write (sort, push, splice, field change) throws a
 * TypeError instead of passing unnoticed. ES modules run in strict mode, which makes that throw.
 */
import { describe, expect, it } from "vitest";
import type { Interval } from "../types";
import { overlapsExisting } from "./availability";
import { canBook, checkBooking } from "./booking";

/** Unsorted on purpose: the overlapping booking is listed second. */
const unsorted = (): Interval[] => [
  { start: 780, end: 840 },
  { start: 600, end: 660 },
];

function deepFreeze(list: Interval[]): readonly Interval[] {
  list.forEach((b) => Object.freeze(b));
  return Object.freeze(list);
}

describe("BUG-B regression: checking availability never changes the bookings (AC5)", () => {
  it("REG-B1 overlapsExisting keeps the order and the element objects of an unsorted array", () => {
    const bookings = unsorted();
    const [a, b] = bookings;
    expect(overlapsExisting({ start: 630, end: 690 }, bookings)).toBe(true);
    expect(bookings).toEqual(unsorted());
    expect(bookings[0]).toBe(a);
    expect(bookings[1]).toBe(b);
  });

  it("REG-B2 canBook and checkBooking work on a deeply frozen bookings array (no write of any kind)", () => {
    const bookings = deepFreeze(unsorted()) as Interval[];
    const request = (start: number, end: number) => ({ start, end, now: 540, blocked: false, bookings });
    expect(canBook(request(630, 690))).toBe(false); // overlaps 600–660
    expect(checkBooking(request(630, 690))).toEqual({ status: "unavailable", reason: expect.stringMatching(/overlap/i) });
    expect(canBook(request(660, 780))).toBe(true); // touches both bookings
    expect(bookings).toEqual(unsorted());
  });

  it("REG-B3 finds the overlap whatever the order of the bookings", () => {
    expect(overlapsExisting({ start: 630, end: 690 }, unsorted())).toBe(true);
    expect(overlapsExisting({ start: 660, end: 780 }, unsorted())).toBe(false);
  });
});
