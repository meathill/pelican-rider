import { choose, mapName, options, tr, icon } from "./menu";
import { terrain } from "./maps";
import { Track, type Point } from "./track";
import { ink, colors } from "./bird";
import "./workshop.css";
export function preview(
	canvas: HTMLCanvasElement,
	lines: Point[][],
	color: string,
) {
	const c = canvas.getContext("2d")!;
	const flat = lines.flat();
	if (!flat.length) return;
	let xmin = Infinity,
		xmax = -Infinity,
		ymin = Infinity,
		ymax = -Infinity;
	for (const [x, y] of flat) {
		xmin = Math.min(xmin, x);
		xmax = Math.max(xmax, x);
		ymin = Math.min(ymin, y);
		ymax = Math.max(ymax, y);
	}
	const scale = Math.min(
		486 / Math.max(1, xmax - xmin),
		127 / Math.max(1, ymax - ymin),
	);
	c.lineCap = c.lineJoin = "round";
	c.translate(
		264 - (scale * (xmin + xmax)) / 2,
		88 + (scale * (ymin + ymax)) / 2,
	);
	for (const points of lines) {
		c.beginPath();
		for (const [x, y] of points) c.lineTo(x * scale, -y * scale);
		c.strokeStyle = color;
		c.lineWidth = 10;
		c.stroke();
		c.strokeStyle = ink;
		c.lineWidth = 4;
		c.stroke();
	}
}
export function pickMap(
	current: number,
	difficulty: number | undefined,
	select: (map: number, diff: number) => void,
) {
	const popup = document.createElement("dialog");
	popup.className = "picker";
	popup.setAttribute("aria-labelledby", "picker-title");
	let map = current;
	popup.innerHTML =
		'<h2 id="picker-title">' +
		choose("Choose a track", "选择地图") +
		'</h2><div class="tiles"></div><footer>' +
		(difficulty === undefined
			? ""
			: options(
					"difficulty",
					"diff",
					[tr("easy"), tr("normal"), tr("hard")],
					difficulty,
				)) +
		"<button data-cancel>" +
		tr("back") +
		'</button><button class="yellow" data-confirm>' +
		icon("check") +
		tr("done") +
		"</button></footer>";
	const grid = popup.querySelector<HTMLElement>(".tiles")!;
	function update() {
		for (const b of grid.querySelectorAll("button"))
			b.setAttribute("aria-pressed", String(Number(b.dataset.map) === map));
	}
	for (let i = 0; i < 6; i++) {
		const button = document.createElement("button");
		button.dataset.map = String(i);
		const image = document.createElement("canvas");
		image.width = 528;
		image.height = 176;
		if (i === 5) {
			const c = image.getContext("2d")!;
			c.fillStyle = ink;
			c.font = "104px sans-serif";
			c.textAlign = "center";
			c.fillText("?", 264, 130);
		} else {
			const track = new Track();
			terrain(track, i, 0);
			preview(
				image,
				[...track.lines.values()].slice(1).map((l) => l.points),
				[...colors, "#b783eb"][i],
			);
		}
		button.append(image, document.createTextNode(mapName(i)));
		button.onclick = () => {
			map = i;
			update();
		};
		grid.append(button);
	}
	update();
	popup.querySelector<HTMLButtonElement>("[data-cancel]")!.onclick = () =>
		popup.close();
	popup.querySelector<HTMLButtonElement>("[data-confirm]")!.onclick = () => {
		const diff = Number(
			popup.querySelector<HTMLSelectElement>("#diff")?.value ?? 1,
		);
		popup.close();
		select(map, diff);
	};
	popup.onclose = () => popup.remove();
	document.body.append(popup);
	popup.showModal();
	grid.querySelector<HTMLButtonElement>("[aria-pressed=true]")?.focus();
}
