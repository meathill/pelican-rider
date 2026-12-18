import { it, expect, vi } from "vitest";
import { Match, score } from "../src/match";
it("比赛时间照走，5 秒推进原本 4 秒的物理，跳跃不会丢失", () => {
	const m = new Match(0);
	m.riders.forEach((r) => (r.ai = false));
	m.tick = 899;
	m.step();
	const step = vi.spyOn(m.track.world, "step");
	for (let n = 1; n <= 300; n++) {
		if (n === 65) m.act(0, { type: "ride", lean: 0, hop: true });
		m.step();
		if (n === 66) expect(m.riders[0].vy).toBeGreaterThan(6);
	}
	expect(m.time).toBe(115);
	expect(step).toHaveBeenCalledTimes(240);
	expect(step.mock.calls.every(([dt]) => dt === 1 / 60)).toBe(true);
});
it("消耗最远成绩，不能透支，重跑无收益，扣分实时改变排名", () => {
	const m = new Match(0),
		r = m.riders[0];
	m.tick = 935;
	r.best = 100;
	m.riders[1].best = 72;
	m.track.draw(1, [
		[0, 8],
		[30, 8],
	]);
	m.act(0, { type: "erase", a: [0, 8], b: [30, 8] });
	expect(score(r)).toBeCloseTo(70);
	expect(m.order()[0].id).toBe(1);
	expect(r.at).toBe(935);
	m.spawn(0, true);
	expect(score(r)).toBeCloseTo(70);
	r.best = 105;
	expect(m.order()[0]).toBe(r);
	expect(score(r)).toBeCloseTo(75);
	r.spent = 95;
	m.track.draw(-1, [
		[0, 8],
		[15, 8],
	]);
	m.act(0, { type: "erase", a: [0, 8], b: [15, 8] });
	expect(score(r)).toBeCloseTo(0);
	expect(m.ground(12, 8)).toBe(8);
	expect(m.ground(5, 8)).toBe(-Infinity);
});

it("相同物理步的平地骑行和跳跃轨迹与原速一致", async () => {
	const { Bike } = await import("../src/bike");
	const { Track } = await import("../src/track");
	const reference = new Track();
	reference.draw(-1, [
		[-10, 0],
		[70, 0],
	]);
	const bike = new Bike(reference, [-1.5, 1]);
	const m = new Match(0);
	m.track = new Track();
	m.track.draw(-1, [
		[-10, 0],
		[70, 0],
	]);
	m.riders.forEach((r) => (r.ai = false));
	m.tick = 899;
	m.step();
	let n = 0;
	for (let t = 1; t <= 300; t++) {
		if (t === 100) m.act(0, { type: "ride", hop: true, lean: 0 });
		m.step();
		if (t % 5 === 0) continue;
		bike.drive(0, ++n === 81);
		reference.world.step(1 / 60);
		const { x, y } = bike.frame.getPosition();
		expect(m.riders[0].x).toBeCloseTo(x, 4);
		expect(m.riders[0].y).toBeCloseTo(y, 4);
	}
	expect(n).toBe(240);
});
