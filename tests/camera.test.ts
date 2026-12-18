import { expect, it } from "vitest";
import { Camera } from "../src/camera";
import { Match } from "../src/match";
it("落笔锁定世界坐标，松手追踪原选手，自由视角下松手不回弹", () => {
	const camera = new Camera(2),
		m = new Match(0);
	camera.start = 0;
	m.tick = 910;
	camera.update(m, 100);
	camera.drawing = true;
	const p = camera.world(520, 320);
	m.riders[2].x = 100;
	camera.update(m, 1000);
	expect(camera.world(520, 320)).toEqual(p);
	camera.drawing = false;
	camera.update(m, 1100);
	expect(camera.x).toBeGreaterThan(10);
	camera.pan(40, 80);
	const free = camera.world(520, 320);
	camera.update(m, 1200);
	expect(camera.world(520, 320)).toEqual(free);
	expect(camera.target).toBeNull();
	camera.follow(0);
	expect(camera.target).toBe(0);
	expect(camera.sx(camera.world(333, 77)[0])).toBeCloseTo(333);
});
