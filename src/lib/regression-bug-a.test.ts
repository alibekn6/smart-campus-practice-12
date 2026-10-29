/**
 * Regression tests for BUG-A (Practice #08): the overlap check treated bookings that only touch
 * an existing booking at an endpoint as conflicts (AC4 allows touching).
 *
 * Proposed by the bug-detector skill run (evidence/ai/bug-a/with-skill.md), reviewed before use:
 * test names were made exact, and REG-A5 (the gap case) was taken from the run without the skill.
 * They call overlapsExisting directly, so a failure points at the faulty helper, not only at canBook.
 * Existing booking 600–660 (10:00–11:00); times are minutes after midnight.
 */
import { describe, expect, it } from "vitest";
import { overlapsExisting } from "./availability";

describe("BUG-A regression: touching endpoints are not overlaps (AC4)", () => {
  const existing = () => [{ start: 600, end: 660 }];

  it("REG-A1 660–720 touches the booking's end -> false", () => {
    expect(overlapsExisting({ start: 660, end: 720 }, existing())).toBe(false);
  });
  it("REG-A2 570–600 touches the booking's start -> false", () => {
    expect(overlapsExisting({ start: 570, end: 600 }, existing())).toBe(false);
  });
  it("REG-A3 659–720 shares the booking's last minute -> true", () => {
    expect(overlapsExisting({ start: 659, end: 720 }, existing())).toBe(true);
  });
  it("REG-A4 570–601 shares the booking's first minute -> true", () => {
    expect(overlapsExisting({ start: 570, end: 601 }, existing())).toBe(true);
  });
  it("REG-A5 660–780 fills the gap between 600–660 and 780–840, touching both -> false", () => {
    const two = [
      { start: 600, end: 660 },
      { start: 780, end: 840 },
    ];
    expect(overlapsExisting({ start: 660, end: 780 }, two)).toBe(false);
  });
});
