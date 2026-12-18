import { parseCourse, courseKey, type MapChoice } from "./course";
import { storage } from "./storage";
import type { Room } from "trystero";
import { Voice } from "./voice";
import type { Sound } from "./audio";
import { Match, type Action, type Rider } from "./match";
import {
	packRiders,
	restoreState,
	type Packet,
	type Player,
	type State,
	accept,
	blend,
	code,
} from "./protocol";
import { back, btn, tr, panel } from "./menu";
import { escapeText } from "./dialogs";
import type { Key } from "./locale";
export function multiplayer() {
	return panel(
		tr("party"),
		"<label>" +
			tr("nickname") +
			'<input id="name" maxlength="12" value="' +
			escapeText(
				storage.getItem("name") || "Pelican" + Math.floor(Math.random() * 999),
			).replaceAll('"', "&quot;") +
			'"></label>' +
			btn("match", tr("match"), "lightning", "yellow") +
			btn("create", tr("create"), "users-three") +
			'<div class="row"><input id="code" autocomplete="off" maxlength="6" placeholder="' +
			tr("code") +
			'">' +
			btn("join", tr("join"), "sign-in") +
			"</div>" +
			back(),
	);
}
type Hooks = {
	update: () => void;
	play: (game: Match, seat: number) => void;
	fail: (key: Key) => void;
};
export class Party {
	room?: Room;
	voice?: Voice;
	me = "";
	name = "";
	code = "";
	host = "";
	players: Player[] = [];
	game?: Match;
	closed = false;
	quick = false;
	stamp = Date.now();
	timer = 0;
	map: MapChoice = 5;
	confirmed = new Map<string, string>();
	get ready() {
		if (typeof this.map === "number") return true;
		const key = courseKey(this.map);
		return this.players.every(
			(p) => !p.id || p.id === this.me || this.confirmed.get(p.id) === key,
		);
	}
	left = 6;
	queue: State[] = [];
	lastArt: Rider["art"][] = [];
	events: State["events"] = [];
	send: (p: Packet, target?: string) => void = () => {};
	hooks: Hooks;
	pool = new Map<string, number>();
	constructor(hooks: Hooks) {
		this.hooks = hooks;
	}
	get owner() {
		return !!this.me && this.me === this.host;
	}
	async connect(mode: string, name: string, sound: Sound, invite = "") {
		this.quick = mode === "match";
		this.code = this.quick ? "lobby-v1" : mode === "create" ? code() : invite;
		this.name = name.slice(0, 12) || "Pelican";
		const { joinRoom } = await import("trystero");
		if (this.closed) return;
		const room = (this.room = joinRoom(
			{
				appId: "pelican-rider-jam-v1",
				identity: "none",
				maxReceiveBytes: 128000,
			},
			this.code,
		));
		const targets = () =>
			this.players.map((p) => p.id).filter((id) => id && id !== this.me);
		this.voice = new Voice(room, sound, targets);
		this.me = (await room.getSelf()).peerId;
		if (this.closed) return;
		const channel = room.makeAction<string>("race");
		this.send = (p, target) => {
			if (this.closed) return;
			const audience = target ?? (p.type === "join" ? undefined : targets());
			if (Array.isArray(audience) && !audience.length) return;
			void channel
				.send(JSON.stringify(p), { target: audience })
				.catch(() => {});
		};
		channel.onMessage((data, { peerId }) => {
			if (this.closed || typeof data !== "string") return;
			try {
				this.receive(peerId, JSON.parse(data));
			} catch {
				return;
			}
		});
		const hello = () =>
			this.send({ type: "join", name: this.name, stamp: this.stamp });
		room.onPeerJoin(() => {
			if (!this.game) hello();
		});
		room.onPeerLeave(({ peerId }) => this.leftRoom(peerId));
		if (mode !== "join") {
			this.players = [{ id: this.me, name: this.name }];
			this.pool.set(this.me, this.stamp);
			this.host = this.me;
		}
		hello();
		this.hooks.update();
		if (this.quick) {
			this.timer = window.setInterval(() => {
				this.left--;
				this.hooks.update();
				if (this.left <= 0) {
					clearInterval(this.timer);
					if (this.owner) this.begin();
					else this.timeout();
				}
			}, 1000);
		} else if (!this.host) this.timeout();
	}
	timeout() {
		this.timer = window.setTimeout(() => {
			if (!this.closed && (!this.host || (this.quick && !this.game)))
				this.hooks.fail("failed");
		}, 12000);
	}
	leftRoom(id: string) {
		if (this.closed) return;
		if (this.host === id) {
			this.hooks.fail("leave");
			return;
		}
		const i = this.players.findIndex((p) => p.id === id);
		if (i < 0) return;
		if (this.game) {
			this.game.keys[i].lean = 0;
			this.game.keys[i].hop = false;
			this.players[i].id = "";
			this.game.riders[i].ai = true;
			this.game.riders[i].name += " · AI";
		} else {
			this.players.splice(i, 1);
			this.confirmed.delete(id);
			if (this.owner) this.sync();
			this.hooks.update();
		}
	}
	sync() {
		this.send({ type: "seats", players: this.players, map: this.map });
	}
	receive(id: string, p: Packet) {
		if (p.type === "leave") {
			this.leftRoom(id);
			return;
		}
		if (p.type === "join") {
			if (this.players.some((o) => o.id === id)) return;
			if (this.game || this.players.length >= 4) {
				if (this.owner && !this.quick) this.send({ type: "full" }, id);
				return;
			}
			if (!this.quick && !this.owner) return;
			this.players.push({ id, name: String(p.name).slice(0, 12) });
			if (!this.quick) this.voice?.share(id);
			this.pool.set(id, p.stamp);
			if (this.quick) {
				this.players.sort(
					(a, b) =>
						this.pool.get(a.id)! - this.pool.get(b.id)! ||
						a.id.localeCompare(b.id),
				);
				this.host = this.players[0].id;
			} else this.sync();
			this.hooks.update();
			return;
		}
		if (p.type === "full" && !this.host) {
			this.hooks.fail("full");
			return;
		}
		if (this.owner) {
			const i = this.players.findIndex((o) => o.id === id);
			if (
				p.type === "ready" &&
				i > 0 &&
				typeof this.map !== "number" &&
				p.key === courseKey(this.map)
			) {
				this.confirmed.set(id, p.key);
				this.hooks.update();
			}
			if (p.type === "action" && i > 0 && accept(p.a)) this.game?.act(i, p.a);
			return;
		}
		if (this.host && id !== this.host) return;
		if (p.type === "seats" || p.type === "start") {
			if (
				!p.players.some((o) => o.id === this.me) ||
				p.players.length > 4 ||
				p.players[0].id !== id
			)
				return;
			if (
				p.players.some(
					(o) => typeof o.name !== "string" || typeof o.id !== "string",
				)
			)
				return;
			let choice: MapChoice;
			if (typeof p.map === "number") {
				if (
					!Number.isInteger(p.map) ||
					p.map < 0 ||
					p.map > (p.type === "start" ? 4 : 5)
				)
					return;
				choice = p.map;
			} else if (p.type === "seats") {
				choice = parseCourse(JSON.stringify(p.map));
				this.send({ type: "ready", key: courseKey(choice) }, id);
			} else {
				if (typeof this.map === "number" || p.map !== courseKey(this.map))
					return;
				choice = this.map;
			}
			this.host = id;
			const previous = this.players;
			this.players = p.players;
			for (const o of this.players)
				if (!previous.some((p) => p.id === o.id)) this.voice?.share(o.id);
			this.map = choice;
			if (p.type === "start") this.load(choice);
			else this.hooks.update();
		} else if (p.type === "state" && this.game && id === this.host) {
			this.queue.push(
				restoreState(p, this.queue.at(-1)?.riders ?? this.game.riders),
			);
		}
	}
	begin() {
		if (!this.owner || !this.ready) return;
		const map = this.map === 5 ? Math.floor(Math.random() * 5) : this.map;
		this.send({
			type: "start",
			map: typeof map === "number" ? map : courseKey(map),
			players: this.players,
		});
		this.load(map);
	}
	load(map: MapChoice) {
		this.queue = [];
		this.lastArt = [];
		this.events = [];
		const game = (this.game = new Match(map));
		for (const [i, p] of this.players.entries()) {
			if (!p.id) continue;
			game.riders[i].ai = false;
			game.riders[i].name = p.name;
		}
		game.track.changes = [];
		this.hooks.play(
			game,
			this.players.findIndex((p) => p.id === this.me),
		);
		const fx = game.effect;
		if (this.owner)
			game.effect = (i, e) => {
				fx(i, e);
				this.events.push([i, e]);
			};
	}
	step() {
		const g = this.game;
		if (!g || g.phase === "result") return;
		if (this.owner) {
			g.step();
			if (
				Math.floor((g.tick * 25) / 60) !==
					Math.floor(((g.tick - 1) * 25) / 60) ||
				g.tick === 8100
			) {
				this.send({
					type: "state",
					tick: g.tick,
					riders: packRiders(g.riders, this.lastArt),
					changes: g.track.changes.splice(0),
					events: this.events.splice(0),
				});
			}
			return;
		}
		const q = this.queue,
			latest = q.at(-1);
		if (!latest) return;
		const end = latest.tick === 8100;
		const target = end
			? 8100
			: Math.min(latest.tick, Math.max(g.tick + 1, latest.tick - 6));
		while (q.length && q[0].tick <= target) {
			const s = q.shift()!;
			for (const item of s.changes) g.track.change(item, false);
			g.riders = s.riders;
			g.tick = s.tick;
			for (const [i, e] of s.events) g.effect(i, e);
		}
		if (q.length && g.tick < target) {
			const a = q[0];
			g.riders = g.riders.map((r, i) =>
				blend(r, a.riders[i], (target - g.tick) / (a.tick - g.tick)),
			);
			g.tick = target;
		}
	}
	act(a: Action) {
		if (this.owner) this.game?.act(0, a);
		else if (this.host) this.send({ type: "action", a }, this.host);
	}
	close() {
		clearInterval(this.timer);
		this.send({ type: "leave" });
		this.closed = true;
		this.voice?.close();
		void this.room?.leave();
	}
}
