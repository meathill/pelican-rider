import type { MapChoice, Course } from "./course";
import { Bike, wrap } from "./bike";
import { isDoodle, type Doodle } from "./doodle";
import { Track, clamp, type Point } from "./track";
import { terrain } from "./maps";
import { think } from "./robot";
export type Action =
	| { type: "ride"; lean: number; hop: boolean }
	| { type: "place"; p: Point }
	| { type: "restart"; start: boolean }
	| { type: "sketch"; art: Doodle }
	| { type: "draw"; points: Point[] }
	| { type: "erase"; a: Point; b: Point };
export type Effect =
	| "jump"
	| "land"
	| "crash"
	| "fall"
	| "pass"
	| "save"
	| "cut"
	| "limit"
	| "power"
	| "start"
	| "beep"
	| "finish";
function rider(id: number) {
	const x = [-1.5, -3.8, -8.5, -6.1][id];
	return {
		id,
		name: ["You", "Pete", "Billie", "Salty"][id],
		ai: id !== 0,
		x,
		y: 1,
		angle: 0,
		vx: 0,
		vy: 0,
		spin: 0,
		air: 0,
		down: 0,
		falls: 0,
		best: 0,
		at: 0,
		spent: 0,
		wait: 0,
		off: false,
		start: [x, 1] as Point,
		art: [] as Doodle,
	};
}
export type Rider = ReturnType<typeof rider>;
export function score(r: Rider) {
	return Math.max(0, r.best - r.spent);
}
function tenths(r: Rider) {
	return Math.round(score(r) * 10);
}
export class Match {
	track = new Track();
	riders = [0, 1, 2, 3].map(rider);
	bikes: (Bike | undefined)[] = [];
	keys = this.riders.map(() => ({
		lean: 0,
		hop: false,
		stuck: 0,
		flip: 0,
		cool: 0,
		saved: 0,
		last: 0,
		lane: 5,
		lastCrash: -100,
		repeats: 0,
	}));
	safe = this.riders.map(() => [] as Point[]);
	tick = 0;
	chunks = 0;
	seed: number;
	map: number;
	difficulty: number;
	effect: (id: number, e: Effect) => void = () => {};
	course?: Course;
	end = 0;
	constructor(map: MapChoice, difficulty = 1, seed = 123) {
		this.map = typeof map === "number" ? map : -1;
		if (typeof map !== "number") {
			this.course = map;
			this.track.draw(-1, [
				[-11, 9],
				[-11, 0],
				[0, 0],
			]);
			for (const line of map.lines) {
				this.track.draw(-1, line);
				for (const [x] of line) this.end = Math.max(this.end, x);
			}
		}
		this.difficulty = difficulty;
		this.seed = seed;
		this.extend();
		this.riders.forEach((r, i) => {
			if (i > 0) this.act(i, { type: "place", p: [r.x, i === 2 ? 3 : 1.2] });
		});
	}
	random() {
		this.seed = (Math.imul(1664525, this.seed) + 1013904223) >>> 0;
		return this.seed / 4294967296;
	}
	get phase() {
		return this.tick < 900 ? "prep" : this.tick < 8100 ? "race" : "result";
	}
	get time() {
		return Math.ceil(((this.tick < 900 ? 900 : 8100) - this.tick) / 60);
	}
	order() {
		return [...this.riders].sort(
			(a, b) => tenths(b) - tenths(a) || a.at - b.at || a.id - b.id,
		);
	}
	extend() {
		if (this.course) return;
		const far = Math.max(...this.riders.map((r) => r.x)) + 100;
		while (this.chunks * 120 < far)
			terrain(this.track, this.map, this.chunks++);
	}
	act(id: number, a: Action) {
		if (this.phase === "result") return;
		const r = this.riders[id],
			k = this.keys[id];
		if (!r) return;
		switch (a.type) {
			case "place":
				if (this.phase === "prep")
					r.start = [
						(r.x = clamp(a.p[0], -8.74, -1.26)),
						(r.y = clamp(a.p[1], 0.9, 4.1)),
					];
				break;
			case "sketch":
				if (this.phase === "prep" && isDoodle(a.art)) r.art = a.art;
				break;
			case "ride":
				k.lean = clamp(a.lean, -1, 1);
				k.hop ||= a.hop;
				break;
			case "restart":
				if (r.down) this.spawn(id, a.start);
				break;
			case "draw": {
				const protect = this.riders
					.filter((o) => o.id !== id && !o.down && this.phase === "race")
					.map((o) => [o.x, o.y] as Point);
				this.track.draw(id, a.points, protect);
				if (this.track.blocked) this.effect(id, "limit");
				break;
			}
			case "erase": {
				const prev = tenths(r);
				const cost = this.track.erase(id, a.a, a.b, score(r));
				r.spent += cost;
				if (tenths(r) !== prev) r.at = this.tick;
				if (cost && this.tick - k.cool > 75) {
					this.effect(id, "cut");
					k.cool = this.tick;
				}
				if (this.track.blocked) this.effect(id, "power");
				break;
			}
		}
	}
	ground(x: number, y: number, depth = 3) {
		let height = -Infinity;
		for (const l of this.track.query([x, y + 1], [x, y - depth])) {
			for (let i = 1; i < l.points.length; i++) {
				const [a, b] = l.points[i - 1],
					[u, v] = l.points[i];
				if (x < Math.min(a, u) || x > Math.max(a, u) || a === u) continue;
				const z = b + ((v - b) * (x - a)) / (u - a);
				if (z <= y + 1 && z >= y - depth) height = Math.max(height, z);
			}
		}
		return height;
	}
	spawn(i: number, start = false) {
		const r = this.riders[i],
			k = this.keys[i];
		const p =
			(!start &&
				this.safe[i].find(([x, y]) =>
					[-0.8, 0, 0.8].every(
						(dx) => Math.abs(this.ground(x + dx, y) - y + 0.86) < 0.68,
					),
				)) ||
			r.start;
		this.bikes[i]?.destroy();
		this.bikes[i] = new Bike(this.track, p);
		Object.assign(r, {
			x: p[0],
			y: p[1],
			angle: 0,
			spin: 0,
			air: 0,
			vx: 0,
			vy: 0,
			down: 0,
			wait: this.tick > 900 ? 30 : 0,
		});
		k.stuck = 0;
		k.flip = 0;
		k.hop = false;
		if (start) this.safe[i] = [];
	}
	crash(i: number, off = false) {
		const r = this.riders[i];
		if (r.down) return;
		const k = this.keys[i];
		k.repeats = Math.abs(k.lastCrash - r.best) < 6 ? k.repeats + 1 : 0;
		k.lastCrash = r.best;
		if (r.ai && k.repeats >= 1) {
			const x = r.x,
				y = r.y;
			if (off) {
				const [a, b] = this.safe[i][0] ?? r.start;
				this.act(i, {
					type: "draw",
					points: [
						[a, b - 0.86],
						[a + 15, b - 0.86],
					],
				});
			} else {
				for (let h = 0.25; h < 2.5; h += 0.8)
					this.act(i, { type: "erase", a: [x - 2, y + h], b: [x + 3, y + h] });
			}
			this.safe[i].splice(0, 2);
		}
		r.down = 150;
		r.falls++;
		r.off = off;
		this.bikes[i]?.destroy();
		this.bikes[i] = undefined;
		this.effect(i, off ? "fall" : "crash");
	}
	step() {
		if (this.tick >= 8100) return;
		this.tick++;
		if (this.tick === 8100) {
			this.effect(-1, "finish");
			return;
		}
		if (
			this.tick % 60 === 0 &&
			((this.tick >= 720 && this.tick < 900) || this.tick >= 7200)
		)
			this.effect(-1, "beep");
		if (this.tick < 900) {
			if (this.tick === 450 && this.riders[2].ai)
				this.act(2, {
					type: "draw",
					points: [
						[-10, 1.7],
						[-7.7, 1.55],
						[-6.6, 0],
					],
				});
			return;
		}
		if (this.tick === 900) {
			this.riders.forEach((r) => this.spawn(r.id, true));
			this.effect(-1, "start");
			return;
		}
		// 每五个计时步推进四个物理步。重生使用真实时间。
		for (const r of this.riders) {
			const i = r.id;
			if (r.down) {
				if (!--r.down || (r.ai && r.down === 105))
					this.spawn(i, r.ai && r.best < 25 && i === 2 && r.falls % 3 === 1);
			}
		}
		if (this.tick % 5 === 0) return;
		this.extend();
		const lead = this.order()[0].id;
		for (const r of this.riders) {
			if (r.down) continue;
			const i = r.id,
				k = this.keys[i];
			const b = this.bikes[i]!;
			if (r.ai) think(this, r);
			if (this.map === 3) {
				const u = r.x % 120;

				if (u >= 29 && u < 46 && r.y > 2 && r.vx < 0 && r.x % 120 < 42)
					k.lane = 9;
				if (u >= 58 || u < 29) k.lane = 5;
				for (const body of [b.frame, ...b.wheels]) {
					for (let f = body.getFixtureList(); f; f = f.getNext()) {
						const lane = k.lane;
						if (f.getFilterMaskBits() !== lane) f.setFilterMaskBits(lane);
					}
					if (u >= 28 && u < 35 && r.y < -4 && r.vx < 23)
						body.setLinearVelocity({ x: 23, y: r.vy });
				}
			}
			if (r.wait) r.wait--;
			if (b.drive(k.lean, k.hop && !r.wait)) this.effect(i, "jump");
			if (r.wait) b.motor.setMotorSpeed(0);
			k.hop = false;
		}
		this.track.world.step(1 / 60);
		for (const r of this.riders) {
			const i = r.id,
				b = this.bikes[i],
				k = this.keys[i];
			if (!b || r.wait) continue;
			const { x, y } = b.frame.getPosition(),
				v = b.frame.getLinearVelocity();

			Object.assign(r, {
				x,
				y,
				vx: v.x,
				vy: v.y,
				spin: -b.wheels[0].getAngle(),
				angle: wrap(b.frame.getAngle()),
			});
			if (x > r.best) {
				const prev = tenths(r);
				r.best = x;
				if (tenths(r) !== prev) r.at = this.tick;
			}
			const floor = b.floor;
			if (floor.every((o) => o !== undefined) && Math.abs(r.angle) < 0.54) {
				if (!this.safe[i].length || Math.abs(this.safe[i][0][0] - x) > 1.5) {
					this.safe[i].unshift([x, y + 0.06]);
					this.safe[i].length = Math.min(24, this.safe[i].length);
				}
			}
			if (floor.some((o) => o !== undefined)) {
				if (r.air > 16) this.effect(i, "land");
				r.air = 0;
				for (const owner of floor)
					if (
						owner !== undefined &&
						owner >= 0 &&
						owner !== i &&
						this.tick - this.keys[owner].saved > 240
					) {
						this.effect(owner, "save");
						this.keys[owner].saved = this.tick;
					}
			} else r.air++;
			k.flip = Math.abs(r.angle) > 2.1 ? k.flip + 1 : 0;
			k.stuck = v.x < 0.6 ? k.stuck + 1 : 0;
			if (y < -20 || b.hit || k.flip >= 48 || k.stuck > 180)
				this.crash(i, y < -20);
		}
		const winner = this.order()[0];
		if (winner.id !== lead && winner.best > 12) this.effect(winner.id, "pass");
	}
}
