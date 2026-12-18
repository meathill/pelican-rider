import { editMap } from "./editor";
import { type MapChoice } from "./course";
import { stage, notify, renderStage } from "./stage";
import { pickMap } from "./map-picker";
import { Sketch } from "./controls";
import { keyboard } from "./keyboard";
import { storage } from "./storage";
import { init, player, submitResult, inviteLink } from "./platform";
import { Replay } from "./replay";

import { screen } from "./screen";
import { pointer } from "./pointer";
import { Party } from "./party";

import "./style.css";
import { Match, type Action } from "./match";
import { View } from "./view";
import { Cover } from "./cover";

import { Sound, prefs } from "./audio";
import { main, tr, choose, zh, language } from "./menu";

let sketch = new Sketch();
const replay = new Replay();
let party: Party | undefined;
const { canvas } = stage;
const cover = new Cover(),
	sound = new Sound();
let view = new View(),
	m: Match | undefined,
	seat = 0,
	map: MapChoice = 0,
	diff = 1,
	dialog = "",
	eraser = false,
	mutedByHost = false;
let last = 0,
	carry = 0;
function act(a: Action) {
	if (party) party.act(a);
	else m?.act(seat, a);
}
let resumeEditor: (() => void) | undefined;
function play(game: Match) {
	m = game;
	replay.clear();
	if (prefs.auto && !resumeEditor) record();
	view = new View(seat);
	sketch = new Sketch();
	if (sketch.art.length) act({ type: "sketch", art: sketch.art });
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
	input.stop();
	const resume = resumeEditor;
	resumeEditor = undefined;
	replay.clear();
	party?.close();
	party = undefined;
	m = undefined;
	seat = 0;
	cover.reset();
	ui("");
	resume?.();
}
function ui(next = dialog) {
	dialog = next;
	document.documentElement.lang = zh ? "zh" : "en";
	if (dialog) {
		input.stop();
		keys.clear();
		act({ type: "ride", lean: 0, hop: false });
	}
	sketch.finish?.();
	screen(next, m, seat, party, map, diff, eraser, act, replay, sketch);
	updateFollow();
}
main.oninput = (e) => {
	const el = e.target as HTMLInputElement;
	const k = el.id;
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
		storage.getItem("name") ||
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
		case "editor":
			editMap(
				map,
				(course, back) => {
					resumeEditor = back;
					const game = new Match(course);
					game.riders.length = 1;
					game.riders[0].art = sketch.art;
					game.tick = 899;
					game.step();
					play(game);
				},
				(course) => {
					map = course;
					ui();
				},
			);
			return;
		case "maps": {
			const room = party;
			pickMap(room?.map ?? map, room ? undefined : diff, (selected, level) => {
				if (room?.owner) {
					room.confirmed.clear();
					room.map = selected;
					room.sync();
				} else {
					map = selected;
					diff = level;
				}
				ui();
				main.querySelector<HTMLButtonElement>("[data-id=maps]")?.focus();
			});
			return;
		}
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
	if (!m?.riders[id]) return;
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
			if (resumeEditor || (party && !m && dialog === "lobby")) exit();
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
	() => m,
	() => view,
	() => dialog,
	() => seat,
	() => eraser,
	() => stage.scale,
);
let lastTarget: number | null = null;
function frame(t: number) {
	const running = !!party || (!mutedByHost && !dialog);
	const phase = m?.phase,
		wasDown = !!m?.riders[seat].down;
	replay.update(t - last, notify);
	carry = Math.min(carry + t - last, 50);
	last = t;
	while (carry >= 1000 / 60) {
		if (running) {
			if (m) {
				if (m.tick === 899) sketch.finish?.();
				if (party) party.step();
				else m.step();
				if (!party) m.track.changes.length = 0;
			} else if (!document.querySelector("dialog[open]")) cover.step();
		}
		carry -= 1000 / 60;
	}
	if (m && (phase !== m.phase || !!m.riders[seat].down !== wasDown)) {
		input.stop();
		if (m.phase === "result") {
			if (resumeEditor) {
				exit();
				requestAnimationFrame(frame);
				return;
			}
			if (replay.active) record();
			void submitResult(m, seat, !!party, (message) =>
				window.setTimeout(() => notify(message), 0),
			);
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
	renderStage(m, view, seat, t, party, input.draw, cover, zh);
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
