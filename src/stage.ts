import type { Match } from "./match";
import type { View } from "./view";
import type { Cover } from "./cover";
import type { Party } from "./party";
import { colors, type Pen } from "./bird";
import { paper, setIcon, sheet } from "./paper";
import { main } from "./menu";
const canvas = document.querySelector("canvas")!,
	c = canvas.getContext("2d")!;
export const stage = { canvas, c, dpr: 1, scale: 1 };
let notice = 0;

setIcon();
function resize() {
	const scale = (stage.scale = Math.min(innerWidth / 1440, innerHeight / 880));
	const dpr = (stage.dpr = Math.min(devicePixelRatio, 2));
	main.style.setProperty("--scale", String(scale));
	canvas.width = innerWidth * dpr;
	canvas.height = innerHeight * dpr;
	paper(innerWidth, innerHeight, dpr);
}
window.onresize = resize;
resize();
export function notify(message: string) {
	const n =
		document.querySelector(".note") ??
		main.appendChild(document.createElement("div"));
	n.className = "note";
	n.textContent = message;
	clearTimeout(notice);
	notice = window.setTimeout(() => n.remove(), 2300);
}
export function renderStage(
	m: Match | undefined,
	view: View,
	seat: number,
	t: number,
	party: Party | undefined,
	draw: (c: Pen) => void,
	cover: Cover,
	zh: boolean,
) {
	const { scale, dpr } = stage;
	c.resetTransform();
	c.drawImage(sheet, 0, 0);
	c.setTransform(
		dpr * scale,
		0,
		0,
		dpr * scale,
		dpr * (innerWidth / 2 - 720 * scale),
		dpr * (innerHeight / 2 - 440 * scale),
	);
	c.save();
	if (m) {
		view.w = innerWidth / scale;
		view.h = innerHeight / scale;
		view.speaking.clear();
		party?.players.forEach((p, i) => {
			if (party?.voice?.active(i === seat ? "self" : p.id))
				view.speaking.add(i);
		});
		view.render(c, m, seat, t);
		draw(c);
		if (m.phase === "result")
			for (let i = 0; i < 80; i++) {
				c.fillStyle = colors[i % 4];
				c.fillRect((i * 137) % 1440, (i * 51 + t * 0.1) % 900, 8, 15);
			}
	} else cover.render(c, t * 0.001, zh);
	c.restore();
}
