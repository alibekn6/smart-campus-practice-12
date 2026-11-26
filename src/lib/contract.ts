// Practice #12 shared contract (docs/CONTRACT.md): one room, start time + duration in,
// { available, reasonCode, message } out. Three separate steps:
//   1. validateContractInput  - parse and validate what the user typed (AC2, AC6)
//   2. decideAvailability     - the decision, delegated to the existing rule engine checkBooking (AC1, AC3, AC4)
//   3. messageFor             - the visible text (presentation only, never echoes raw input)
// Nothing here mutates the bookings (AC5).
import type { Booking } from "../types";
import { MAX_BOOKING_MINUTES } from "../types";
import { rooms, bookings } from "../sampleData";
import { checkBooking } from "./booking";
import { overlapsExisting } from "./availability";
import { labelToMinutes, minutesToLabel } from "./time";

export type ReasonCode =
  | "INVALID_START"
  | "INVALID_DURATION"
  | "START_IN_PAST"
  | "ENDS_AFTER_MIDNIGHT"
  | "ROOM_BLOCKED"
  | "OVERLAP"
  | "AVAILABLE";

export interface ContractInput {
  startTime: string; // as typed, "HH:MM"
  duration: string; // as typed, whole minutes
  blocked: boolean;
  bookings: readonly Booking[];
  now: number; // minutes after midnight
}

export interface ContractResult {
  available: boolean;
  reasonCode: ReasonCode;
  message: string;
}

// The one fictional room of the contract and its fixed bookings (B1, B2) from the shared fixtures.
export const contractRoom = rooms.find((r) => r.id === "r1")!;
export const contractBookings: readonly Booking[] = bookings.filter((b) => b.roomId === contractRoom.id);

export const VALIDATION_CODES: readonly ReasonCode[] = [
  "INVALID_START",
  "INVALID_DURATION",
  "START_IN_PAST",
  "ENDS_AFTER_MIDNIGHT",
];

// Step 1: input validation (format of the start time, AC2 for the duration).
export function validateContractInput(
  startTime: string,
  duration: string
): { ok: true; start: number; minutes: number } | { ok: false; reasonCode: ReasonCode } {
  const start = labelToMinutes(startTime);
  if (start === null) return { ok: false, reasonCode: "INVALID_START" };
  const text = duration.trim();
  if (!/^\d{1,3}$/.test(text)) return { ok: false, reasonCode: "INVALID_DURATION" };
  const minutes = Number(text);
  if (minutes < 1 || minutes > MAX_BOOKING_MINUTES) return { ok: false, reasonCode: "INVALID_DURATION" };
  return { ok: true, start, minutes };
}

// Step 2: the decision. The existing engine checks AC1 (past start, end <= 24:00), then AC3 blocked, then AC4 overlap.
export function decideAvailability(
  start: number,
  minutes: number,
  now: number,
  blocked: boolean,
  roomBookings: readonly Booking[]
): { reasonCode: ReasonCode; conflict?: Booking } {
  const end = start + minutes;
  const decision = checkBooking({ start, end, now, blocked, bookings: [...roomBookings] });
  if (decision.status === "invalid") {
    // start is already a valid HH:MM and 1 <= minutes <= 120, so the only start error left is "not after now"
    // and the only end error left is "after 24:00"
    return { reasonCode: decision.errors.startTime ? "START_IN_PAST" : "ENDS_AFTER_MIDNIGHT" };
  }
  if (decision.status === "available") return { reasonCode: "AVAILABLE" };
  if (blocked) return { reasonCode: "ROOM_BLOCKED" };
  const conflict = [...roomBookings]
    .sort((a, b) => a.start - b.start)
    .find((b) => overlapsExisting({ start, end }, [b]));
  return { reasonCode: "OVERLAP", conflict };
}

// Step 3: the visible text for each reason code (docs/CONTRACT.md).
export function messageFor(
  reasonCode: ReasonCode,
  details: { start?: number; end?: number; now?: number; conflict?: Booking } = {}
): string {
  const t = (m: number | undefined) => (m === undefined ? "--:--" : minutesToLabel(m));
  switch (reasonCode) {
    case "INVALID_START":
      return "Enter the start time as HH:MM, for example 14:30.";
    case "INVALID_DURATION":
      return `Duration must be a whole number of minutes from 1 to ${MAX_BOOKING_MINUTES}.`;
    case "START_IN_PAST":
      return `Start time must be later than the current time (${t(details.now)}).`;
    case "ENDS_AFTER_MIDNIGHT":
      return "The booking must end by 24:00 on the same day.";
    case "ROOM_BLOCKED":
      return `Unavailable: ${contractRoom.name} is blocked and cannot be booked.`;
    case "OVERLAP":
      return `Unavailable: ${t(details.start)}-${t(details.end)} overlaps the existing booking ${t(details.conflict?.start)}-${t(details.conflict?.end)}.`;
    case "AVAILABLE":
      return `Available: ${contractRoom.name} is free from ${t(details.start)} to ${t(details.end)}.`;
  }
}

export function checkAvailability(input: ContractInput): ContractResult {
  const parsed = validateContractInput(input.startTime, input.duration);
  if (!parsed.ok) {
    return { available: false, reasonCode: parsed.reasonCode, message: messageFor(parsed.reasonCode) };
  }
  const { reasonCode, conflict } = decideAvailability(parsed.start, parsed.minutes, input.now, input.blocked, input.bookings);
  return {
    available: reasonCode === "AVAILABLE",
    reasonCode,
    message: messageFor(reasonCode, { start: parsed.start, end: parsed.start + parsed.minutes, now: input.now, conflict }),
  };
}
