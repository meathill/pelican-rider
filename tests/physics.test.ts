import { it, expect } from "vitest";
import { Match } from "../src/match";
import { Track } from "../src/track";
import { Bike } from "../src/bike";
it("6000 段，四辆车，限制每人上限并测量物理开销", () => {
	const m = new Match(0);
	for (let j = 0; j < 4; j++) {
		for (let i = 0; i < 1501; i++) {
			const x = i % 600,
				y = 8 + Math.floor(i / 600) + j * 4;
			m.track.draw(j, [
				[x, y],
				[x + 1, y],
			]);
		}
		expect(m.track.counts[j]).toBe(1500);
	}
	m.tick = 899;
	m.step();
	const times: number[] = [];
	for (let i = 0; i < 300; i++) {
		const t = performance.now();
		m.step();
		times.push(performance.now() - t);
	}
	const p95 = times.sort((a, b) => a - b)[285];
	console.log("6000 segments, p95 ms", p95);
	// CI runner 明显慢于本地开发机，3ms 的本地阈值曾在 CI 上误报（实测 p95≈3.3ms）。
	// 改用与机器无关的预算：单步 p95 小于半帧（60fps 帧长 16.7ms 的一半），数量级回归仍会触发。
	expect(p95).toBeLessThan(8);
});
it("高速下落不穿地，倒车不减分", () => {
	const t = new Track();
	t.draw(-1, [
		[-15, 0],
		[15, 0],
	]);
	const b = new Bike(t, [0, 6]);
	for (const body of [b.frame, ...b.wheels])
		body.setLinearVelocity({ x: 0, y: -25 });
	for (let i = 0; i < 90; i++) t.world.step(1 / 60);
	expect(b.frame.getPosition().y).toBeGreaterThan(0.5);
	const m = new Match(0);
	m.tick = 899;
	m.step();
	m.riders[0].best = 12;
	for (const body of [m.bikes[0]!.frame, ...m.bikes[0]!.wheels])
		body.setLinearVelocity({ x: -5, y: 0 });
	m.step();
	expect(m.riders[0].x).toBeLessThan(-1.5);
	expect(m.riders[0].best).toBe(12);
});
it("安全点的路消失后，回退至更早的安全点", () => {
	const m = new Match(0);
	m.tick = 899;
	m.step();
	m.safe[0] = [
		[7, 0.9],
		[3, 0.9],
	];
	m.track.erase(0, [6, 0], [8, 0], 4);
	m.crash(0);
	m.act(0, { type: "restart", start: false });
	expect(m.riders[0].x).toBe(3);
});
it("完整倒挂经过回环", () => {
	const m = new Match(3);
	m.tick = 899;
	let inverted = false;
	for (let i = 0; i < 480; i++) {
		m.step();
		if (Math.abs(m.riders[0].angle) > 2.8) inverted = true;
	}
	expect(m.riders[0].falls).toBe(0);
	expect(inverted).toBe(true);
	expect(m.riders[0].best).toBeGreaterThan(54);
});
it("倒栽撞地判定摔车", () => {
	const m = new Match(0);
	m.tick = 899;
	m.step();
	const b = m.bikes[0]!;
	b.frame.setTransform({ x: 0, y: 1.5 }, Math.PI);
	m.step();
	expect(m.riders[0].down).toBeGreaterThan(0);
});
