import { expect, it, vi } from "vitest";
import {
	type Course,
	parseCourse,
	courseKey,
	saveCourse,
	courses,
	recordBest,
	personalBest,
} from "../src/course";
import { Match } from "../src/match";
vi.stubGlobal("localStorage", { getItem: () => null, setItem: vi.fn() });
const source: Course = {
	version: 1,
	name: "断桥",
	lines: [
		[
			[0, 0],
			[8, 0],
		],
		[
			[15, 0],
			[30, 0],
		],
	],
};
it("文件和本地往返，按赛道内容隔离纪录", () => {
	const copy = parseCourse(JSON.stringify(source));
	expect(copy).toEqual(source);
	expect(saveCourse(source)).toBe(true);
	expect(courses()).toContainEqual(source);
	const renamed = { ...source, name: "另一张图" };
	const changed = { ...source, lines: source.lines.slice(1) };
	expect(courseKey(renamed)).toBe(courseKey(source));
	expect(courseKey(changed)).not.toBe(courseKey(source));
	recordBest(source, 40);
	recordBest(source, 20);
	expect(personalBest(renamed)).toBe(40);
	expect(personalBest(changed)).toBe(0);
});
it("拒绝错误版本、非法坐标、超大地图和退化线段", () => {
	for (const lines of [
		[
			[
				[0, 0],
				[0, 0],
			],
		],
		[
			[
				[null, 0],
				[1, 0],
			],
		],
		[
			[
				[1, 0],
				[99999, 0],
			],
		],
		Array(12000).fill([
			[1, 0],
			[2, 0],
		]),
	]) {
		expect(() => parseCourse(JSON.stringify({ ...source, lines }))).toThrow();
	}
	expect(() =>
		parseCourse(JSON.stringify({ ...source, version: 2 })),
	).toThrow();
});
it("试骑和比赛不会修改原图，重开时恢复原始地形，末端不会自动延伸", () => {
	const m = new Match(source);
	expect(m.ground(16, 1)).toBe(0);
	expect(m.ground(31, 1)).toBe(-Infinity);
	m.riders[0].best = 20;
	m.act(0, { type: "erase", a: [15, 0], b: [20, 0] });
	expect(m.ground(16, 1)).toBe(-Infinity);
	expect(new Match(source).ground(16, 1)).toBe(0);
});
it.each([0, 1, 2])("AI 在空白末端继续铺路，难度 %i", (difficulty) => {
	const m = new Match(
		{ ...source, lines: source.lines.slice(0, 1) },
		difficulty,
	);
	m.tick = 899;
	for (let i = 0; i < 600; i++) m.step();
	expect(
		[...m.track.lines.values()].some(
			(l) => l.owner > 0 && l.points.some(([x]) => x > 12),
		),
	).toBe(true);
	expect(Math.max(...m.riders.slice(1).map((r) => r.best))).toBeGreaterThan(12);
});
it("同名导入不能覆盖原稿，存储失败时仍保留当前会话的作品", () => {
	const map = { ...source, name: "同名" };
	saveCourse(map);
	expect(() => saveCourse({ ...map, lines: [] })).toThrow("duplicate");
	expect(courses().find((c) => c.name === map.name)).toEqual(map);
	vi.stubGlobal("localStorage", {
		setItem() {
			throw new Error("quota");
		},
	});
	try {
		const temporary = { ...map, name: "临时地图" };
		expect(saveCourse(temporary)).toBe(false);
		expect(courses()).toContainEqual(temporary);
	} finally {
		vi.stubGlobal("localStorage", { getItem: () => null, setItem: vi.fn() });
	}
});
it("空白地图仅有起跑区，AI 能把路延伸到起点以外", () => {
	const match = new Match({ ...source, lines: [] }, 1);
	expect(match.ground(1, 1)).toBe(-Infinity);
	match.tick = 899;
	for (let n = 0; n < 900; n++) match.step();
	expect(match.riders.some((r) => r.ai && r.best > 10)).toBe(true);
});
