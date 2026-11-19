import { useMemo, useState } from "react";
import { Building, Search, RefreshCw, FlaskConical } from "lucide-react";
import type { AvailabilityResult, FieldErrors } from "./types";
import { rooms, bookings } from "./sampleData";
import { labelToMinutes, minutesToLabel, parseEndTime } from "./lib/time";
import { checkBooking } from "./lib/booking";
import RoomCard from "./components/RoomCard";
import Timeline from "./components/Timeline";
import ResultBanner from "./components/ResultBanner";
import ExplainPanel from "./components/ExplainPanel";
import { createMockAdapter, toExplainInput, type ExplainInput, type MockMode } from "./lib/explain";

// ?now=09:00 fixes the clock so manual checks are repeatable
function getCurrentMinutes(): number {
  const fixed = new URLSearchParams(window.location.search).get("now");
  const fixedMinutes = fixed ? labelToMinutes(fixed) : null;
  if (fixedMinutes !== null) return fixedMinutes;
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes();
}

// ?llm=timeout|error|no-key|bad-output simulates explanation failures (AC4); default is the mock adapter
const MOCK_MODES: MockMode[] = ["ok", "timeout", "error", "no-key", "bad-output"];
const llmParam = new URLSearchParams(window.location.search).get("llm") as MockMode | null;
const explainAdapter = createMockAdapter(llmParam && MOCK_MODES.includes(llmParam) ? llmParam : "ok");

