export function minutesToLabel(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function labelToMinutes(label: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(label.trim());
  if (!match) return null;
  const h = parseInt(match[1], 10);
  const m = parseInt(match[2], 10);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

// AC1 allows end <= 1440, but labelToMinutes rejects h > 23 because 24:00 is not a valid START.
// parseEndTime is the end-field parser: it accepts the single literal "24:00" as 1440 and delegates to labelToMinutes for everything else.
export function parseEndTime(label: string): number | null {
  if (label.trim() === "24:00") return 1440;
  return labelToMinutes(label);
}
