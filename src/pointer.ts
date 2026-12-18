import { type Point, clamp, distance } from "./track";
import { poly, colors, oval, type Pen } from "./bird";
import type { Match, Action } from "./match";
import type { View } from "./view";
import type { Cover } from "./cover";
export function pointer(
	canvas: HTMLCanvasElement,
	cover: Cover,
	sound: { noise: (d: number, v: number) => void },
	act: (a: Action) => void,
	ui: (dialog: string) => void,
	getGame: () => Match | undefined,
	getView: () => View,
	getDialog: () => string,
	getSeat: () => number,
	getEraser: () => boolean,
	getScale: () => number,
) {
	let preview: { points: Point[]; until: number }[] = [];
	let stroke: Point[] = [],
		cursor: Point = [0, 0],
		down: Point | undefined,
		pan = false,
		drag = false,
		erase = false;
	function pos(e: PointerEvent): Point {
		return [
			(e.clientX - innerWidth / 2) / getScale() + 720,
			(e.clientY - innerHeight / 2) / getScale() + 440,
		];
	}
	function point(): Point {
		return getGame() ? getView().world(...cursor) : cover.point(...cursor);
	}
	canvas.oncontextmenu = (e) => e.preventDefault();
	canvas.onwheel = (e) => {
		if (getGame() && !down) {
			e.preventDefault();
			getView().zoom = clamp(
				getView().zoom * Math.exp(-e.deltaY * 0.001),
				0.6,
				1.6,
			);
		}
	};
	canvas.onpointerdown = (e) => {
		const m = getGame(),
			dialog = getDialog(),
			seat = getSeat(),
			eraser = getEraser();
		if (dialog || m?.phase === "result") return;
		canvas.setPointerCapture(e.pointerId);
		cursor = pos(e);
		down = cursor;
		pan = !!m && (e.shiftKey || e.button === 1);
		if (pan) {
			getView().pan(0, 0);
			canvas.style.cursor = "grabbing";
			return;
		}
		erase = e.button === 2 || (eraser && !!m);
		const p = point(),
			r = m?.riders[seat];
		drag = !!(
			m?.phase === "prep" &&
			r &&
			!erase &&
			distance([r.x, r.y + 0.4], p) < 1.42
		);
		if (drag) return;
		if (m) getView().drawing = true;
		stroke = [p];
		if (erase) rub(p, p);
	};
	function rub(a: Point, b: Point) {
		if (getGame()) act({ type: "erase", a, b });
		else cover.track.erase(0, a, b, Infinity);
	}
	canvas.onpointermove = (e) => {
		const prev = cursor;
		cursor = pos(e);
		if (!down) return;
		if (pan) {
			getView().pan(cursor[0] - prev[0], cursor[1] - prev[1]);
			return;
		}
		const p = point();
		if (drag) {
			if (distance(down, cursor) > 5) act({ type: "place", p });
			return;
		}
		const a = stroke.at(-1)!;
		if (distance(a, p) < 0.15) return;
		if (erase) {
			rub(a, p);
			stroke = [p];
		} else stroke.push(p);
		if (stroke.length >= 5) flush();
		sound.noise(0.04, erase ? 0.09 : 0.04);
	};
	function flush() {
		if (stroke.length < 2) return;
		if (getGame()) {
			if (getSeat() !== 0)
				preview.push({ points: stroke, until: performance.now() + 130 });
			act({ type: "draw", points: stroke });
		} else cover.track.draw(0, stroke);
		stroke = [stroke.at(-1)!];
	}
	function stop() {
		flush();
		stroke = [];
		drag = false;
		pan = false;
		getView().drawing = false;
		canvas.style.cursor = "";
		down = undefined;
	}
	canvas.onpointerup = (e) => {
		const edit = drag && down && distance(down, pos(e)) < 6;
		stop();
		if (edit) ui("sketch");
	};
	canvas.onlostpointercapture = stop;
	canvas.onpointercancel = stop;
	return {
		stop,
		update() {
			if (stroke.length > 1) flush();
		},
		draw(c: Pen) {
			if (getEraser() || (down && erase))
				oval(
					c,
					...cursor,
					getView().scale * 0.5,
					getView().scale * 0.5,
					"#ffffff88",
					2,
				);
			preview = preview.filter((a) => a.until > performance.now());
			for (const a of preview)
				poly(
					c,
					a.points.map(([x, y]) => [getView().sx(x), getView().sy(y)]),
					colors[getSeat()] + "90",
					4,
				);
			if (stroke.length)
				poly(
					c,
					stroke.map(([x, y]) => [getView().sx(x), getView().sy(y)]),
					colors[getSeat()],
					4,
				);
		},
	};
}
