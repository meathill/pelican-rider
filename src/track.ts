import { World, Vec2, Chain, type Body } from "planck";
export type Point = [number, number];
export type Line = { id: number; owner: number; points: Point[] };
export const clamp = (v: number, l: number, h: number) =>
	Math.max(l, Math.min(h, v));
export const distance = (a: Point, b: Point) =>
	Math.hypot(a[0] - b[0], a[1] - b[1]);
const mix = (a: Point, b: Point, u: number): Point => [
	a[0] + (b[0] - a[0]) * u,
	a[1] + (b[1] - a[1]) * u,
];
function project(p: Point, a: Point, b: Point) {
	const x = b[0] - a[0],
		y = b[1] - a[1];
	return mix(
		a,
		b,
		clamp(((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y || 1), 0, 1),
	);
}
export function simplify(p: Point[]): Point[] {
	if (p.length < 3) return p;
	let max = 0.05,
		k = 0;
	for (let i = 1; i < p.length - 1; i++) {
		const d = distance(p[i], project(p[i], p[0], p.at(-1)!));
		if (d > max) {
			max = d;
			k = i;
		}
	}
	return k
		? [...simplify(p.slice(0, k + 1)).slice(0, -1), ...simplify(p.slice(k))]
		: [p[0], p.at(-1)!];
}
// 线段与沿笔尖移动的圆刷相交区间。距离为凸函数，二分两个边界。
function hit(a: Point, b: Point, s: Point, e: Point, r: number) {
	function inside(u: number) {
		const p = mix(a, b, u);
		return distance(p, project(p, s, e)) - r;
	}
	let lo = 0,
		hi = 1;
	for (let i = 0; i < 26; i++) {
		const l = (2 * lo + hi) / 3,
			h = (lo + 2 * hi) / 3;
		if (inside(l) < inside(h)) hi = h;
		else lo = l;
	}
	if (inside(lo) >= 0) return;
	function edge(out: number) {
		let mid = lo;
		if (inside(out) <= 0) return out;
		for (let i = 0; i < 30; i++) {
			const u = (out + mid) / 2;
			if (inside(u) < 0) mid = u;
			else out = u;
		}
		return mid;
	}
	return [edge(0), edge(1)];
}
export function cut(
	points: Point[],
	s: Point,
	e: Point,
	r: number,
	budget: number,
) {
	let cost = 0,
		part = [points[0]];
	const parts: Point[][] = [];
	for (let i = 1; i < points.length; i++) {
		const a = points[i - 1],
			b = points[i],
			length = distance(a, b);
		const h = cost < budget ? hit(a, b, s, e, r) : undefined;
		if (!h) {
			part.push(b);
			continue;
		}
		const [l, right] = h,
			u = Math.min(right, l + (budget - cost) / length);
		if ((u - l) * length < 1e-6) {
			part.push(b);
			continue;
		}
		cost += (u - l) * length;
		if (l * length > 0.006) part.push(mix(a, b, l));
		if (part.length > 1) parts.push(part);
		part = [b];
		if ((1 - u) * length > 0.006) part.unshift(mix(a, b, u));
	}
	if (part.length > 1) parts.push(part);
	return { parts, cost };
}
function boxes(a: Point, b: Point, r: number, fn: (k: number) => void) {
	for (
		let x = Math.floor((Math.min(a[0], b[0]) - r) / 4);
		x <= Math.floor((Math.max(a[0], b[0]) + r) / 4);
		x++
	)
		for (
			let y = Math.floor((Math.min(a[1], b[1]) - r) / 4);
			y <= Math.floor((Math.max(a[1], b[1]) + r) / 4);
			y++
		)
			fn(x * 100000 + y);
}
function side(a: Point, b: Point, c: Point) {
	return (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
}
export class Track {
	world = new World(Vec2(0, -16));
	lines = new Map<number, Line>();
	bodies = new Map<number, Body>();
	grid = new Map<number, Set<number>>();
	counts = [0, 0, 0, 0];
	serial = 0;
	changes: (Line | number)[] = [];
	blocked = false;
	query(a: Point, b: Point, r = 0) {
		const ids = new Set<number>();
		boxes(a, b, r, (k) => this.grid.get(k)?.forEach((id) => ids.add(id)));
		return Array.from(ids, (id) => this.lines.get(id)!);
	}
	change(item: Line | number, local = true) {
		const remove = typeof item === "number";
		const line = remove ? this.lines.get(item) : item;
		if (!line) return;
		const { id, points, owner } = line;
		if (local) this.changes.push(item);
		if (owner >= 0)
			this.counts[owner] += (points.length - 1) * (remove ? -1 : 1);
		if (remove) {
			const body = this.bodies.get(id);
			if (body) this.world.destroyBody(body);
			this.bodies.delete(id);
			this.lines.delete(id);
		} else {
			this.lines.set(id, line);
			if (local) {
				const body = this.world.createBody();
				body.createFixture(Chain(points.map(([x, y]) => Vec2(x, y))), {
					friction: 1,
					filterCategoryBits: owner === -2 ? 4 : owner === -3 ? 8 : 1,
					userData: owner,
				});
				this.bodies.set(id, body);
			}
		}
		for (let i = 1; i < points.length; i++)
			boxes(points[i - 1], points[i], 0, (k) => {
				let cell = this.grid.get(k);
				if (remove) {
					cell?.delete(id);
					if (!cell?.size) this.grid.delete(k);
				} else {
					if (!cell) {
						cell = new Set();
						this.grid.set(k, cell);
					}
					cell.add(id);
				}
			});
	}
	draw(owner: number, points: Point[], protect: Point[] = []) {
		this.blocked = false;
		let pieces = [owner < 0 ? points : simplify(points)];
		for (const p of protect)
			pieces = pieces.flatMap((piece) => {
				const { parts, cost } = cut(piece, p, p, 1.2, Infinity);
				if (cost) this.blocked = true;
				return parts;
			});
		for (const piece of pieces) {
			let path: Point[] = [piece[0]],
				length = 0;
			const flush = () => {
				if (path.length < 2) return;
				if (owner >= 0 && this.counts[owner] + path.length - 1 > 1500) {
					this.blocked = true;
					return;
				}
				this.change({ id: ++this.serial, owner, points: path });
			};
			const split: Point[] = [];
			for (let i = 1; i < piece.length; i++) {
				const a = piece[i - 1],
					b = piece[i],
					n = Math.ceil(distance(a, b) / 60);
				for (let j = 1; j <= n; j++) split.push(mix(a, b, j / n));
			}
			for (const p of split) {
				const a = path.at(-1)!,
					d = distance(a, p);
				if (d < 0.01) continue;
				if (
					length + d > 60 ||
					path
						.slice(1, -1)
						.some(
							(q, i) =>
								side(a, p, q) * side(a, p, path[i]) <= 0 &&
								side(path[i], q, a) * side(path[i], q, p) <= 0,
						)
				) {
					flush();
					path = [a];
					length = 0;
				}
				length += d;
				path.push(p);
			}
			flush();
		}
	}
	erase(by: number, a: Point, b: Point, budget: number) {
		let spent = 0;
		this.blocked = false;
		for (const { id, owner, points } of this.query(a, b, 0.5)) {
			const free = by === owner;
			const { parts, cost } = cut(
				points,
				a,
				b,
				0.5,
				free ? Infinity : budget - spent,
			);
			if (
				!free &&
				spent + cost >= budget - 1e-6 &&
				cut(points, a, b, 0.5, Infinity).cost > cost + 1e-6
			)
				this.blocked = true;
			if (!cost) continue;
			this.change(id);
			for (const p of parts)
				this.change({ id: ++this.serial, owner, points: p });
			if (!free) spent += cost;
		}
		return spent;
	}
}
