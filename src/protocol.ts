import type { MapChoice } from "./course";
import { isDoodle } from "./doodle";
import type { Action, Effect, Rider } from "./match";
import type { Point, Line } from "./track";
import { distance } from "./track";
import { wrap } from "./bike";
export type Player = { id: string; name: string };
export type State = {
	type: "state";
	tick: number;
	riders: Rider[];
	changes: (Line | number)[];
	events: [number, Effect][];
};
// 涂鸦只在变化时随可靠有序的状态包发送，避免每秒重复发送 25 份完整笔画。
type WireState = Omit<State, "riders"> & {
	riders: (Omit<Rider, "art"> & { art?: Rider["art"] })[];
};
export function packRiders(riders: Rider[], last: Rider["art"][]) {
	return riders.map((r) => {
		if (last[r.id] === r.art) return { ...r, art: undefined };
		last[r.id] = r.art;
		return r;
	});
}
export function restoreState(packet: WireState, previous: Rider[]): State {
	return {
		...packet,
		riders: packet.riders.map((r, i) => ({
			...r,
			art: r.art ?? previous[i].art,
		})),
	};
}
export type Packet =
	| WireState
	| { type: "join"; name: string; stamp: number }
	| { type: "seats"; players: Player[]; map: MapChoice }
	| { type: "ready"; key: string }
	| { type: "start"; map: number | string; players: Player[] }
	| { type: "action"; a: Action }
	| { type: "full" }
	| { type: "leave" };
const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function code() {
	return Array.from(
		crypto.getRandomValues(new Uint8Array(6)),
		(v) => letters[v % letters.length],
	).join("");
}
function point(v: unknown): v is Point {
	return (
		Array.isArray(v) &&
		v.length === 2 &&
		v.every((n) => Number.isFinite(n) && Math.abs(n) < 10000)
	);
}
export function accept(a: Action) {
	if (!a || typeof a !== "object") return false;
	switch (a.type) {
		case "draw":
			return (
				Array.isArray(a.points) &&
				a.points.length >= 2 &&
				a.points.length <= 64 &&
				a.points.every(
					(p, i) => point(p) && (!i || distance(p, a.points[i - 1]) < 130),
				)
			);
		case "place":
			return point(a.p);
		case "ride":
			return [-1, 0, 1].includes(a.lean) && typeof a.hop === "boolean";
		case "restart":
			return typeof a.start === "boolean";
		case "erase":
			return point(a.a) && point(a.b) && distance(a.a, a.b) < 130;
		case "sketch":
			return isDoodle(a.art);
	}
}
export function blend(a: Rider, b: Rider, t: number) {
	if (!!a.down !== !!b.down || Math.abs(b.x - a.x) > 8) return b;
	return {
		...b,
		x: a.x + (b.x - a.x) * t,
		y: a.y + (b.y - a.y) * t,
		angle: a.angle + wrap(b.angle - a.angle) * t,
		spin: a.spin + (b.spin - a.spin) * t,
	};
}
