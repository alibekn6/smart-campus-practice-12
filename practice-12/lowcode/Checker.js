export default {
	// Shared contract (docs/CONTRACT.md). Fictional room Aurora Hall, bookings B1 and B2 (read only).
	bookings: [
		{ id: "B1", start: 540, end: 600, label: "CS 101 Lecture" },
		{ id: "B2", start: 720, end: 780, label: "Faculty Meeting" }
	],
	toMinutes (text) {
		const m = /^(\d{1,2}):(\d{2})$/.exec(String(text ?? "").trim());
		if (!m) return null;
		const h = Number(m[1]), mi = Number(m[2]);
		return h <= 23 && mi <= 59 ? h * 60 + mi : null;
	},
	label (min) {
		return String(Math.floor(min / 60)).padStart(2, "0") + ":" + String(min % 60).padStart(2, "0");
	},
	// ?now=HH:MM fixes the clock for the shared tests, otherwise the device clock
	now () {
		const fixed = this.toMinutes(appsmith.URL.queryParams.now);
		if (fixed !== null) return fixed;
		const d = new Date();
		return d.getHours() * 60 + d.getMinutes();
	},
	bookingRows () {
		return this.bookings.map(b => ({ time: this.label(b.start) + "-" + this.label(b.end), booking: b.label }));
	},
	// order: INVALID_START, INVALID_DURATION, START_IN_PAST, ENDS_AFTER_MIDNIGHT, ROOM_BLOCKED, OVERLAP, AVAILABLE
	evaluate (startText, durationText, blocked, now) {
		const fail = (reasonCode, message) => ({ available: false, reasonCode, message });
		const start = this.toMinutes(startText);
		if (start === null) return fail("INVALID_START", "Enter the start time as HH:MM, for example 14:30.");
		const d = String(durationText ?? "").trim();
		const minutes = /^\d{1,3}$/.test(d) ? Number(d) : NaN;
		if (!(minutes >= 1 && minutes <= 120)) return fail("INVALID_DURATION", "Duration must be a whole number of minutes from 1 to 120.");
		if (start <= now) return fail("START_IN_PAST", "Start time must be later than the current time (" + this.label(now) + ").");
		const end = start + minutes;
		if (end > 1440) return fail("ENDS_AFTER_MIDNIGHT", "The booking must end by 24:00 on the same day.");
		if (blocked) return fail("ROOM_BLOCKED", "Unavailable: Aurora Hall is blocked and cannot be booked.");
		const hit = [...this.bookings].sort((a, b) => a.start - b.start).find(b => start < b.end && b.start < end);
		if (hit) return fail("OVERLAP", "Unavailable: " + this.label(start) + "-" + this.label(end) + " overlaps the existing booking " + this.label(hit.start) + "-" + this.label(hit.end) + ".");
		return { available: true, reasonCode: "AVAILABLE", message: "Available: Aurora Hall is free from " + this.label(start) + " to " + this.label(end) + "." };
	},
	async check () {
		const r = this.evaluate(inStart.text, inDuration.text, swBlocked.isSwitchedOn, this.now());
		await storeValue("result", r, false);
		return r;
	}
}
