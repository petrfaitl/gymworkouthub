import { clearDone, loadDone, saveDone } from "./storage.js";
import { progressInfo } from "./progress.js";
import { Countdown, format } from "./timer.js";

const slug = document.body.dataset.slug;
const bar = document.querySelector("[data-session-bar]");
const cards = [...document.querySelectorAll("[data-exercise-card]")];
const live = document.querySelector("[data-live]");
const baseTitle = document.title;

const announce = (message) => {
	if (!live) return;
	live.textContent = "";
	window.setTimeout(() => {
		live.textContent = message;
	}, 50);
};

const boxOf = (card) => card.querySelector('input[type="checkbox"]');

/* ---------- Tick boxes and progress ---------- */

function applyDone(ids) {
	const done = new Set(ids);
	cards.forEach((card) => {
		const isDone = done.has(card.id);
		boxOf(card).checked = isDone;
		card.dataset.done = String(isDone);
	});
}

function currentDone() {
	return cards.filter((card) => boxOf(card).checked).map((card) => card.id);
}

function renderProgress() {
	const info = progressInfo(currentDone().length, cards.length);
	const text = bar.querySelector("[data-progress-text]");
	const fill = bar.querySelector("[data-progress-bar]");
	const track = bar.querySelector("[data-progress-track]");
	const complete = bar.querySelector("[data-complete]");
	text.textContent = info.text;
	fill.style.width = `${info.percent}%`;
	track.setAttribute("aria-valuenow", String(info.done));
	track.setAttribute("aria-valuemax", String(info.total));
	complete.hidden = !info.complete;
	return info;
}

function initTicks() {
	applyDone(loadDone(slug));
	renderProgress();
	cards.forEach((card) => {
		boxOf(card).addEventListener("change", () => {
			card.dataset.done = String(boxOf(card).checked);
			saveDone(slug, currentDone());
			const info = renderProgress();
			if (info.complete) announce("All exercises done. Great work.");
		});
	});
	bar.querySelector("[data-reset]").addEventListener("click", () => {
		if (!window.confirm("Clear all ticks for this workout?")) return;
		clearDone(slug);
		applyDone([]);
		renderProgress();
		announce("Ticks cleared.");
	});
	window.addEventListener("pageshow", (event) => {
		if (event.persisted) {
			applyDone(loadDone(slug));
			renderProgress();
		}
	});
}

/* ---------- Countdown timer ---------- */

let audioContext = null;

function unlockAudio() {
	try {
		const Ctx = window.AudioContext || window.webkitAudioContext;
		if (!Ctx) return;
		if (!audioContext) audioContext = new Ctx();
		if (audioContext.state === "suspended") audioContext.resume();
	} catch {
		audioContext = null;
	}
}

function beep() {
	if (!audioContext) return;
	try {
		[0, 1.35].forEach((delay) => {
			const osc = audioContext.createOscillator();
			const gain = audioContext.createGain();
			const t = audioContext.currentTime + delay;
			osc.frequency.value = 880;
			osc.connect(gain);
			gain.connect(audioContext.destination);
			gain.gain.setValueAtTime(0.0001, t);
			gain.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
			gain.gain.setValueAtTime(0.25, t + 0.9);
			gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.0);
			osc.start(t);
			osc.stop(t + 1.0);
		});
	} catch {
		/* sound is optional */
	}
}

