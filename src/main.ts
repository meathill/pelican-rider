import { settings, results, resultArt } from "./dialogs";
import "./style.css";
import { Match, type Action, type Effect } from "./match";
import { View } from "./view";
import { Cover } from "./cover";
import { paper, sheet, label } from "./paper";
import { ink, colors, poly, oval, bird, gold } from "./bird";
import { clamp, distance, type Point } from "./track";
import { Sound, prefs } from "./audio";
import {
	main,
	menu,
	panel,
	top,
	back,
	tr,
	choose,
	zh,
	language,
	btn,
	tool,
	help,
	mapPanel,
} from "./menu";
import { sketch } from "./controls";
const canvas = document.querySelector("canvas")!,
	c = canvas.getContext("2d")!;
const cover = new Cover(),
	sound = new Sound();
let view = new View(),
	m: Match | undefined,
	seat = 0,
	map = 0,
	diff = 1,
	dialog = "",
	eraser = false,
	mutedByHost = false;
let last = 0,
	carry = 0,
	scale = 1,
	dpr = 1;
let stroke: Point[] = [],
	cursor: Point = [0, 0],
	down: Point | undefined,
	drag = false,
	erase = false;
let notice = 0;
const keys = new Set<string>();
const favicon = document.createElement("canvas");
favicon.width = favicon.height = 64;
const fc = favicon.getContext("2d")!;
fc.translate(15, 80);
fc.scale(0.5, 0.5);
bird(fc, 0, 1, 1, [], 0, 0, true);
const link = document.createElement("link");
link.rel = "icon";
link.href = favicon.toDataURL();
document.head.append(link);
function resize() {
	scale = Math.min(innerWidth / 1440, innerHeight / 880);
	dpr = Math.min(devicePixelRatio, 2);
	main.style.setProperty("--scale", String(scale));
	canvas.width = innerWidth * dpr;
	canvas.height = innerHeight * dpr;
	paper(innerWidth, innerHeight, dpr);
}
window.onresize = resize;
resize();
function notify(message: string) {
	const n =
		document.querySelector(".note") ??
		main.appendChild(document.createElement("div"));
	n.className = "note";
	n.textContent = message;
	clearTimeout(notice);
	notice = window.setTimeout(() => n.remove(), 2300);
}
function act(a: Action) {
	m?.act(seat, a);
}
function play(game: Match) {
	m = game;
	view = new View();
	eraser = false;
	keys.clear();
	game.effect = (i, e) => {
		if (i >= 0) view.add(game.riders[i], e);
		if (i === seat || i < 0) sound.effect(e);
	};
	ui("");
}
function start() {
	play(
		new Match(
			map === 5 ? Math.floor(Math.random() * 5) : map,
			diff,
			Math.random() * 2 ** 31,
		),
	);
}
function exit() {
	m = undefined;
	seat = 0;
	cover.reset();
	ui("");
}
function ui(next = dialog) {
	dialog = next;
	document.documentElement.lang = zh ? "zh" : "en";
	if (dialog) {
		stop();
		keys.clear();
		act({ type: "ride", lean: 0, hop: false });
	}
	const r = m?.riders[seat];
	let html = top(prefs.mute);
	if (!m) html += menu(map, diff);
	else if (m.phase === "result") html += results(m);
	else {
		html +=
			'<div class="row tools">' +
			btn("draw", tr("draw"), "pencil-simple", eraser ? "" : "yellow") +
			btn("erase", tr("erase"), "eraser", eraser ? "yellow" : "") +
			"</div>";
		if (r?.down && !dialog)
			html +=
				'<section class="box crash"><h2>' +
				tr(r.off ? "fall" : "crash") +
				"</h2><p>#" +
				(m.order().indexOf(r) + 1) +
				" · " +
				r.best.toFixed(1) +
				' m</p><div class="row">' +
				btn("here", "R · " + tr("here"), "", "yellow") +
				btn("restart", tr("restart"), "flag") +
				"</div></section>";
	}
	if (next === "settings") html += settings(m);
	if (next === "help") html += help();
	if (next === "maps") html += mapPanel(map, diff);
	if (next === "sketch" && r)
		html += panel(
			tr("sketch"),
			'<canvas id="art" width="440" height="320"></canvas><div class="row"><button class="small" data-color="red"></button><button class="small" data-color="black"></button><button id="clear">' +
				tr("clear") +
				"</button>" +
				btn("back", tr("done"), "check", "yellow") +
				"</div>",
		);
	if (next === "party" || next === "board") html += panel(tr(next), back());
	main.innerHTML = html;
	if (m?.phase === "result") resultArt(m, seat);
	if (next === "sketch" && r) sketch(seat, r.art, act);
}
main.oninput = (e) => {
	const el = e.target as HTMLInputElement;
	const k = el.id;
	if (k === "map") map = +el.value;
	if (k === "diff") diff = +el.value;
	if (k === "music" || k === "sound" || k === "volume" || k === "voice")
		prefs[k] = +el.value;
	if (k === "include" || k === "auto") prefs[k] = el.checked;
	sound.update();
};
window.addEventListener("pointerdown", () => sound.init());
main.onclick = (e) => {
	const key = (e.target as HTMLElement).closest("button")?.dataset.id;
	if (!key) return;
	sound.tone(420, 640, 0.1);
	switch (key) {
		case "solo":
		case "again":
			start();
			return;
		case "home":
			exit();
			return;
		case "lang":
			language();
			break;
		case "mute":
			prefs.mute = !prefs.mute;
			sound.update();
			break;
		case "draw":
		case "erase":
			eraser = key === "erase";
			break;
		case "here":
		case "restart":
			act({ type: "restart", start: key === "restart" });
			break;
		case "back":
			ui("");
			return;
		default:
			ui(key);
			return;
	}
	ui();
};
function ride(hop = false) {
	act({
		type: "ride",
		lean:
			Number(keys.has("KeyA") || keys.has("ArrowLeft")) -
			Number(keys.has("KeyD") || keys.has("ArrowRight")),
		hop,
	});
}
window.onkeydown = (e) => {
	if (e.target instanceof HTMLInputElement) return;
	if (e.code === "Escape" && !e.repeat) ui(dialog ? "" : "settings");
	if (!m || dialog || m.phase === "result") return;
	if (e.code === "Space") e.preventDefault();
	if (e.repeat) return;
	if (e.code === "KeyE") {
		eraser = !eraser;
		ui();
	}
	if (e.code === "KeyR") {
		act({ type: "restart", start: false });
		ui();
	}
	keys.add(e.code);
	ride(e.code === "Space");
};
window.onkeyup = (e) => {
	keys.delete(e.code);
	ride();
};
window.onblur = () => {
	stop();
	keys.clear();
	ride();
};
function pos(e: PointerEvent): Point {
	return [
		(e.clientX - innerWidth / 2) / scale + 720,
		(e.clientY - innerHeight / 2) / scale + 440,
	];
}
function point(): Point {
	return m ? view.world(...cursor) : cover.point(...cursor);
}
canvas.oncontextmenu = (e) => e.preventDefault();
canvas.onwheel = (e) => {
	if (m && !down) {
		e.preventDefault();
		view.zoom = clamp(view.zoom * Math.exp(-e.deltaY * 0.001), 0.6, 1.6);
	}
};
canvas.onpointerdown = (e) => {
	if (dialog || m?.phase === "result") return;
	canvas.setPointerCapture(e.pointerId);
	cursor = pos(e);
	down = cursor;
	erase = e.button === 2 || (eraser && !!m);
	const p = point(),
		r = m?.riders[seat];
	drag = !!(
		m?.phase === "prep" &&
		r &&
		!erase &&
		distance([r.x, r.y + 0.4], p) < 1.42
	);
	if (drag) return;
	stroke = [p];
	if (erase) rub(p, p);
};
function rub(a: Point, b: Point) {
	if (m) act({ type: "erase", a, b });
	else cover.track.erase(0, a, b, Infinity);
}
canvas.onpointermove = (e) => {
	cursor = pos(e);
	if (!down) return;
	const p = point();
	if (drag) {
		if (distance(down, cursor) > 5) act({ type: "place", p });
		return;
	}
	const a = stroke.at(-1)!;
	if (distance(a, p) < 0.15) return;
	if (erase) {
		rub(a, p);
		stroke = [p];
	} else stroke.push(p);
	if (stroke.length >= 5) flush();
	sound.noise(0.04, erase ? 0.09 : 0.04);
};
function flush() {
	if (stroke.length < 2) return;
	if (m) act({ type: "draw", points: stroke });
	else cover.track.draw(0, stroke);
	stroke = [stroke.at(-1)!];
}
function stop() {
	flush();
	stroke = [];
	drag = false;
	down = undefined;
}
canvas.onpointerup = (e) => {
	const edit = drag && down && distance(down, pos(e)) < 6;
	stop();
	if (edit) ui("sketch");
};
canvas.onlostpointercapture = stop;
function frame(t: number) {
	const running = !mutedByHost && (!dialog || dialog === "sketch");
	const phase = m?.phase,
		wasDown = !!m?.riders[seat].down;
	carry = Math.min(carry + t - last, 50);
	last = t;
	while (carry >= 1000 / 60) {
		if (running) {
			if (m) {
				m.step();
				m.track.changes.length = 0;
			} else cover.step();
		}
		carry -= 1000 / 60;
	}
	if (m && (phase !== m.phase || !!m.riders[seat].down !== wasDown)) {
		stop();
		ui("");
	}
	if (stroke.length > 1) flush();
	if (running) sound.play(!!m && m.time < 15, m?.riders[seat].vx ?? 0);
	c.resetTransform();
	c.drawImage(sheet, 0, 0);
	c.setTransform(
		dpr * scale,
		0,
		0,
		dpr * scale,
		dpr * (innerWidth / 2 - 720 * scale),
		dpr * (innerHeight / 2 - 440 * scale),
	);
	c.save();
	if (m) {
		view.w = innerWidth / scale;
		view.h = innerHeight / scale;
		view.render(c, m, seat, t);
		if (eraser || (down && erase))
			oval(c, ...cursor, view.scale * 0.5, view.scale * 0.5, "#ffffff88", 2);
		if (stroke.length)
			poly(
				c,
				stroke.map(([x, y]) => [view.sx(x), view.sy(y)]),
				colors[seat],
				4,
			);
		if (m.phase === "result")
			for (let i = 0; i < 80; i++) {
				c.fillStyle = colors[i % 4];
				c.fillRect((i * 137) % 1440, (i * 51 + t * 0.1) % 900, 8, 15);
			}
	} else cover.render(c, t * 0.001, zh);
	c.restore();
	requestAnimationFrame(frame);
}
ui();
requestAnimationFrame(frame);
