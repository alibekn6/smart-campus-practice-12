import { describe, expect, it } from "vitest";
import { checkAvailability, contractBookings, contractRoom, type ContractInput } from "./contract";

// Shared contract test inputs (docs/CONTRACT.md), clock fixed at 08:00.
const NOW = 8 * 60;
const run = (startTime: string, duration: string, blocked = false): ReturnType<typeof checkAvailability> =>
  checkAvailability({ startTime, duration, blocked, bookings: contractBookings, now: NOW });

describe("Practice #12 shared contract T1-T8", () => {
  it("T1 valid free interval -> Available", () => {
    expect(run("10:30", "60")).toEqual({
      available: true,
      reasonCode: "AVAILABLE",
      message: "Available: Aurora Hall is free from 10:30 to 11:30.",
    });
  });

  it("T2 overlap with an existing booking -> Unavailable", () => {
    expect(run("09:30", "60")).toEqual({
      available: false,
      reasonCode: "OVERLAP",
      message: "Unavailable: 09:30-10:30 overlaps the existing booking 09:00-10:00.",
    });
  });

  it("T3 blocked room -> Unavailable", () => {
    expect(run("14:00", "60", true)).toEqual({
      available: false,
      reasonCode: "ROOM_BLOCKED",
      message: "Unavailable: Aurora Hall is blocked and cannot be booked.",
    });
  });

  it("T4 duration = 0 -> validation error", () => {
    expect(run("10:30", "0")).toEqual({
      available: false,
      reasonCode: "INVALID_DURATION",
      message: "Duration must be a whole number of minutes from 1 to 120.",
    });
  });

  it("T5 duration = 121 -> validation error", () => {
    expect(run("10:30", "121")).toEqual({
      available: false,
      reasonCode: "INVALID_DURATION",
      message: "Duration must be a whole number of minutes from 1 to 120.",
    });
  });

  it("T6 past start time -> validation error", () => {
    expect(run("07:30", "30")).toEqual({
      available: false,
      reasonCode: "START_IN_PAST",
      message: "Start time must be later than the current time (08:00).",
    });
  });

  it("T7 adjacent non-overlapping interval -> Available", () => {
    expect(run("10:00", "120")).toEqual({
      available: true,
      reasonCode: "AVAILABLE",
      message: "Available: Aurora Hall is free from 10:00 to 12:00.",
    });
  });

  it("T8 booking data unchanged after checks T1-T7", () => {
    const before = JSON.stringify(contractBookings);
    const frozen = contractBookings.map((b) => Object.freeze({ ...b }));
    for (const [s, d, blocked] of [
      ["10:30", "60", false], ["09:30", "60", false], ["14:00", "60", true], ["10:30", "0", false],
      ["10:30", "121", false], ["07:30", "30", false], ["10:00", "120", false],
    ] as const) {
      run(s, d, blocked);
      // frozen copies: a mutation attempt would throw in strict mode
      checkAvailability({ startTime: s, duration: d, blocked, bookings: Object.freeze([...frozen]), now: NOW });
    }
    expect(JSON.stringify(contractBookings)).toBe(before);
    expect(contractBookings.map((b) => `${b.start}-${b.end}`)).toEqual(["540-600", "720-780"]);
  });
});

describe("Practice #12 contract: other reason codes and order of checks", () => {
  it("C1 malformed or empty start -> INVALID_START", () => {
    for (const s of ["", "1030", "24:00", "10:60", "ten"]) {
      expect(run(s, "60").reasonCode).toBe("INVALID_START");
    }
  });

  it("C2 non-integer or negative duration -> INVALID_DURATION", () => {
    for (const d of ["", "1.5", "-5", "abc", "60 min"]) {
      expect(run("10:30", d).reasonCode).toBe("INVALID_DURATION");
    }
  });

  it("C3 boundaries: duration 1 and 120 accepted, start exactly now rejected", () => {
    expect(run("10:30", "1").reasonCode).toBe("AVAILABLE");
    expect(run("14:00", "120").reasonCode).toBe("AVAILABLE");
    expect(run("08:00", "30").reasonCode).toBe("START_IN_PAST");
    expect(run("08:01", "30").reasonCode).toBe("AVAILABLE");
  });

  it("C4 end after 24:00 -> ENDS_AFTER_MIDNIGHT; ending exactly at 24:00 is allowed", () => {
    expect(run("23:30", "60")).toMatchObject({ reasonCode: "ENDS_AFTER_MIDNIGHT", available: false,
      message: "The booking must end by 24:00 on the same day." });
    expect(run("23:00", "60").reasonCode).toBe("AVAILABLE");
  });

  it("C5 order: validation before blocked, blocked before overlap", () => {
    expect(run("10:30", "0", true).reasonCode).toBe("INVALID_DURATION");
    expect(run("07:30", "30", true).reasonCode).toBe("START_IN_PAST");
    expect(run("09:30", "60", true).reasonCode).toBe("ROOM_BLOCKED");
  });

  it("C6 markup in the input is never echoed in the message", () => {
    const r = run("<img src=x onerror=alert(1)>", "60");
    expect(r.reasonCode).toBe("INVALID_START");
    expect(r.message).not.toContain("<");
    const d = run("10:30", "<script>alert(1)</script>");
    expect(d.reasonCode).toBe("INVALID_DURATION");
    expect(d.message).not.toContain("<");
  });

  it("C7 the contract uses the same rule engine as the main page (checkBooking)", () => {
    const input: ContractInput = { startTime: "12:59", duration: "2", blocked: false, bookings: contractBookings, now: NOW };
    expect(checkAvailability(input)).toMatchObject({ reasonCode: "OVERLAP",
      message: "Unavailable: 12:59-13:01 overlaps the existing booking 12:00-13:00." });
    expect(contractRoom).toMatchObject({ id: "r1", name: "Aurora Hall", blocked: false });
  });
});
