// Practice #11, Task #07: regression tests for review finding F1 (contradicting explanation accepted).
// F3 (stale explanation panel) is UI state; it is checked by scripts/ui_stale_probe.py (evidence/runs/09-*).
import { describe, expect, it } from "vitest";
import { createMockAdapter, explainAvailability, validateExplanation, type ExplainInput } from "./explain";

const overlap: ExplainInput = { roomLabel: "Aurora Hall", start: 570, end: 630, isAvailable: false, reasonCode: "OVERLAP" };
const available: ExplainInput = { ...overlap, start: 600, end: 660, isAvailable: true, reasonCode: "AVAILABLE" };

describe("F1: an explanation that says 'available' for an Unavailable decision is rejected", () => {
  it.each([
    "Aurora Hall is available, not blocked.",
    "Aurora Hall is available, do not worry.",
    "Good news: Aurora Hall has no booking between 09:30 and 10:30, so you can use it then.",
    "Aurora Hall is open from 09:30 to 10:30, go ahead.",
    "Good news, Aurora Hall is free from 09:30 to 10:30, it isn't taken.",
  ])("R%# rejects %s", (text) => {
    expect(validateExplanation({ explanation: text }, overlap)).toMatch(/contradicts the Unavailable status/);
  });

  it("R5 correct negative wording is still accepted (no false alarm)", () => {
    for (const text of [
      "Aurora Hall is not available from 09:30 to 10:30 because it overlaps an existing booking.",
      "Sorry, 09:30–10:30 overlaps an existing booking in Aurora Hall. Please try a time that starts after it ends or ends before it starts.",
      "Aurora Hall cannot be booked from 09:30 to 10:30 because of an overlap.",
    ]) expect(validateExplanation({ explanation: text }, overlap)).toBeNull();
  });

  it("R6 the mock adapter's own sentences pass for every reason code (the fix does not break the happy path)", async () => {
    const inputs: ExplainInput[] = [
      available,
      overlap,
      { ...overlap, reasonCode: "BLOCKED" },
      { ...overlap, start: 480, end: 540, reasonCode: "PAST_TIME" },
      { ...overlap, start: 600, end: 721, reasonCode: "TOO_LONG" },
      { ...overlap, start: 700, end: 640, reasonCode: "INVALID_TIME" },
    ];
    for (const i of inputs) expect((await explainAvailability(i, createMockAdapter("ok", 0), 200)).kind).toBe("generated");
  });
});
