import type { Interval } from "../types";
import { MAX_BOOKING_MINUTES, MINUTES_PER_DAY } from "../types";
import { minutesToLabel } from "./time";

export function validateInterval(
  interval: Interval,
  currentMinutes: number | null
): { startTime?: string; endTime?: string } {
  const errors: { startTime?: string; endTime?: string } = {};

  if (!(interval.start >= 0 && interval.start < MINUTES_PER_DAY)) {
    errors.startTime = "Start time must be between 00:00 and 23:59.";
  } else if (currentMinutes !== null && interval.start <= currentMinutes) {
    errors.startTime = `Start must be after the current time (${minutesToLabel(currentMinutes)}).`;
  }

  if (!(interval.end > 0 && interval.end <= MINUTES_PER_DAY)) {
    errors.endTime = "End time must be between 00:01 and 24:00.";
  }

  if (
    !errors.startTime &&
    !errors.endTime &&
    interval.start >= interval.end
  ) {
    errors.endTime = "End time must be after the start time.";
  }

  if (
    !errors.startTime &&
    !errors.endTime &&
    interval.end - interval.start > MAX_BOOKING_MINUTES
  ) {
    errors.endTime = `Booking cannot exceed ${MAX_BOOKING_MINUTES} minutes.`;
  }

  return errors;
}

export function overlapsExisting(
  interval: Interval,
  existing: Interval[]
): boolean {
  // sort by start so the scan can stop at the first booking that starts after the request
  const sorted = [...existing].sort((a, b) => a.start - b.start); // copy: never reorder the caller's data (AC5)
  for (const b of sorted) {
    if (b.start >= interval.end) break;
    // touching endpoints are allowed, so strict inequality
    if (interval.start < b.end) return true;
  }
  return false;
}
