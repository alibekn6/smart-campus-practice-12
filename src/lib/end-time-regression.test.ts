import { describe, expect, it } from "vitest";
import { labelToMinutes, parseEndTime } from "./time";
import { checkBooking } from "./booking";

describe("RISK-01 regression: end field accepts 24:00 as 1440 (AC1/AC6)", () => {
  it("REG-E1 parseEndTime accepts 24:00 as 1440", () => {
    expect(parseEndTime("24:00")).toBe(1440);
  });

  it("REG-E2 parseEndTime accepts 24:00 with surrounding whitespace", () => {
    expect(parseEndTime("  24:00  ")).toBe(1440);
  });

  it("REG-E3 parseEndTime delegates normal times to labelToMinutes", () => {
    expect(parseEndTime("23:30")).toBe(1410);
    expect(parseEndTime("09:00")).toBe(540);
    expect(parseEndTime("9:05")).toBe(545);
  });

  it("REG-E4 parseEndTime rejects invalid end times", () => {
    expect(parseEndTime("24:01")).toBeNull();
    expect(parseEndTime("25:00")).toBeNull();
    expect(parseEndTime("abc")).toBeNull();
    expect(parseEndTime("")).toBeNull();
  });

  it("REG-E5 labelToMinutes still rejects 24:00 (start field unchanged)", () => {
    expect(labelToMinutes("24:00")).toBeNull();
  });

  it("REG-E6 checkBooking accepts 23:00-24:00 over a non-overlapping booking", () => {
    expect(
      checkBooking({
        start: labelToMinutes("23:00")!,
        end: parseEndTime("24:00")!,
        now: 540,
        blocked: false,
        bookings: [{ start: 540, end: 600 }],
      })
    ).toEqual({ status: "available" });
  });

  it("REG-E7 checkBooking accepts exactly 120 min ending at 24:00 and rejects 121 min (AC2)", () => {
    expect(
      checkBooking({
        start: 1320,
        end: parseEndTime("24:00")!,
        now: 540,
        blocked: false,
        bookings: [],
      })
    ).toEqual({ status: "available" });
    expect(
      checkBooking({
        start: 1319,
        end: parseEndTime("24:00")!,
        now: 540,
        blocked: false,
        bookings: [],
      })
    ).toEqual({ status: "invalid", errors: { endTime: expect.any(String) } });
  });
});
