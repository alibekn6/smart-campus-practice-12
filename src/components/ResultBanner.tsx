import { CheckCircle2, XCircle, Clock } from "lucide-react";
import type { AvailabilityResult } from "../types";
import { minutesToLabel } from "../lib/availability";

interface Props {
  result: AvailabilityResult | null;
  interval: { start: number; end: number } | null;
  roomName: string | null;
}

export default function ResultBanner({ result, interval, roomName }: Props) {
  if (!result) {
    return (
      <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-4 text-sm text-slate-400 ring-1 ring-slate-200">
        <Clock className="h-5 w-5 shrink-0" />
        Select a room, enter a time interval, and check availability.
      </div>
    );
  }

  const isAvailable = result.status === "available";

  return (
    <div
      className={[
        "flex items-start gap-3 rounded-2xl p-4 ring-1 transition-all",
        isAvailable
          ? "bg-emerald-50 ring-emerald-200"
          : "bg-red-50 ring-red-200",
      ].join(" ")}
      role="status"
      aria-live="polite"
    >
      {isAvailable ? (
        <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" />
      ) : (
        <XCircle className="mt-0.5 h-6 w-6 shrink-0 text-red-600" />
      )}
      <div className="min-w-0">
        <p
          className={`text-sm font-bold ${
            isAvailable ? "text-emerald-700" : "text-red-700"
          }`}
        >
          {isAvailable ? "Available" : "Unavailable"}
        </p>
        <p className="mt-0.5 text-sm text-slate-600">
          {isAvailable
            ? interval && roomName
              ? `${roomName} is available from ${minutesToLabel(interval.start)} to ${minutesToLabel(interval.end)}.`
              : "This room is available for the requested interval."
            : result.reason}
        </p>
      </div>
    </div>
  );
}