function App() {
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [startTimeStr, setStartTimeStr] = useState("");
  const [endTimeStr, setEndTimeStr] = useState("");
  const [currentMinutes, setCurrentMinutes] = useState(getCurrentMinutes());
  const [testMode, setTestMode] = useState(false);
  const [markBlocked, setMarkBlocked] = useState(false);
  const [result, setResult] = useState<AvailabilityResult | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [hasChecked, setHasChecked] = useState(false);
  const [explainInput, setExplainInput] = useState<ExplainInput | null>(null);

  const selectedRoom = useMemo(
    () => rooms.find((r) => r.id === selectedRoomId) ?? null,
    [selectedRoomId]
  );

  const roomBookings = useMemo(
    () => (selectedRoom ? bookings.filter((b) => b.roomId === selectedRoom.id) : []),
    [selectedRoom]
  );

  const candidateStart = labelToMinutes(startTimeStr);
  const candidateEnd = parseEndTime(endTimeStr);

  const handleCheck = () => {
    setHasChecked(true);

    const startMin = labelToMinutes(startTimeStr);
    const endMin = parseEndTime(endTimeStr);

    // Parse-level validation
    const parseErrors: FieldErrors = {};
    if (startMin === null) parseErrors.startTime = "Enter a valid time like 14:30.";
    if (endMin === null) parseErrors.endTime = "Enter a valid time like 15:30.";

    if (parseErrors.startTime || parseErrors.endTime) {
      setFieldErrors(parseErrors);
      setResult(null);
      setExplainInput(null);
      return;
    }

    const request = {
      start: startMin!,
      end: endMin!,
      now: testMode ? null : currentMinutes,
      blocked: (selectedRoom?.blocked ?? false) || markBlocked,
      bookings: roomBookings,
      roomName: selectedRoom?.name,
    };
    const decision = checkBooking(request);
    // the explanation input is derived from the deterministic decision, never the other way round
    setExplainInput(selectedRoom ? toExplainInput(request, decision) : null);

    if (decision.status === "invalid") {
      setFieldErrors(decision.errors);
      setResult(null);
      return;
    }

    setFieldErrors({});
    setResult(
      selectedRoom
        ? decision
        : { status: "unavailable", reason: "Please select a room." }
    );
  };

  const handleReset = () => {
    setSelectedRoomId(null);
    setMarkBlocked(false);
    setStartTimeStr("");
    setEndTimeStr("");
    setResult(null);
    setFieldErrors({});
    setHasChecked(false);
    setExplainInput(null);
    setCurrentMinutes(getCurrentMinutes());
  };

  // empty times are reported by the parse validation instead of silently disabling the button
  const canCheck = Boolean(selectedRoomId);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-slate-100 to-slate-50">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-4 sm:px-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white">
            <Building className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
              Smart Campus Room Availability
            </h1>
            <p className="text-xs text-slate-500">
              Current time:{" "}
              <span className="font-medium text-slate-700">
                {minutesToLabel(currentMinutes)}
              </span>
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="space-y-6">
          {/* Step 1: Room selection */}
          <section>
            <div className="mb-3 flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">
                1
              </span>
              <h2 className="text-sm font-semibold text-slate-800">Choose a room</h2>
            </div>
            <RoomCard rooms={rooms} selectedId={selectedRoomId} onSelect={(id) => {
              setSelectedRoomId(id);
              setExplainInput(null); // review finding F3: never explain a request that is no longer on screen
            }} />
          </section>

          {/* Step 2: Time interval */}
          <section>
            <div className="mb-3 flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">
                2
              </span>
              <h2 className="text-sm font-semibold text-slate-800">Enter a time interval</h2>
            </div>

            <div className="rounded-2xl bg-white p-4 ring-1 ring-slate-200 sm:p-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="start-time" className="mb-1.5 block text-xs font-medium text-slate-600">
                    Start time (HH:MM)
                  </label>
                  <input
                    id="start-time"
                    type="text"
                    inputMode="numeric"
                    placeholder="e.g. 14:30"
                    value={startTimeStr}
                    onChange={(e) => {
                      setStartTimeStr(e.target.value);
                      if (hasChecked) setResult(null);
                      setExplainInput(null);
                    }}
                    className={`w-full rounded-xl border px-3 py-2.5 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:ring-2 ${
                      fieldErrors.startTime
                        ? "border-red-300 focus:ring-red-200"
                        : "border-slate-200 focus:border-slate-400 focus:ring-slate-200"
                    }`}
                  />
                  {fieldErrors.startTime && (
                    <p className="mt-1 text-xs text-red-600">{fieldErrors.startTime}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="end-time" className="mb-1.5 block text-xs font-medium text-slate-600">
                    End time (HH:MM)
                  </label>
                  <input
                    id="end-time"
                    type="text"
                    inputMode="numeric"
                    placeholder="e.g. 15:30"
                    value={endTimeStr}
                    onChange={(e) => {
                      setEndTimeStr(e.target.value);
                      if (hasChecked) setResult(null);
                      setExplainInput(null);
                    }}
                    className={`w-full rounded-xl border px-3 py-2.5 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:ring-2 ${
                      fieldErrors.endTime
                        ? "border-red-300 focus:ring-red-200"
                        : "border-slate-200 focus:border-slate-400 focus:ring-slate-200"
                    }`}
                  />
                  {fieldErrors.endTime && (
                    <p className="mt-1 text-xs text-red-600">{fieldErrors.endTime}</p>
                  )}
                </div>
              </div>

              <p className="mt-3 text-xs text-slate-400">
                Valid range: 00:00 – 24:00.{" "}
                {testMode ? null : "Start must be after the current time. "}
                Maximum booking length: 120 minutes.
              </p>

              <label className="mt-3 flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={markBlocked}
                  onChange={(e) => {
                    setMarkBlocked(e.target.checked);
                    setResult(null);
                    setExplainInput(null);
                  }}
                  className="h-4 w-4 rounded border-slate-300"
                />
                Room blocked (simulate maintenance)
              </label>

              {/* Actions */}
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  onClick={handleCheck}
                  disabled={!canCheck}
                  className={[
                    "flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-all",
                    canCheck
                      ? "bg-slate-900 text-white hover:bg-slate-800 active:scale-[0.98]"
                      : "cursor-not-allowed bg-slate-200 text-slate-400",
                  ].join(" ")}
                >
                  <Search className="h-4 w-4" />
                  Check Availability
                </button>
                <button
                  onClick={handleReset}
                  className="flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100"
                >
                  <RefreshCw className="h-4 w-4" />
                  Reset
                </button>
                <button
                  onClick={() => {
                    setTestMode((v) => !v);
                    setResult(null);
                    setExplainInput(null);
                    setFieldErrors({});
                  }}
                  className={[
                    "flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-all",
                    testMode
                      ? "bg-amber-100 text-amber-700 ring-1 ring-amber-300 hover:bg-amber-200"
                      : "text-slate-600 hover:bg-slate-100",
                  ].join(" ")}
                  aria-pressed={testMode}
                >
                  <FlaskConical className="h-4 w-4" />
                  Test mode
                </button>
              </div>
            </div>
          </section>

          {/* Timeline (only when a room is selected) */}
          {selectedRoom && (
            <section>
              <div className="mb-3 flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">
                  3
                </span>
                <h2 className="text-sm font-semibold text-slate-800">
                  {selectedRoom.name} — today's bookings
                </h2>
              </div>
              <Timeline
                bookings={roomBookings}
                candidateStart={candidateStart}
                candidateEnd={candidateEnd}
              />
            </section>
          )}

          {/* Result */}
          <section>
            <ResultBanner
              result={result}
              interval={
                candidateStart !== null && candidateEnd !== null
                  ? { start: candidateStart, end: candidateEnd }
                  : null
              }
              roomName={selectedRoom?.name ?? null}
            />
            {explainInput && (result || fieldErrors.startTime || fieldErrors.endTime) && (
              <ExplainPanel key={JSON.stringify(explainInput)} input={explainInput} adapter={explainAdapter} />
            )}
          </section>

          {/* Footer note */}
          <p className="pb-4 text-center text-xs text-slate-400">
            Fictional sample data · No booking data is modified — this tool only
            checks availability.
          </p>
        </div>
      </main>
    </div>
  );
}

export default App;
