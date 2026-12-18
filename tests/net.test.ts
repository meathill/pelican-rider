import { expect, it } from "vitest";
import { accept, blend, code } from "../src/protocol";
import { Match } from "../src/match";
it("网络输入边界", () => {
	expect(code()).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
	expect(
		accept({
			type: "draw",
			points: [
				[0, 0],
				[3, 3],
			],
		}),
	).toBe(true);
	expect(accept({ type: "erase", a: [0, 0], b: [1e8, 0] })).toBe(false);
	expect(accept({ type: "draw", points: JSON.parse("[null]") })).toBe(false);
});
it("角度插值和重生跳变", () => {
	const a = new Match(0).riders[0],
		b = { ...a, x: 5, angle: -3 };
	a.angle = 3;
	expect(blend(a, b, 0.5).angle).toBeCloseTo(Math.PI);
	a.down = 5;
	expect(blend(a, b, 0.5).x).toBe(b.x);
});
it("三帧里程之间保留轨道变更", () => {
	const host = new Match(0),
		client = new Match(0);
	host.track.changes = [];
	host.act(0, {
		type: "draw",
		points: [
			[3, 7],
			[4, 8],
		],
	});
	for (let i = 0; i < 3; i++) host.step();
	for (const c of host.track.changes.splice(0)) client.track.change(c, false);
	expect(client.track.lines).toEqual(host.track.lines);
});
it("未改动的涂鸦不重复传输，清空仍能同步", async () => {
	const { packRiders, restoreState } = await import("../src/protocol");
	const riders = new Match(0).riders;
	const last: (typeof riders)[number]["art"][] = [];
	riders[1].art = [
		{
			color: 0,
			p: [
				[1, 1],
				[2, 2],
			],
		},
	];
	const previous = structuredClone(packRiders(riders, last));
	const next = packRiders(riders, last);
	expect(next[1].art).toBeUndefined();
	const state = restoreState(
		{ type: "state", riders: next, tick: 42, changes: [], events: [] },
		riders,
	);
	expect(state.riders[1].art).toEqual(previous[1].art);
	riders[1].art = [];
	expect(packRiders(riders, last)[1].art).toEqual([]);
});
