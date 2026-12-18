import { vi, expect, it } from "vitest";
import { Party } from "../src/party";
import type { Course } from "../src/course";
import { score } from "../src/match";
vi.mock("../src/menu", () => ({}));
vi.mock("../src/dialogs", () => ({}));
const hooks = { update: vi.fn(), play: vi.fn(), fail: vi.fn() };
function join() {
	const host = new Party(hooks),
		peer = new Party(hooks);
	host.me = host.host = peer.host = "one";
	peer.me = "two";
	host.players = [
		{ id: "one", name: "one" },
		{ id: "two", name: "two" },
	];
	host.send = (packet) => peer.receive("one", structuredClone(packet));
	peer.send = (packet) => host.receive("two", structuredClone(packet));
	return { host, peer };
}
const map: Course = {
	name: "山",
	version: 1,
	lines: [
		[
			[0, 0],
			[20, 0],
		],
	],
};
it("房主等到对应地图确认再开局，切图和重开不沿用旧轨道", () => {
	const { host, peer } = join();
	host.map = map;
	host.begin();
	expect(host.game).toBeUndefined();
	host.sync();
	expect(host.ready).toBe(true);
	host.map = {
		...map,
		lines: [
			[
				[0, 0],
				[40, 0],
			],
		],
	};
	expect(host.ready).toBe(false);
	host.sync();
	host.begin();
	expect(peer.game!.ground(30, 1)).toBe(0);
	const m = host.game!;
	peer.act({
		type: "sketch",
		art: [
			{
				color: 3,
				p: [
					[0, 0],
					[2, 3],
				],
			},
		],
	});
	peer.game!.tick = 900;
	m.tick = 899;
	m.step();
	m.riders[1].best = 10;
	peer.act({ type: "erase", a: [20, 0], b: [35, 0] });
	for (let i = 0; i < 3; i++) host.step();
	for (let i = 0; i < 3; i++) peer.step();
	expect(score(peer.game!.riders[1])).toBeCloseTo(0);
	expect(peer.game!.riders[1].spent).toBeCloseTo(10);
	expect(peer.game!.riders[1].art[0].color).toBe(3);
	expect(peer.game!.ground(22, 1)).toBe(-Infinity);
	host.begin();
	expect(peer.game!.ground(22, 1)).toBe(0);
	expect(peer.game!.riders[1].spent).toBe(0);
});
it("内置地图和随机开局不依赖自制图确认", () => {
	const { host, peer } = join();
	for (const map of [0, 3, 5]) {
		host.map = map;
		host.sync();
		host.begin();
		expect(peer.game!.map).toBe(host.game!.map);
		expect(peer.game!.course).toBeUndefined();
	}
});
it("错版地图或错误确认不能开启不同步的比赛", () => {
	const { host, peer } = join();
	host.map = map;
	host.receive("two", { type: "ready", key: "old" });
	host.begin();
	expect(host.ready).toBe(false);
	expect(host.game).toBeUndefined();
	peer.receive("one", { type: "start", players: host.players, map: "unseen" });
	expect(peer.game).toBeUndefined();
});
