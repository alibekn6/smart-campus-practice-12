// Practice #11: tests for the "Explain availability" feature (E01–E14).
import { describe, expect, it } from "vitest";
import { checkBooking, type BookingRequest } from "./booking";
import {
  createMockAdapter,
  explainAvailability,
  toExplainInput,
  validateExplanation,
  type ExplainInput,
  type LlmAdapter,
} from "./explain";
import { bookings, rooms } from "../sampleData";

const aurora = bookings.filter((b) => b.roomId === "r1"); // 09:00–10:00, 12:00–13:00
const req = (over: Partial<BookingRequest>): BookingRequest => ({
  start: 600, end: 660, now: 480, blocked: false, bookings: aurora, roomName: "Aurora Hall", ...over,
});
const fast = createMockAdapter("ok", 0);
const explainFor = (r: BookingRequest, adapter: LlmAdapter = fast) =>
  explainAvailability(toExplainInput(r, checkBooking(r)), adapter, 200);

describe("normal cases: the explanation follows the deterministic decision (AC1, AC2)", () => {
  it("E01 available: 10:00–11:00 in Aurora Hall", async () => {
    const r = req({});
    expect(checkBooking(r).status).toBe("available");
    const res = await explainFor(r);
    expect(res.kind).toBe("generated");
    if (res.kind === "generated") expect(res.text).toMatch(/no booking between 10:00 and 11:00/);
  });

  it("E02 overlap: 09:30–10:30 overlaps the 09:00–10:00 booking", async () => {
    const r = req({ start: 570, end: 630 });
    expect(toExplainInput(r, checkBooking(r)).reasonCode).toBe("OVERLAP");
    const res = await explainFor(r);
    expect(res.kind).toBe("generated");
    if (res.kind === "generated") expect(res.text).toMatch(/overlaps an existing booking/);
  });

  it("E03 blocked room: Crescent Lab", async () => {
    const r = req({ blocked: true, bookings: [], roomName: "Crescent Lab" });
    expect(toExplainInput(r, checkBooking(r)).reasonCode).toBe("BLOCKED");
    const res = await explainFor(r);
    if (res.kind === "generated") expect(res.text).toMatch(/Crescent Lab is blocked/);
    else throw new Error(res.kind);
  });

  it("E04 invalid time: start after end", async () => {
    const r = req({ start: 700, end: 640 });
    expect(checkBooking(r).status).toBe("invalid");
    expect(toExplainInput(r, checkBooking(r)).reasonCode).toBe("INVALID_TIME");
    expect((await explainFor(r)).kind).toBe("generated");
  });

  it("E05 past time: start 08:00 when now is 09:00", async () => {
    const r = req({ start: 480, end: 540, now: 540, roomName: "Beacon Room", bookings: [] });
    expect(toExplainInput(r, checkBooking(r)).reasonCode).toBe("PAST_TIME");
    const res = await explainFor(r);
    if (res.kind === "generated") expect(res.text).toMatch(/not after the current time/);
    else throw new Error(res.kind);
  });

  it("E06 too long: 10:00–12:01 (121 minutes)", async () => {
    const r = req({ start: 600, end: 721 });
    expect(toExplainInput(r, checkBooking(r)).reasonCode).toBe("TOO_LONG");
  });
});

describe("input validation (AC3)", () => {
  const ok: ExplainInput = { roomLabel: "Aurora Hall", start: 600, end: 660, isAvailable: true, reasonCode: "AVAILABLE" };

  it("E07 empty room label is rejected", async () => {
    const res = await explainAvailability({ ...ok, roomLabel: "   " }, fast);
    expect(res).toEqual({ kind: "rejected", message: "Room label is empty." });
  });

  it("E08 overly long room label (61 characters) is rejected", async () => {
    const res = await explainAvailability({ ...ok, roomLabel: "A".repeat(61) }, fast);
    expect(res.kind).toBe("rejected");
  });

  it("E09 malformed input is rejected: null, wrong types, unknown code, status/code mismatch", async () => {
    for (const bad of [
      null,
      "Aurora Hall",
      { ...ok, start: "10:00" },
      { ...ok, end: 1441 },
      { ...ok, reasonCode: "MAYBE" },
      { ...ok, isAvailable: false },
    ]) {
      expect((await explainAvailability(bad, fast)).kind).toBe("rejected");
    }
  });
});

describe("failure handling: safe deterministic fallback (AC4)", () => {
  const r = req({ start: 570, end: 630 }); // overlap

  it("E10 timeout falls back after the time limit", async () => {
    const res = await explainFor(r, createMockAdapter("timeout"));
    expect(res).toMatchObject({ kind: "fallback", cause: "timeout" });
    if (res.kind === "fallback") expect(res.text).toMatch(/overlaps an existing booking/);
  });

  it("E11 simulated API failure (503) falls back", async () => {
    expect(await explainFor(r, createMockAdapter("error", 0))).toMatchObject({ kind: "fallback", cause: "LLM API returned 503" });
  });

  it("E12 missing API key falls back", async () => {
    expect(await explainFor(r, createMockAdapter("no-key", 0))).toMatchObject({ kind: "fallback" });
  });

  it("E13 model output that contradicts the status or invents a time is replaced by the fallback", async () => {
    const res = await explainFor(r, createMockAdapter("bad-output", 0));
    expect(res.kind).toBe("fallback");
    const input = toExplainInput(r, checkBooking(r));
    expect(validateExplanation({ explanation: "Aurora Hall is available." }, input)).toMatch(/contradicts/);
    expect(validateExplanation({ explanation: "It overlaps the 08:15 seminar." }, input)).toMatch(/08:15/);
    expect(validateExplanation({ explanation: "<b>Sorry</b>" }, input)).toMatch(/markup/);
    expect(validateExplanation("not json", input)).toMatch(/not an object/);
  });
});

describe("the explanation never changes the decision or the data (AC1, AC5)", () => {
  it("E14 decision and fixtures are identical before and after explaining", async () => {
    const snapshot = JSON.stringify({ rooms, bookings });
    for (const r of [req({}), req({ start: 570, end: 630 }), req({ blocked: true }), req({ start: 480, end: 540, now: 540 })]) {
      const before = checkBooking(r);
      await explainFor(r);
      await explainFor(r, createMockAdapter("bad-output", 0));
      expect(checkBooking(r)).toEqual(before);
    }
    expect(JSON.stringify({ rooms, bookings })).toBe(snapshot);
  });
});
