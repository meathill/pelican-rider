import { type Point, clamp, distance } from "./track";
import type { Draft } from "./draft";
import { ink, poly, oval } from "./bird";
import { choose } from "./menu";
export type Tool = "pencil" | "line" | "erase" | "pan";
export function board(
	canvas: HTMLCanvasElement,
	read: () => Draft,
	changed: () => void,
) {
	const c = canvas.getContext("2d")!;
	let x = 5,
		y = 2,
		scale = 28,
		w = 0,
		h = 0;
	let action: Tool | undefined,
		points: Point[] = [],
		last: Point = [0, 0];
	const local = ([a, b]: Point): Point => [
		w / 2 + (a - x) * scale,
		h / 2 - (b - y) * scale,
	];
	const tools = {
		mode: "pencil" as Tool,
		render,
		reset() {
			x = 5;
			y = 2;
			scale = 28;
			render();
		},
		get busy() {
			return !!action;
		},
	};
	function render() {
		w = canvas.clientWidth;
		h = canvas.clientHeight;
		if (!w || !h) return;
		const ratio = Math.min(devicePixelRatio, 2);
		if (
			canvas.width !== Math.round(w * ratio) ||
			canvas.height !== Math.round(h * ratio)
		) {
			canvas.width = Math.round(w * ratio);
			canvas.height = Math.round(h * ratio);
		}
		c.setTransform(ratio, 0, 0, ratio, 0, 0);
		c.clearRect(0, 0, w, h);
		c.lineJoin = c.lineCap = "round";
		c.font = "bold 14px Kalam,sans-serif";
		c.fillStyle = "#627685";
		const step = scale < 12 ? 5 : 1;
		for (
			let i = Math.floor((x - w / 2 / scale) / step) * step;
			i < x + w / 2 / scale;
			i += step
		) {
			const a = local([i, 0])[0];
			poly(
				c,
				[
					[a, 0],
					[a, h],
				],
				i % 5 ? "#b1c9dd55" : "#91b7d580",
				1,
			);
			if (i % (scale < 12 ? 20 : 5) === 0) c.fillText(i + " m", a + 5, h - 10);
		}
		for (
			let j = Math.floor((y - h / 2 / scale) / step) * step;
			j < y + h / 2 / scale;
			j += step
		) {
			const b = local([0, j])[1];
			poly(
				c,
				[
					[0, b],
					[w, b],
				],
				j ? "#b1c9dd55" : "#91b7d5",
				1,
			);
		}
		const [left, base] = local([0, 0]);
		c.fillStyle = "#ffce3f40";
		c.fillRect(0, 0, left, h);
		c.fillStyle = ink;
		c.fillText(choose("START", "起跑区"), left - 76, base - 16);
		poly(c, [local([-11, 9]), local([-11, 0]), local([0, 0])], ink, 4);
		oval(c, left, base, 6, 6, "#ffcc31", 2);
		for (const line of read().lines)
			poly(c, line.map(local), ink, Math.max(scale * 0.13, 3));
		if (points.length > 1) poly(c, points.map(local), "#2886ed", 4);
		if ((action ?? tools.mode) === "erase")
			oval(c, ...last, scale * 0.5, scale * 0.5, "#ffffffaa", 2);
		canvas.style.cursor =
			action === "pan"
				? "grabbing"
				: tools.mode === "pan"
					? "grab"
					: "crosshair";
	}
	function world([a, b]: Point): Point {
		const round = (v: number) => Math.round(v * 100) / 100;
		return [
			round(clamp(x + (a - w / 2) / scale, 0, 5000)),
			round(clamp(y - (b - h / 2) / scale, -16, 100)),
		];
	}
	function pan(dx: number, dy: number) {
		x = clamp(x - dx / scale, -4, 5000);
		y = clamp(y + dy / scale, -16, 100);
	}
	canvas.oncontextmenu = (e) => e.preventDefault();
	canvas.onwheel = (e) => {
		e.preventDefault();
		if (action) return;
		const before = scale;
		scale = clamp(scale * Math.exp(-e.deltaY * 0.001), 4, 75);
		pan(
			(e.offsetX - w / 2) * (1 - scale / before),
			(e.offsetY - h / 2) * (1 - scale / before),
		);
		render();
	};
	canvas.onpointerdown = (e) => {
		if (action) return;
		canvas.setPointerCapture(e.pointerId);
		action =
			e.shiftKey || e.button === 1
				? "pan"
				: e.button === 2
					? "erase"
					: tools.mode;
		last = [e.offsetX, e.offsetY];
		const p = world(last);
		if (action === "erase") read().erase(p, p);
		else if (action !== "pan") points = [p];
		render();
	};
	canvas.onpointermove = (e) => {
		const cursor: Point = [e.offsetX, e.offsetY];
		const p = world(cursor);
		if (action === "pan") pan(cursor[0] - last[0], cursor[1] - last[1]);
		if (action === "line") points = [points[0], p];
		if (action === "pencil" && distance(points.at(-1)!, p) > 0.08)
			points.push(p);
		if (action === "erase") read().erase(world(last), p);
		last = cursor;
		if (action || tools.mode === "erase") render();
	};
	canvas.onlostpointercapture = () => {
		if (points.length > 1) read().draw(points);
		read().finish();
		action = undefined;
		points = [];
		render();
		changed();
	};
	return tools;
}
