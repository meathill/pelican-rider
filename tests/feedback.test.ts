import { expect, it } from "vitest";
import { Match } from "../src/match";
import { Track } from "../src/track";
it("一笔跨大跨度会切为限长子笔画", () => {
	const t = new Track();
	t.draw(1, [
		[0, 0],
		[125, 0],
	]);
	expect(t.lines.size).toBe(3);
});
it("额度只够擦半段时也要提示", () => {
	const t = new Track();
	t.draw(-1, [
		[0, 0],
		[10, 0],
	]);
	expect(t.erase(0, [5, 0], [5, 0], 0.5)).toBeCloseTo(0.5);
	expect(t.blocked).toBe(true);
});
it("开局涂鸦不会影响其他玩家，准备时不能擦公共线", () => {
	const m = new Match(0);
	m.act(0, {
		type: "sketch",
		art: [
			{
				black: true,
				p: [
					[0, 0],
					[1, 1],
				],
			},
		],
	});
	expect(m.riders[1].art).toHaveLength(0);
	m.act(0, { type: "erase", a: [0, 0], b: [10, 0] });
	expect(m.ground(5, 1)).toBe(0);
});
