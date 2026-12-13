import { bird, ink, colors, type Doodle } from "./bird";
import type { Action } from "./match";
import { distance, clamp, type Point } from "./track";
export function sketch(id: number, art: Doodle, send: (a: Action) => void) {
	const canvas = document.querySelector<HTMLCanvasElement>("#art")!;
	const c = canvas.getContext("2d")!;
	let black = false,
		down = false;
	let draft = structuredClone(art);
	function render() {
		c.resetTransform();
		c.clearRect(0, 0, 440, 320);
		c.translate(180, 314);
		c.scale(2, 2);
		c.lineCap = c.lineJoin = "round";
		bird(c, id, 0, 0, draft, 0, 0, true);
	}
	render();
	canvas.onpointerdown = (e) => {
		canvas.setPointerCapture(e.pointerId);
		down = true;
		draft.push({ black, p: [] });
	};
	canvas.onpointermove = (e) => {
		if (!down) return;
		const a = canvas.getBoundingClientRect();
		const p: Point = [
			(e.clientX - a.left) / a.width,
			(e.clientY - a.top) / a.height,
		].map((x) => Math.round(clamp(x, 0, 1) * 1000) / 1000) as Point;
		const points = draft.at(-1)!.p;
		if (points.length && distance(points.at(-1)!, p) < 0.012) return;
		points.push(p);
		if (JSON.stringify(draft).length > 2048) {
			points.pop();
			return;
		}
		render();
	};
	canvas.onlostpointercapture = () => {
		down = false;
		send({
			type: "sketch",
			art: structuredClone(draft.filter((d) => d.p.length > 1)),
		});
	};
	document
		.querySelectorAll<HTMLButtonElement>("[data-color]")
		.forEach((b, i) => {
			b.style.background = i ? ink : colors[id];
			b.onclick = () => {
				black = !!i;
			};
		});
	document.getElementById("clear")!.onclick = () => {
		draft = [];
		render();
		send({ type: "sketch", art: [] });
	};
}
