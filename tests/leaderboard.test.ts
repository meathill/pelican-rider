import { vi, expect, it } from "vitest";
import { init, submitResult } from "../src/platform";
import { Match } from "../src/match";
import { personalBest } from "../src/course";
const { submit, leaderboard } = vi.hoisted(() => {
	const submit = vi.fn(async () => ({ ok: true }));
	return { submit, leaderboard: vi.fn(() => ({ submit })) };
});
vi.mock("../src/menu", () => ({ choose: (s: string) => s }));
vi.mock("../src/dialogs", () => ({}));
vi.mock("@opengamehq/sdk", () => ({
	og: {
		init: async () => ({ connected: true }),
		onPause: vi.fn(),
		audio: { onHostMute: vi.fn() },
		ready: vi.fn(),
		invite: {},
		leaderboard,
	},
}));
it("只有内置图向对应平台榜单提交净成绩", async () => {
	vi.stubGlobal("window", { parent: {} });
	vi.stubGlobal("localStorage", { getItem: () => null, setItem: vi.fn() });
	await init(vi.fn(), vi.fn(), vi.fn());
	const game = new Match(0);
	Object.assign(game.riders[2], { best: 105, spent: 30 });
	await submitResult(game, 2, true, vi.fn());
	expect(leaderboard).toHaveBeenCalledWith("best_distance_online");
	expect(submit).toHaveBeenCalledWith(75);
	await submitResult(game, 2, false, vi.fn());
	expect(leaderboard).toHaveBeenCalledWith("best_distance_solo");
	const custom = new Match({ name: "open", version: 1, lines: [] });
	custom.riders[0].best = 52;
	await submitResult(custom, 0, true, vi.fn());
	expect(personalBest(custom.course!)).toBe(52);
	expect(submit).toHaveBeenCalledTimes(2);
	vi.unstubAllGlobals();
});
