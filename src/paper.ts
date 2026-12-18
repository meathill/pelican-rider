import { bird } from "./bird";
import { ink, oval, paint, poly, white, gold, type Pen } from "./bird";
export const sheet = document.createElement("canvas");
export function paper(w: number, h: number, d: number) {
	const c = sheet.getContext("2d")!;
	sheet.width = w * d;
	sheet.height = h * d;
	c.scale(d, d);
	c.fillStyle = "#fcf8eb";
	c.fillRect(0, 0, w, h);
	const gap = Math.max(23, Math.min(w / 42, h / 26));
	c.beginPath();
	for (let x = 0; x < w; x += gap) {
		c.moveTo(x, 0);
		c.lineTo(x, h);
	}
	for (let y = 0; y < h; y += gap) {
		c.moveTo(0, y);
		c.lineTo(w, y);
	}
	c.lineWidth = 1;
	c.strokeStyle = "#83b9db55";
	c.stroke();
	poly(
		c,
		[
			[gap * 2, 0],
			[gap * 2, h],
		],
		"#e57b7d88",
		1.8,
	);
	const g = c.createLinearGradient(0, 0, 18, 0);
	g.addColorStop(0, "#62451c24");
	g.addColorStop(1, "#62451c00");
	c.fillStyle = g;
	c.fillRect(0, 0, 18, h);
	for (let y = gap * 1.6; y < h; y += gap * 3.5) {
		oval(c, gap * 0.9, y + 2, 8, 8, white);
		oval(c, gap * 0.9, y, 8, 8, "#a89c85");
		oval(c, gap * 0.9 + 1, y + 1, 7, 7, "#d5ccbb");
	}
	c.fillStyle = "#6035000b";
	for (let i = 0; i < (w * h) / 8; i++)
		c.fillRect(Math.random() * w, Math.random() * h, 1.2, 1.1);
}
export function label(
	c: Pen,
	str: string,
	x: number,
	y: number,
	size: number,
	color = ink,
	font = "Kalam",
	align: CanvasTextAlign = "center",
) {
	c.textAlign = align;
	c.textBaseline = "middle";
	c.fillStyle = color;
	c.font =
		(font === "Kalam" ? "700 " : "") +
		size +
		'px "' +
		font +
		'","PingFang SC",sans-serif';
	c.fillText(str, x, y);
}
export function star(c: Pen, x: number, y: number, r: number) {
	c.save();
	c.translate(x, y);
	c.scale(r / 20, r / 20);
	c.rotate(0.26);
	paint(
		c,
		"M0 -24L6 -7L24 -6L10 5L15 23L0 13L-15 23L-10 5L-23 -6L-6 -7Z",
		gold,
		3.5,
	);
	c.restore();
}
export function cloud(c: Pen, x: number, y: number, s: number) {
	c.save();
	c.translate(x, y);
	c.scale(s, s);
	paint(
		c,
		"M-78 0 Q-82 -22 -51 -24 C-48 -59 6 -65 17 -32 Q48 -42 53 -17 Q85 -18 78 -2Z",
		"#fffef4",
		2.6,
		"#84a6bb",
	);
	paint(
		c,
		"M-65 8L24 8M41 8h15 M-3 14h17 M-41 -30 Q-33 -45 -13 -44",
		"",
		2,
		"#84a6bb",
	);
	c.restore();
}
export function plane(c: Pen, x: number, y: number, s: number) {
	c.save();
	c.translate(x, y);
	c.scale(s, s);
	paint(c, "M-47 -12 L50 -36 L2 28 L-6 9 L-20 18 L-19 -2Z", white, 3);
	paint(c, "M-19 -2L50 -36L-6 9L-20 18Z", "#b9dced", 2.5);
	c.setLineDash([8, 9]);
	paint(
		c,
		"M-32 12 C-142 110 -195 -18 -121 -15 Q-69 -15 -116 31 Q-153 70 -234 39",
		"",
		2.4,
	);
	c.restore();
}
export function scenery(c: Pen, offset: number, map: number) {
	c.save();
	c.globalAlpha = 0.46;
	for (let i = -1; i < 6; i++) {
		const x = i * 680 - (offset % 1360);
		cloud(c, x + 370, 210 + Math.sin(i) * 49, 1.1);
		if (i % 2) plane(c, x + 135, 325, 0.72);
		if (i % 2 === 0) {
			label(c, "π ≈ 3.14", x + 210, 650, 32, "#91a7b1");
			continue;
		}
		c.save();
		c.translate(x + 440, 595);
		const path =
			[
				"M-80 0L-13 -25L-3 -141L29 -141L41 -27L110 0 M-11 -120H38V-143H-11Z M-3 -143V-173H29V-143 M-10 -172L12 -198L35 -172Z M-1 -90L32 -115 M-5 -55L36 -80 M-110 9H130M-160 25Q-120 5 -80 25T0 25T80 25T160 25",
				"M-160 0L-104 -142L-66 -148L-47 -46L-8 -65L45 -210L73 -213L115 -70L160 0 M-90 -114L-82 -63M60 -178L46 -118",
				"M-130 -12H110L75 26H-80Z M-30 -12V-180L84 -33H-30 M-39 -40H-106L-39 -144Z M-160 40Q-120 20 -80 40T0 40T80 40T160 40",
				"M-65 0L0 -110L65 0Z M0 -110V-210M0 -110L100 -110M0 -110L-100 -110M0 -110L66 -186M0 -110L-66 -186",
				"M-40 -70V-190L65 -215V-105 M-40 -166L65 -191 M-115 -10Q-66 -66 -13 -26T135 -70",
			][map] ?? "";
		paint(c, path, "", 3, "#85a6bb");
		if (map === 3) oval(c, 0, -110, 100, 100, "", 3, "#85a6bb");
		if (map === 4) {
			oval(c, -56, -70, 18, 13, "#85a6bb");
			oval(c, 49, -105, 18, 13, "#85a6bb");
		}
		c.restore();
		label(c, "v = d / t", x + 180, 700, 32, "#91a7b1");
	}
	c.restore();
}

export function setIcon() {
	const favicon = document.createElement("canvas");
	favicon.width = favicon.height = 64;
	const fc = favicon.getContext("2d")!;
	fc.translate(15, 80);
	fc.scale(0.5, 0.5);
	bird(fc, 0, 1, 1, [], 0, 0, true);
	const link = document.createElement("link");
	link.rel = "icon";
	link.href = favicon.toDataURL();
	document.head.append(link);
}
