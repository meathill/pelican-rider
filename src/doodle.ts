import { cut, type Point } from "./track";
import { storage } from "./storage";
export type Doodle = { color: number; p: Point[] }[];
export const PALETTE = [
	"#192539",
	"#f14637",
	"#ee9612",
	"#2886ed",
	"#1b9a73",
	"#9253cf",
	"#e7478f",
];
export function isDoodle(value: unknown): value is Doodle {
	return (
		Array.isArray(value) &&
		JSON.stringify(value).length <= 8192 &&
		value.every(
			(d) =>
				d &&
				Number.isInteger(d.color) &&
				d.color >= 0 &&
				d.color < PALETTE.length &&
				Array.isArray(d.p) &&
				d.p.length >= 2 &&
				d.p.every(
					(p: unknown) =>
						Array.isArray(p) &&
						p.length === 2 &&
						p.every(
							(v, i) => Number.isFinite(v) && v >= 0 && v <= (i ? 320 : 440),
						),
				),
		)
	);
}
export function loadArt(): Doodle {
	try {
		const value: unknown = JSON.parse(storage.getItem("doodle") ?? "[]");
		if (isDoodle(value)) return value;
	} catch {}
	return [];
}
export function eraseInk(art: Doodle, a: Point, b: Point): Doodle {
	return art.flatMap(({ color, p }) =>
		cut(p, a, b, 13, Infinity).parts.map((points) => ({
			color,
			p: points.map(([x, y]): Point => [Math.round(x), Math.round(y)]),
		})),
	);
}
