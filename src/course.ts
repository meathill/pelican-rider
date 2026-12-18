import { distance, type Point } from "./track";
import { storage } from "./storage";
export type Course = { version: 1; name: string; lines: Point[][] };
export type MapChoice = number | Course;
// 房间消息上限为 128000 字节，为选手信息及协议字段留出空间。
export const FILE_LIMIT = 96000;
const LIBRARY = "pelican-courses";
export function parseCourse(raw: string): Course {
	if (
		raw.length > FILE_LIMIT ||
		new TextEncoder().encode(raw).length > FILE_LIMIT
	)
		throw Error("size");
	const data = JSON.parse(raw);
	if (
		data?.version !== 1 ||
		typeof data.name !== "string" ||
		!data.name.trim() ||
		data.name.length > 32 ||
		!Array.isArray(data.lines)
	)
		throw Error("format");
	let length = 0,
		count = 0;
	const lines: Point[][] = [];
	for (const line of data.lines) {
		if (!Array.isArray(line) || line.length < 2 || line.length > 6001)
			throw Error("line");
		let prev: Point | undefined;
		for (const p of line) {
			if (
				!Array.isArray(p) ||
				p.length !== 2 ||
				!Number.isFinite(p[0]) ||
				!Number.isFinite(p[1]) ||
				p[0] < 0 ||
				p[0] > 5000 ||
				p[1] < -16 ||
				p[1] > 100
			)
				throw Error("point");
			const next: Point = [p[0], p[1]];
			if (prev) {
				const d = distance(prev, next);
				if (d < 0.01) throw Error("segment");
				length += d;
				if (++count > 6000 || length > 15000) throw Error("size");
			}
			prev = next;
		}
		lines.push(line);
	}
	return { version: 1, name: data.name.trim(), lines };
}
export function courses(): Course[] {
	try {
		const data: unknown = JSON.parse(storage.getItem(LIBRARY) ?? "[]");
		if (Array.isArray(data))
			return data.map((c) => parseCourse(JSON.stringify(c)));
	} catch {}
	return [];
}
export function saveCourse(map: Course, previous?: string) {
	const next = parseCourse(JSON.stringify(map));
	const list = courses();
	if (list.some((c) => c.name === next.name && c.name !== previous))
		throw Error("duplicate");
	const i = list.findIndex((c) => c.name === previous);
	if (i === -1) list.push(next);
	else list[i] = next;
	return storage.setItem(LIBRARY, JSON.stringify(list));
}
export function courseKey(course: Course) {
	const lines = JSON.stringify(course.lines);
	let hash = 2166136261;
	for (let i = 0; i < lines.length; i++)
		hash = Math.imul(hash ^ lines.charCodeAt(i), 16777619);
	return "course-best-" + lines.length + "-" + (hash >>> 0).toString(36);
}
export function personalBest(course: Course) {
	return Number(storage.getItem(courseKey(course))) || 0;
}
export function recordBest(course: Course, value: number) {
	return storage.setItem(
		courseKey(course),
		Math.max(personalBest(course), value).toFixed(1),
	);
}
