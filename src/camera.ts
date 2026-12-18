import { clamp, type Point } from "./track";
import type { Match } from "./match";
export class Camera {
	x = 0;
	y = 0;
	zoom = 1;
	scale = 42;
	w = 1440;
	h = 880;
	freeze = false;
	drawing = false;
	start = performance.now();
	target: number | null;
	constructor(seat = 0) {
		this.target = seat;
	}
	sx(x: number) {
		return 720 + (x - this.x) * this.scale;
	}
	sy(y: number) {
		return 440 - (y - this.y) * this.scale;
	}
	world(x: number, y: number): Point {
		return [(x - 720) / this.scale + this.x, (440 - y) / this.scale + this.y];
	}
	zoomBy(factor: number) {
		const prev = this.zoom;
		this.zoom = clamp(prev * factor, 0.6, 1.6);
		this.scale *= this.zoom / prev;
	}
	pan(dx: number, dy: number) {
		this.target = null;
		this.x -= dx / this.scale;
		this.y += dy / this.scale;
	}
	follow(id: number) {
		this.target = id;
	}
	update(m: Match, t: number) {
		if (this.freeze || this.drawing || this.target === null) return;
		const prep = m.phase === "prep";
		const f = clamp((t - this.start) / 500, 0, 1);
		this.scale = (prep ? 42 : 36) * this.zoom * (1 + 0.32 * (1 - f) ** 2);

		const r = m.riders[this.target];
		this.x +=
			((prep ? r.x + 3 : r.x + 7 + clamp(r.vx * 0.2, 0, 4)) - this.x) *
			(prep ? 0.12 : 0.16);
		this.y +=
			((prep
				? r.y + 1.5
				: clamp(r.y + 2, m.map === 0 && r.x < 42 ? -1 : -6, 120)) -
				this.y) *
			0.08;
	}
}
