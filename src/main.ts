import { keyboard } from "./keyboard";
import { storage } from "./storage";
import { init, player, submit, inviteLink } from "./platform";
import { Replay } from "./replay";

import { screen } from "./screen";
import { pointer } from "./pointer";
import { Party } from "./party";

import "./style.css";
import { Match, score, type Action } from "./match";
import { View } from "./view";
import { Cover } from "./cover";
import { paper, sheet, setIcon } from "./paper";
import { colors } from "./bird";

import { Sound, prefs } from "./audio";
import { main, tr, choose, zh, language } from "./menu";

const replay = new Replay();
let party: Party | undefined;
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
let notice = 0;

setIcon();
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
	if (party) party.act(a);
	else m?.act(seat, a);
}
function play(game: Match) {
	m = game;
	replay.clear();
	if (prefs.auto) record();
	view = new View(seat);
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
function record() {
	try {
		replay.toggle(canvas, sound, () => {
			if (m?.phase === "result") ui();
		});
	} catch {
		notify(choose("Recording unavailable", "录像不可用"));
	}
}
function exit() {
	replay.clear();
	party?.close();
	party = undefined;
	m = undefined;
	seat = 0;
	cover.reset();
	ui("");
}
function ui(next = dialog) {
	dialog = next;
	document.documentElement.lang = zh ? "zh" : "en";
	if (dialog) {
		input.stop();
		keys.clear();
		act({ type: "ride", lean: 0, hop: false });
	}
	screen(next, m, seat, party, map, diff, eraser, act, replay);
	updateFollow();
}
main.oninput = (e) => {
	const el = e.target as HTMLInputElement;
	const k = el.id;
	if (k === "online-map" && party?.owner) {
		party.map = +el.value;
		party.sync();
	}
	if (k === "map") map = +el.value;
	if (k === "diff") diff = +el.value;
	if (k === "music" || k === "sound" || k === "volume" || k === "voice")
		prefs[k] = +el.value;
	if (k === "include" || k === "auto") prefs[k] = el.checked;
	if (k === "include" && party?.voice) {
		party.voice.include = el.checked;
		party.voice.route("self");
	}
	sound.update();
};
window.addEventListener("pointerdown", () => sound.init());
function connect(mode: string, invite?: string) {
	const name =
		player() ||
		document.querySelector<HTMLInputElement>("#name")?.value ||
		"Pelican";
	const code =
		invite ??
		document
			.querySelector<HTMLInputElement>("#code")
			?.value.toUpperCase()
			.trim() ??
		"";
	if (mode === "join" && !/^[A-Z2-9]{6}$/.test(code)) {
		notify(tr("code"));
		return;
	}
	storage.setItem("name", name);
	const room: Party = (party = new Party({
		play(game, id) {
			seat = id;
			play(game);
		},
		update() {
			if (!m && party === room) ui("lobby");
		},
		fail(key) {
			if (party === room) {
				exit();
				notify(tr(key));
			}
		},
	}));
	ui("lobby");
	void room
		.connect(mode, name, sound, code)
		.catch(() => room.hooks.fail("failed"));
}
main.onclick = async (e) => {
	const button = (e.target as HTMLElement).closest("button");
	if (button?.dataset.follow) {
		follow(Number(button.dataset.follow));
		return;
	}
	const key = button?.dataset.id;
	if (!key) return;
	sound.tone(420, 640, 0.1);
	const voice = party?.voice;
	if (key.startsWith("silent") && party) {
		voice?.toggleMute(party.players[Number(key.at(-1))].id);
		ui();
		return;
	}
	switch (key) {
		case "rec":
			record();
			break;
		case "download":
			replay.download();
			return;
		case "create":
		case "match":
		case "join":
			connect(key);
			return;
		case "begin":
			party?.begin();
			return;
		case "copy":
			if (party && (!navigator.clipboard || location.protocol === "file:")) {
				notify(party.code);
				return;
			}
			if (party)
				await navigator.clipboard.writeText(inviteLink(party.code)).then(
					() => notify(choose("Copied!", "已复制")),
					() => notify(party!.code),
				);
			return;
		case "mic":
			if (voice) {
				if (voice.stream) voice.stop();
				else
					try {
						voice.include = prefs.include;
						await voice.enable();
					} catch {
						notify(tr("novoice"));
						return;
					}
			}
			break;
		case "mode":
			if (voice) {
				voice.open = !voice.open;
				voice.talk(false);
			}
			break;
		case "solo":
		case "again":
			if (party) {
				if (party.owner) party.begin();
				else notify(tr("waiting"));
				return;
			}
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
			if (party && !m) {
				ui("lobby");
				return;
			}
			ui("");
			return;
		default:
			ui(key);
			return;
	}
	ui();
};

function follow(id: number) {
	input.stop();
	view.follow(id);
	updateFollow();
}
function updateFollow() {
	for (const el of main.querySelectorAll<HTMLButtonElement>("[data-follow]")) {
		el.setAttribute(
			"aria-pressed",
			String(Number(el.dataset.follow) === view.target),
		);
	}
}
const keys = keyboard(
	act,
	(key) => {
		if (key === "Escape") {
			if (party && !m && dialog === "lobby") exit();
			else ui(dialog ? (party && !m ? "lobby" : "") : "settings");
		} else if (/^Digit[1-4]$/.test(key)) follow(Number(key.slice(-1)) - 1);
		else if (key === "F9") {
			record();
			ui();
		} else if (key === "KeyQ" || key === "KeyE") {
			eraser = key === "KeyE";
			ui();
		} else if (key === "KeyR") {
			act({ type: "restart", start: false });
			ui();
		}
	},
	() => !!m && !dialog && m.phase !== "result",
	(on) => party?.voice?.talk(on),
	() => input.stop(),
);
const input = pointer(
	canvas,
	cover,
	sound,
	act,
	ui,
	() => m,
	() => view,
	() => dialog,
	() => seat,
	() => eraser,
	() => scale,
);
let lastTarget: number | null = null;
function frame(t: number) {
	const running = !!party || (!mutedByHost && (!dialog || dialog === "sketch"));
	const phase = m?.phase,
		wasDown = !!m?.riders[seat].down;
	replay.update(t - last, notify);
	carry = Math.min(carry + t - last, 50);
	last = t;
	while (carry >= 1000 / 60) {
		if (running) {
			if (m) {
				if (party) party.step();
				else m.step();
				if (!party) m.track.changes.length = 0;
			} else cover.step();
		}
		carry -= 1000 / 60;
	}
	if (m && (phase !== m.phase || !!m.riders[seat].down !== wasDown)) {
		input.stop();
		if (m.phase === "result") {
			if (replay.active) record();
			void submit(!!party, score(m.riders[seat]), notify);
		}
		ui("");
	}
	view.freeze = !running;
	input.update();
	if (view.target !== lastTarget) {
		updateFollow();
		lastTarget = view.target;
	}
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
		view.speaking.clear();
		party?.players.forEach((p, i) => {
			if (party?.voice?.active(i === seat ? "self" : p.id))
				view.speaking.add(i);
		});
		view.render(c, m, seat, t);
		input.draw(c);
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
const invite = new URLSearchParams(location.search).get("join");
if (invite) connect("join", invite);
void init(
	(p) => {
		mutedByHost = p;
	},
	(p) => {
		sound.hostMute = p;
		sound.update();
	},
	(code) => {
		if (!party && !m) connect("join", code);
	},
);
requestAnimationFrame(frame);
