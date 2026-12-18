import { paper, setIcon } from "./paper";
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
