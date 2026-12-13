import { it, expect } from "vitest";
import { Track } from "../src/track";
import { Bike } from "../src/bike";
it("重叠时免费擦自己，其他只扣实际长度", () => {
	const t = new Track();
	for (const id of [0, 1, -1])
		t.draw(id, [
			[0, 0],
			[10, 0],
		]);
	expect(t.erase(0, [5, -1], [5, 1], 1.4)).toBeCloseTo(1.4);
	expect(t.lines.size).toBe(6);
	expect(t.erase(0, [5, -1], [5, 1], 10)).toBeCloseTo(0.6);
});
it("保护圈裁切，交叉笔迹仍可骑", () => {
	const t = new Track();
	t.draw(
		0,
		[
			[-4, 0],
			[4, 0],
		],
		[[0, 0]],
	);
	expect(t.lines.size).toBe(2);
	t.draw(0, [
		[1, 1],
		[2, 2],
		[1, 2],
		[2, 1],
	]);
	expect(t.lines.size).toBeGreaterThan(3);
});
it("双车同位起步，过接缝并跳跃", () => {
	const t = new Track();
	t.draw(-1, [
		[-5, 0],
		[4, 0],
		[6, 0],
		[40, 0],
	]);
	const bikes = [new Bike(t, [0, 1]), new Bike(t, [0, 1])];
	for (let i = 0; i < 120; i++) {
		for (const b of bikes) b.drive(0, false);
		t.world.step(1 / 60);
	}
	for (const b of bikes) {
		expect(b.frame.getPosition().x).toBeGreaterThan(10);
		expect(b.drive(0, true)).toBe(true);
	}
});
