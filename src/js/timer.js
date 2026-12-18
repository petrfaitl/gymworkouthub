export const BASE_PRESETS = [
	{ id: "30s", label: "30 s", seconds: 30 },
	{ id: "45s", label: "45 s", seconds: 45 },
	{ id: "1m", label: "1 min", seconds: 60 },
	{ id: "2m", label: "2 min", seconds: 120 },
	{ id: "5m", label: "5 min", seconds: 300 },
];

export function presetList(workoutMinutes) {
	const list = [...BASE_PRESETS];
	const minutes = Number(workoutMinutes);
	if (Number.isFinite(minutes) && minutes > 0) {
		list.push({
			id: "workout",
			label: `Workout (${minutes} min)`,
			seconds: Math.round(minutes * 60),
		});
	}
	return list;
}

const pad = (n) => String(n).padStart(2, "0");

export function format(ms) {
	const total = Math.max(0, Math.ceil(ms / 1000));
	const hours = Math.floor(total / 3600);
	const minutes = Math.floor((total % 3600) / 60);
	const seconds = total % 60;
	return hours > 0
		? `${hours}:${pad(minutes)}:${pad(seconds)}`
		: `${minutes}:${pad(seconds)}`;
}

export function remaining(endAt, now) {
	return Math.max(0, endAt - now);
}

export class Countdown {
	constructor({ now = Date.now, onFinish = () => {} } = {}) {
		this.now = now;
		this.onFinish = onFinish;
		this.state = "idle";
		this.durationMs = 0;
		this.remainingMs = 0;
		this.endAt = 0;
	}

	select(seconds) {
		this.durationMs = Math.max(0, seconds) * 1000;
		this.remainingMs = this.durationMs;
		this.endAt = 0;
		this.state = "idle";
	}

	start() {
		if (this.durationMs <= 0) return false;
		if (this.state === "running") return true;
		if (this.state !== "paused") this.remainingMs = this.durationMs;
		this.endAt = this.now() + this.remainingMs;
		this.state = "running";
		return true;
	}

	pause() {
		if (this.state !== "running") return;
		this.remainingMs = remaining(this.endAt, this.now());
		this.endAt = 0;
		this.state = "paused";
	}

	resume() {
		if (this.state !== "paused") return;
		this.endAt = this.now() + this.remainingMs;
		this.state = "running";
	}

	reset() {
		this.remainingMs = this.durationMs;
		this.endAt = 0;
		this.state = "idle";
	}

	remaining() {
		return this.state === "running"
			? remaining(this.endAt, this.now())
			: this.remainingMs;
	}

	tick() {
		if (this.state !== "running" || this.remaining() > 0) return false;
		this.state = "finished";
		this.remainingMs = 0;
		this.endAt = 0;
		this.onFinish();
		return true;
	}
}
