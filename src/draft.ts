import { cut, distance, simplify, type Point } from "./track";
import { parseCourse, type Course } from "./course";
export class Draft {
	lines: Point[][] = [];
	undo: Point[][][] = [];
	redo: Point[][][] = [];
	start?: Point[][];
	name = "";
	saved = "";
	constructor(map?: Course) {
		this.lines = map?.lines ?? [];
		this.name = map?.name ?? "";
		this.saved = JSON.stringify(this.lines);
	}
	change(next: Point[][]) {
		if (!this.start) this.start = this.lines;
		this.lines = next;
	}
	draw(points: Point[]) {
		const line = simplify(points);
		if (
			line.length < 2 ||
			(line.length === 2 && distance(line[0], line[1]) < 0.01)
		)
			return;
		this.change([...this.lines, line]);
	}
	erase(a: Point, b: Point) {
		this.change(
			this.lines.flatMap((line) =>
				cut(line, a, b, 0.5, Infinity)
					.parts.map((p) =>
						p.filter((v, i) => !i || distance(v, p[i - 1]) >= 0.01),
					)
					.filter((p) => p.length > 1),
			),
		);
	}
	finish() {
		if (!this.start) return;
		if (JSON.stringify(this.start) !== JSON.stringify(this.lines)) {
			this.undo.push(this.start);
			if (this.undo.length > 80) this.undo.shift();
			this.redo = [];
		}
		this.start = undefined;
	}
	move(back: boolean) {
		const prev = (back ? this.undo : this.redo).pop();
		if (!prev) return;
		(back ? this.redo : this.undo).push(this.lines);
		this.lines = prev;
	}
	snapshot(name: string) {
		return parseCourse(JSON.stringify({ version: 1, name, lines: this.lines }));
	}
}
