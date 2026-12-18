import { bird } from "./bird";
import { PALETTE, isDoodle, eraseInk, loadArt, type Doodle } from "./doodle";
import { clamp, distance, type Point } from "./track";
import { tr, choose, icon } from "./menu";
import { storage } from "./storage";
import type { Action } from "./match";
export function artPanel() {
	return (
		'<aside class="sketch"><h3>' +
		tr("sketch") +
		'</h3><canvas id="art" width="440" height="320"></canvas><div class="row inks">' +
		PALETTE.map(
			(h, i) =>
				'<button aria-label="' +
				choose("Color ", "颜色 ") +
				(i + 1) +
				'" style="--hue:' +
				h +
				'" data-color="' +
				i +
				'"></button>',
		).join("") +
		'</div><div class="row"><button data-color="-1">' +
		icon("eraser") +
		tr("erase") +
		'</button><button id="undo-art">' +
		choose("Undo", "撤销") +
		'</button><button id="clear">' +
		tr("clear") +
		'</button></div><small id="save-art"></small></aside>'
	);
}
export class Sketch {
	art: Doodle = loadArt();
	history: Doodle[] = [];
	color = 0;
	finish?: () => void;
	mount(id: number, send: (a: Action) => void) {
		const canvas = document.querySelector<HTMLCanvasElement>("#art")!;
		const c = canvas.getContext("2d")!;
		const undo = document.querySelector<HTMLButtonElement>("#undo-art")!;
		const message = document.querySelector<HTMLElement>("#save-art")!;
		const colors = document.querySelectorAll<HTMLButtonElement>("[data-color]");
		const render = (draft = this.art) => {
			c.resetTransform();
			c.clearRect(0, 0, 440, 320);
			c.translate(180, 314);
			c.scale(2, 2);
			c.lineCap = c.lineJoin = "round";
			bird(c, id, 0, 0, draft, 0, 0, true);
			undo.disabled = !this.history.length;
			for (const b of colors)
				b.setAttribute(
					"aria-pressed",
					String(Number(b.dataset.color) === this.color),
				);
		};
		const commit = (draft: Doodle, keep = true) => {
			if (!isDoodle(draft)) {
				message.textContent = choose(
					"Drawing full · erase a little",
					"画布已满，请擦除一些笔画",
				);
				render();
				return;
			}
			if (keep) this.history.push(this.art);
			if (this.history.length > 40) this.history.shift();
			this.art = draft;
			message.textContent = storage.setItem("doodle", JSON.stringify(draft))
				? choose("Saved on this device", "已保存在本机")
				: choose("This session only", "仅本页有效");
			send({ type: "sketch", art: draft });
			render();
		};
		for (const b of colors)
			b.onclick = () => {
				this.color = Number(b.dataset.color);
				render();
			};
		undo.onclick = () => {
			const old = this.history.pop();
			if (old) commit(old, false);
		};
		document.getElementById("clear")!.onclick = () => commit([]);
		function point(e: PointerEvent): Point {
			const box = canvas.getBoundingClientRect();
			return [
				Math.round(clamp((e.clientX - box.left) / box.width, 0, 1) * 440),
				Math.round(clamp((e.clientY - box.top) / box.height, 0, 1) * 320),
			];
		}
		canvas.oncontextmenu = (e) => e.preventDefault();
		canvas.onpointerdown = (e) => {
			if (this.finish) return;
			canvas.setPointerCapture(e.pointerId);
			const color = e.button === 2 ? -1 : this.color;
			let last = point(e);
			const p = [last];
			let draft =
				color < 0
					? eraseInk(this.art, last, last)
					: [...this.art, { color, p }];
			canvas.onpointermove = (event) => {
				const next = point(event);
				if (distance(last, next) < 3) return;
				if (color < 0) draft = eraseInk(draft, last, next);
				else p.push(next);
				last = next;
				render(draft);
			};
			this.finish = () => {
				this.finish = undefined;
				canvas.onpointermove = null;
				if (p.length === 1 && color >= 0)
					p.push([clamp(last[0] + 1, 0, 440), last[1]]);
				commit(draft);
			};
			render(draft);
		};
		canvas.onlostpointercapture = () => this.finish?.();
		render();
	}
}
