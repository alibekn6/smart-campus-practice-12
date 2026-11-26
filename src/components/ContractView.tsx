import { useState } from "react";
import { Building, CalendarClock, CheckCircle2, Clock, RefreshCw, Search, TriangleAlert, XCircle } from "lucide-react";
import {
  checkAvailability,
  contractBookings,
  contractRoom,
  VALIDATION_CODES,
  type ContractResult,
} from "../lib/contract";
import { minutesToLabel } from "../lib/time";

interface Props {
  now: number; // minutes after midnight, read by the caller (only the page reads the clock)
}

// Practice #12 contract page: one room, start time + duration + room status in,
// available / reason code / message out. Presentation only; the rules live in lib/contract.ts.
export default function ContractView({ now }: Props) {
  const [startTime, setStartTime] = useState("");
  const [duration, setDuration] = useState("");
  const [blocked, setBlocked] = useState(contractRoom.blocked);
  const [result, setResult] = useState<ContractResult | null>(null);

  const invalid = result !== null && VALIDATION_CODES.includes(result.reasonCode);
  const startError = invalid && (result.reasonCode === "INVALID_START" || result.reasonCode === "START_IN_PAST");
  const durationError = invalid && !startError;

  const edit = (set: (v: string) => void) => (e: React.ChangeEvent<HTMLInputElement>) => {
    set(e.target.value);
    setResult(null); // never show a decision for inputs that are no longer on screen
  };

  const inputClass = (error: boolean) =>
    `w-full rounded-xl border px-3 py-2.5 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:ring-2 ${
      error ? "border-red-300 focus:ring-red-200" : "border-slate-200 focus:border-slate-400 focus:ring-slate-200"
    }`;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-slate-100 to-slate-50">
      <header className="border-b border-slate-200 bg-white/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-4 sm:px-6">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white">
            <Building className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
              Smart Campus Room Availability
            </h1>
            <p className="text-xs text-slate-500">
              Shared contract (code-based) · Current time:{" "}
              <span className="font-medium text-slate-700" data-testid="now">{minutesToLabel(now)}</span>
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-5">
          {/* Room and its fixed bookings */}
          <section className="rounded-2xl bg-white p-4 ring-1 ring-slate-200 sm:p-5 md:col-span-2">
            <h2 className="text-sm font-semibold text-slate-800">{contractRoom.name}</h2>
            <p className="text-xs text-slate-500">{contractRoom.building} · capacity {contractRoom.capacity}</p>
            <h3 className="mt-4 mb-2 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-slate-500">
              <CalendarClock className="h-3.5 w-3.5" /> Existing bookings (read only)
            </h3>
            <table className="w-full text-sm" data-testid="bookings">
              <tbody>
                {contractBookings.map((b) => (
                  <tr key={b.id} className="border-t border-slate-100">
                    <td className="py-1.5 pr-3 font-mono text-slate-900">
                      {minutesToLabel(b.start)}–{minutesToLabel(b.end)}
                    </td>
                    <td className="py-1.5 text-slate-600">{b.label}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {/* Request */}
          <section className="rounded-2xl bg-white p-4 ring-1 ring-slate-200 sm:p-5 md:col-span-3">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="start-time" className="mb-1.5 block text-xs font-medium text-slate-600">
                  Start time (HH:MM)
                </label>
                <input id="start-time" type="text" inputMode="numeric" placeholder="e.g. 10:30"
                  value={startTime} onChange={edit(setStartTime)} className={inputClass(startError)}
                  aria-invalid={startError} />
                {startError && <p className="mt-1 text-xs text-red-600" data-testid="field-error">{result.message}</p>}
              </div>
              <div>
                <label htmlFor="duration" className="mb-1.5 block text-xs font-medium text-slate-600">
                  Duration (minutes)
                </label>
                <input id="duration" type="text" inputMode="numeric" placeholder="1–120"
                  value={duration} onChange={edit(setDuration)} className={inputClass(durationError)}
                  aria-invalid={durationError} />
                {durationError && <p className="mt-1 text-xs text-red-600" data-testid="field-error">{result.message}</p>}
              </div>
            </div>

            <label className="mt-4 flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 py-2.5 ring-1 ring-slate-200">
              <span className="text-sm text-slate-700">Room blocked (maintenance)</span>
              <input type="checkbox" role="switch" checked={blocked}
                onChange={(e) => { setBlocked(e.target.checked); setResult(null); }}
                className="h-4 w-4 rounded border-slate-300" aria-label="Room blocked (maintenance)" />
            </label>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button type="button"
                onClick={() => setResult(checkAvailability({ startTime, duration, blocked, bookings: contractBookings, now }))}
                className="flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition-all hover:bg-slate-800 active:scale-[0.98]">
                <Search className="h-4 w-4" /> Check availability
              </button>
              <button type="button"
                onClick={() => { setStartTime(""); setDuration(""); setBlocked(contractRoom.blocked); setResult(null); }}
                className="flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100">
                <RefreshCw className="h-4 w-4" /> Reset
              </button>
            </div>
            <p className="mt-3 text-xs text-slate-400">
              Start must be after the current time. Duration: 1–120 minutes, ending by 24:00.
            </p>
          </section>

          {/* Decision */}
          <section className="md:col-span-5">
            <ContractResultPanel result={result} />
          </section>
        </div>

        <p className="py-4 text-center text-xs text-slate-400">
          Fictional sample data · Checking never changes the bookings ·{" "}
          <a className="underline hover:text-slate-600" href="?">Open the full checker (4 rooms)</a>
        </p>
      </main>
    </div>
  );
}

function ContractResultPanel({ result }: { result: ContractResult | null }) {
  if (!result) {
    return (
      <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-4 text-sm text-slate-400 ring-1 ring-slate-200" role="status">
        <Clock className="h-5 w-5 shrink-0" />
        Enter a start time and a duration, then check availability.
      </div>
    );
  }
  const invalid = VALIDATION_CODES.includes(result.reasonCode);
  const tone = result.available ? "emerald" : invalid ? "amber" : "red";
  const styles = {
    emerald: ["bg-emerald-50 ring-emerald-200", "text-emerald-700", "text-emerald-600"],
    amber: ["bg-amber-50 ring-amber-200", "text-amber-800", "text-amber-600"],
    red: ["bg-red-50 ring-red-200", "text-red-700", "text-red-600"],
  }[tone];
  const Icon = result.available ? CheckCircle2 : invalid ? TriangleAlert : XCircle;
  return (
    <div className={`flex items-start gap-3 rounded-2xl p-4 ring-1 ${styles[0]}`} role="status" aria-live="polite" data-testid="result">
      <Icon className={`mt-0.5 h-6 w-6 shrink-0 ${styles[2]}`} />
      <div className="min-w-0">
        <p className={`text-sm font-bold ${styles[1]}`} data-testid="decision">
          {result.available ? "Available" : invalid ? "Invalid input — not checked" : "Unavailable"}
        </p>
        <p className="mt-0.5 text-sm text-slate-700" data-testid="message">{result.message}</p>
        <p className="mt-2 font-mono text-xs text-slate-500">
          available: <span data-testid="available">{String(result.available)}</span> · reasonCode:{" "}
          <span data-testid="reason">{result.reasonCode}</span>
        </p>
      </div>
    </div>
  );
}