function initTimer() {
	const panel = bar.querySelector("[data-timer-panel]");
	const toggle = bar.querySelector("[data-timer-toggle]");
	const chip = bar.querySelector("[data-timer-display]");
	const readout = bar.querySelector("[data-timer-readout]");
	const main = bar.querySelector("[data-timer-main]");
	const resetButton = bar.querySelector("[data-timer-reset]");
	const presets = [...bar.querySelectorAll("[data-preset-seconds]")];
	let selected = null;
	let interval = null;

	const countdown = new Countdown({
		onFinish: () => {
			bar.dataset.finished = "true";
			if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
			beep();
			announce("Time is up.");
		},
	});

	function render() {
		const { state } = countdown;
		const ms = countdown.remaining();
		const time = format(ms);
		readout.textContent = selected === null ? "0:00" : time;
		readout.dataset.state = state;
		chip.textContent =
			state === "finished"
				? "Time!"
				: state === "idle" && selected === null
					? "Timer"
					: time;
		main.textContent = {
			idle: "Start",
			running: "Pause",
			paused: "Resume",
			finished: "Restart",
		}[state];
		main.disabled = selected === null;
		resetButton.disabled =
			selected === null ||
			(state === "idle" && ms === countdown.durationMs);
		presets.forEach((button) => {
			button.setAttribute(
				"aria-pressed",
				String(Number(button.dataset.presetSeconds) === selected),
			);
		});
		document.title =
			state === "running" || state === "paused"
				? `${time} | ${baseTitle}`
				: baseTitle;
		if (state !== "finished") delete bar.dataset.finished;
	}

	function loop() {
		if (countdown.state === "running" && interval === null) {
			interval = window.setInterval(() => {
				countdown.tick();
				render();
				if (countdown.state !== "running") stopLoop();
			}, 250);
		}
	}

	function stopLoop() {
		if (interval !== null) {
			window.clearInterval(interval);
			interval = null;
		}
	}

	toggle.addEventListener("click", () => {
		const open = panel.hidden;
		panel.hidden = !open;
		toggle.setAttribute("aria-expanded", String(open));
	});

	presets.forEach((button) => {
		button.addEventListener("click", () => {
			unlockAudio();
			selected = Number(button.dataset.presetSeconds);
			countdown.select(selected);
			countdown.start();
			announce(`Timer started: ${button.textContent.trim()}.`);
			loop();
			render();
		});
	});

	main.addEventListener("click", () => {
		unlockAudio();
		if (countdown.state === "running") {
			countdown.pause();
			announce("Timer paused.");
		} else if (countdown.state === "paused") {
			countdown.resume();
			announce("Timer resumed.");
		} else {
			countdown.start();
			announce("Timer started.");
		}
		loop();
		render();
		if (countdown.state !== "running") stopLoop();
	});

	resetButton.addEventListener("click", () => {
		countdown.reset();
		stopLoop();
		render();
		announce("Timer reset.");
	});

	document.addEventListener("visibilitychange", () => {
		if (document.visibilityState === "visible") {
			countdown.tick();
			render();
			if (countdown.state !== "running") stopLoop();
		}
	});

	render();
}

/* ---------- Keep awake ---------- */

function initWakeLock() {
	const toggle = bar.querySelector("[data-wake-toggle]");
	if (!toggle || !("wakeLock" in navigator)) return;
	toggle.hidden = false;
	let wanted = false;
	let lock = null;

	const render = () => toggle.setAttribute("aria-checked", String(wanted));

	async function acquire() {
		try {
			lock = await navigator.wakeLock.request("screen");
			lock.addEventListener("release", () => {
				lock = null;
			});
			return true;
		} catch {
			lock = null;
			return false;
		}
	}

	toggle.addEventListener("click", async () => {
		if (wanted) {
			wanted = false;
			if (lock) await lock.release().catch(() => {});
			lock = null;
			render();
			announce("Keep awake is off.");
			return;
		}
		wanted = true;
		render();
		const ok = await acquire();
		if (ok) {
			announce("Keep awake is on. The screen will stay on.");
		} else {
			wanted = false;
			render();
			announce("Keep awake is not available right now.");
		}
	});

	document.addEventListener("visibilitychange", () => {
		if (document.visibilityState === "visible" && wanted && !lock)
			acquire();
	});
	render();
}

if (bar && slug) {
	bar.hidden = false;
	initTicks();
	initTimer();
	initWakeLock();
}
