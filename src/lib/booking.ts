import type { AvailabilityResult, FieldErrors, Interval } from "../types";
import { overlapsExisting, validateInterval } from "./availability";

export interface BookingRequest {
  start: number; // minutes from 00:00
  end: number; // minutes from 00:00
  now: number | null; // current time, minutes from 00:00; null = no current-time check (Test mode)
  blocked: boolean;
  bookings: Interval[]; // existing bookings of the selected room
  roomName?: string; // only used in the reason text
}

export type BookingDecision =
  | { status: "invalid"; errors: FieldErrors }
  | AvailabilityResult;

// The decision shown by the page: AC1/AC2 validation, then AC3 blocked, then AC4 overlap.
export function checkBooking(request: BookingRequest): BookingDecision {
  const interval = { start: request.start, end: request.end };
  const name = request.roomName ?? "This room";

  const errors = validateInterval(interval, request.now);
  if (errors.startTime || errors.endTime) {
    return { status: "invalid", errors };
  }

  // AC3: room blocked
  if (request.blocked) {
    return {
      status: "unavailable",
      reason: `${name} is currently blocked and cannot be booked.`,
    };
  }

  // AC4: overlap check (touching allowed)
  if (overlapsExisting(interval, request.bookings)) {
    return {
      status: "unavailable",
      reason: `The requested interval overlaps an existing booking in ${name}.`,
    };
  }

  return { status: "available" };
}

// true = Available, false = Unavailable (invalid input is also Unavailable)
export function canBook(request: BookingRequest): boolean {
  return checkBooking(request).status === "available";
}
