import { expect, it } from "vitest";
import { Match } from "../src/match";
it("准备、摔车、自动回场和结算", () => {
	const m = new Match(0);
	for (let i = 0; i < 900; i++) m.step();
	expect(m.phase).toBe("race");
	for (let i = 0; i < 120; i++) m.step();
	const r = m.riders[0];
	const best = r.best;
	expect(best).toBeGreaterThan(0);
	m.crash(0);
	const earned = r.earned;
	for (let i = 0; i < 150; i++) m.step();
	expect(r.down).toBe(0);
	expect(r.best).toBe(best);
	expect(r.earned).toBe(earned);
	m.tick = 8099;
	m.step();
	expect(m.phase).toBe("result");
});
it("首次达到相同最远距离者胜，回起点不减分", () => {
	const m = new Match(0);
	m.riders[0].best = m.riders[1].best = 50;
	m.riders[0].at = 3;
	m.riders[1].at = 2;
	m.crash(0);
	m.act(0, { type: "restart", start: true });
	expect(m.order()[0].id).toBe(1);
	expect(m.riders[0].best).toBe(50);
});
it("结算按十分之一米判断平局", () => {
	const m = new Match(1);
	m.riders[0].best = 10.032;
	m.riders[1].best = 10.008;
	m.riders[0].at = 400;
	m.riders[1].at = 370;
	expect(m.order()[0].id).toBe(1);
});
