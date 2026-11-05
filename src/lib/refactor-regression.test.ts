import { describe, expect, it } from "vitest";
import type { Interval } from "../types";
import { canBook, checkBooking, type BookingRequest } from "./booking";
import { labelToMinutes, minutesToLabel } from "./time";

const NOW = 540;

const makeRequest = (start: number, end: number, overrides: Partial<BookingRequest> = {}): BookingRequest => ({
  start,
  end,
  now: NOW,
  blocked: false,
  bookings: [{ start: 600, end: 660 }],
  ...overrides,
});

describe("AC1: start must be after the current time", () => {
  it("rejects 500–560 when the current time is 09:00 (start is in the past)", () => {
    // AC1: a start before the supplied current time is rejected.
    expect(checkBooking(makeRequest(500, 560))).toEqual({
      status: "invalid",
      errors: { startTime: expect.any(String) },
    });
  });
});

describe("AC1: start must be before end", () => {
  it("rejects 720–660 (reversed) with a message under the end time", () => {
    // AC1: start >= end is rejected, and the message belongs to the end field.
    expect(checkBooking(makeRequest(720, 660))).toEqual({
      status: "invalid",
      errors: { endTime: expect.any(String) },
    });
  });
});

describe("AC2: booking length is at most 120 minutes", () => {
  it("rejects 700–821 (121 minutes) with a message under the end time", () => {
    // AC2: 121 minutes is one minute over the limit.
    expect(checkBooking(makeRequest(700, 821))).toEqual({
      status: "invalid",
      errors: { endTime: expect.any(String) },
    });
  });

  it("accepts 700–820 (exactly 120 minutes)", () => {
    // AC2: 120 minutes is the largest allowed duration.
    expect(checkBooking(makeRequest(700, 820))).toEqual({ status: "available" });
  });
});

describe("AC3: a blocked room is unavailable", () => {
  it("returns unavailable with a reason mentioning the block", () => {
    // AC3: the room is blocked, so the request is rejected before the overlap check.
    expect(checkBooking(makeRequest(700, 760, { blocked: true }))).toEqual({
      status: "unavailable",
      reason: expect.stringMatching(/blocked/i),
    });
  });
});

describe("AC4: overlaps are rejected", () => {
  it("returns unavailable with a reason mentioning the overlap for 630–690", () => {
    // AC4: 630–690 shares time with the existing booking 600–660.
    expect(checkBooking(makeRequest(630, 690))).toEqual({
      status: "unavailable",
      reason: expect.stringMatching(/overlap/i),
    });
  });
});

describe("AC4: touching endpoints are allowed", () => {
  it("accepts 570–600, which ends where the existing booking starts", () => {
    // AC4: a shared endpoint is not an overlap.
    expect(checkBooking(makeRequest(570, 600))).toEqual({ status: "available" });
  });

  it("accepts 660–720, which starts where the existing booking ends", () => {
    // AC4: a shared endpoint is not an overlap.
    expect(checkBooking(makeRequest(660, 720))).toEqual({ status: "available" });
  });
});

describe("AC5: booking data is never changed", () => {
  it("keeps the order and element objects of an unsorted array", () => {
    // AC5: sorting must happen on a copy, so the caller's array keeps its order.
    const bookings: Interval[] = [
      { start: 780, end: 840 },
      { start: 600, end: 660 },
    ];
    const [first, second] = bookings;
    canBook(makeRequest(630, 690, { bookings }));
    checkBooking(makeRequest(660, 780, { bookings }));
    expect(bookings).toEqual([
      { start: 780, end: 840 },
      { start: 600, end: 660 },
    ]);
    expect(bookings[0]).toBe(first);
    expect(bookings[1]).toBe(second);
  });

  it("works on a deeply frozen array without throwing", () => {
    // AC5: any write to the array or its items would throw on a frozen object.
    const bookings = [
      Object.freeze({ start: 780, end: 840 }),
      Object.freeze({ start: 600, end: 660 }),
    ];
    Object.freeze(bookings);
    expect(() => canBook(makeRequest(630, 690, { bookings }))).not.toThrow();
    expect(canBook(makeRequest(630, 690, { bookings }))).toBe(false);
    expect(checkBooking(makeRequest(660, 780, { bookings }))).toEqual({ status: "available" });
  });
});

describe("Test mode: now = null skips only the current-time rule", () => {
  it("accepts 500–560 when there is no current-time check", () => {
    // AC1: with no current time, a start before 09:00 is not rejected as past.
    expect(checkBooking(makeRequest(500, 560, { now: null }))).toEqual({ status: "available" });
  });

  it("still rejects a reversed interval 720–660", () => {
    // AC1: the start-before-end rule stays active in Test mode.
    expect(checkBooking(makeRequest(720, 660, { now: null }))).toEqual({
      status: "invalid",
      errors: { endTime: expect.any(String) },
    });
  });

  it("still rejects a 121-minute duration 700–821", () => {
    // AC2: the duration limit stays active in Test mode.
    expect(checkBooking(makeRequest(700, 821, { now: null }))).toEqual({
      status: "invalid",
      errors: { endTime: expect.any(String) },
    });
  });
});

describe("time helpers used by the page", () => {
  it("formats minutes as HH:MM", () => {
    expect(minutesToLabel(540)).toBe("09:00");
  });

  it("parses single-digit hours", () => {
    expect(labelToMinutes("9:05")).toBe(545);
  });

  it("rejects 24:00 as a time label", () => {
    expect(labelToMinutes("24:00")).toBeNull();
  });

  it("rejects non-time text", () => {
    expect(labelToMinutes("abc")).toBeNull();
  });
});
