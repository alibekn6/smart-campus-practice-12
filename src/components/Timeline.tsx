import type { Booking } from "../types";
import { minutesToLabel } from "../lib/availability";

interface Props {
  bookings: Booking[];
  candidateStart: number | null;
  candidateEnd: number | null;
}

const BOOKING_COLORS = [
  "bg-sky-500",
  "bg-cyan-500",
  "bg-teal-500",
  "bg-emerald-500",
];

export default function Timeline({ bookings, candidateStart, candidateEnd }: Props) {
  const dayStart = 7 * 60; // 07:00
  const dayEnd = 22 * 60;  // 22:00
  const range = dayEnd - dayStart;

  const pct = (min: number) => ((min - dayStart) / range) * 100;

  const ticks: number[] = [];
  for (let h = 7; h <= 22; h++) ticks.push(h * 60);

  return (
    <div className="rounded-2xl bg-slate-50 p-4 sm:p-5 ring-1 ring-slate-200">
      <div className="mb-3 flex items-center justify-between">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Day timeline · 07:00 – 22:00
        </h4>
        <div className="flex items-center gap-3 text-[11px] text-slate-500">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-slate-400" />
            Booked
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-amber-400" />
            Candidate
          </span>
        </div>
      </div>

      {/* Track */}
      <div className="relative h-9 rounded-lg bg-white ring-1 ring-slate-200">
        {/* tick marks */}
        {ticks.map((t) => (
          <div
            key={t}
            className="absolute top-0 bottom-0 w-px bg-slate-200"
            style={{ left: `${pct(t)}%` }}
          />
        ))}

        {/* existing bookings */}
        {bookings.map((b, i) => (
          <div
            key={b.id}
            className={`absolute top-0.5 bottom-0.5 flex items-center justify-center rounded-sm text-[10px] font-medium text-white truncate px-1 ${
              BOOKING_COLORS[i % BOOKING_COLORS.length]
            }`}
            style={{ left: `${pct(b.start)}%`, width: `${pct(b.end) - pct(b.start)}%` }}
            title={`${b.label} · ${minutesToLabel(b.start)}–${minutesToLabel(b.end)}`}
          >
            <span className="truncate">{b.label}</span>
          </div>
        ))}

        {/* candidate interval */}
        {candidateStart !== null && candidateEnd !== null &&
          candidateStart >= dayStart &&
          candidateEnd <= dayEnd &&
          candidateStart < candidateEnd && (
            <div
              className="absolute top-0.5 bottom-0.5 rounded-sm border-2 border-amber-400 bg-amber-200/50"
              style={{
                left: `${pct(candidateStart)}%`,
                width: `${pct(candidateEnd) - pct(candidateStart)}%`,
              }}
            />
          )}
      </div>

      {/* labels */}
      <div className="relative mt-1.5 h-4">
        {ticks.map((t) => (
          <span
            key={t}
            className="absolute -translate-x-1/2 text-[10px] text-slate-400"
            style={{ left: `${pct(t)}%` }}
          >
            {minutesToLabel(t)}
          </span>
        ))}
      </div>
    </div>
  );
}
