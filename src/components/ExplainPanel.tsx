import { useState } from "react";
import { Sparkles, Info } from "lucide-react";
import type { ExplainInput, ExplainResult, LlmAdapter } from "../lib/explain";
import { explainAvailability } from "../lib/explain";

interface Props {
  input: ExplainInput;
  adapter: LlmAdapter;
}

// Optional explanation under the decision. It never changes the decision shown above it (AC5).
export default function ExplainPanel({ input, adapter }: Props) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ExplainResult | null>(null);

  const handleExplain = async () => {
    setLoading(true);
    setResult(null);
    setResult(await explainAvailability(input, adapter));
    setLoading(false);
  };

  return (
    <div className="mt-3">
      <button
        onClick={handleExplain}
        disabled={loading}
        className="flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium text-indigo-700 ring-1 ring-indigo-200 transition-colors hover:bg-indigo-50 disabled:cursor-wait disabled:opacity-60"
      >
        <Sparkles className="h-4 w-4" />
        {loading ? "Explaining…" : "Explain availability"}
      </button>

      {result && (
        <div
          className="mt-3 rounded-2xl border border-dashed border-indigo-300 bg-indigo-50/60 p-4 text-sm"
          data-testid="explanation"
        >
          <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-indigo-700">
            <Info className="h-3.5 w-3.5" />
            {result.kind === "generated"
              ? `AI-generated explanation (${adapter.name} adapter) — not a booking status`
              : result.kind === "fallback"
                ? "Explanation service unavailable — standard explanation"
                : "Explanation not possible"}
          </p>
          <p className="text-slate-700">{result.kind === "rejected" ? result.message : result.text}</p>
          <p className="mt-2 text-xs text-slate-500">
            The decision above comes from the booking rules and is final; this text only explains it.
          </p>
        </div>
      )}
    </div>
  );
}
