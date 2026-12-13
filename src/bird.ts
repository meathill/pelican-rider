import type { Point } from "./track";
export type Pen = CanvasRenderingContext2D;
export type Doodle = { black: boolean; p: Point[] }[];
export const ink = "#192539",
	white = "#fffdf3",
	gold = "#ffca32",
	colors = ["#f14637", "#2886ed", "#26ac79", "#ff8830"];
const shapes = new Map<string, Path2D>();
export function paint(c: Pen, d: string, fill = "", width = 3, stroke = ink) {
	let p = shapes.get(d);
	if (!p) {
		p = new Path2D(d);
		shapes.set(d, p);
	}
	if (fill) {
		c.fillStyle = fill;
		c.fill(p);
	}
	if (width) {
		c.strokeStyle = stroke;
		c.lineWidth = width;
		c.stroke(p);
	}
}
export function oval(
	c: Pen,
	x: number,
	y: number,
	a: number,
	b: number,
	color: string,
	w = 0,
	line = ink,
) {
	c.beginPath();
	c.ellipse(x, y, a, b, 0, 0, Math.PI * 2);
	if (color) {
		c.fillStyle = color;
		c.fill();
	}
	if (w) {
		c.lineWidth = w;
		c.strokeStyle = line;
		c.stroke();
	}
}
export function poly(c: Pen, p: Point[], color: string, w: number) {
	if (!p.length) return;
	c.beginPath();
	c.moveTo(...p[0]);
	for (let i = 1; i < p.length; i++) c.lineTo(...p[i]);
	c.lineWidth = w;
	c.strokeStyle = color;
	c.stroke();
}
export function wheel(c: Pen, t: number, hue: string) {
	c.save();
	c.rotate(t);
	oval(c, 0, 0, 30, 30, "", 5.5);
	oval(c, 0, 0, 26, 26, "", 1.8, hue);
	c.globalAlpha *= 0.64;
	for (let i = 0; i < 8; i++) {
		c.rotate(Math.PI / 8);
		paint(c, "M-25 0L25 0", "", 0.85);
	}
	c.restore();
	paint(c, "M-27 -12 Q-22 -23 -12 -27 M-8 -29L-4 -29", "", 1.3, white);
	oval(c, 0, 0, 4, 4, white, 2);
}
export function bird(
	c: Pen,
	id: number,
	t: number,
	spin: number,
	doodle: Doodle = [],
	air = 0,
	crash = 0,
	face = false,
) {
	const hue = colors[id];
	c.save();
	c.lineJoin = c.lineCap = "round";
	const draw = (d: string, f = "", w = 3, s = ink) => paint(c, d, f, w, s);
	const line = (d: string, color = hue) => {
		draw(d, "", 7);
		draw(d, "", 3.3, color);
	};
	const flap = Math.sin(t * 9 + id);
	const cycle = (side: number): Point => [
		12 * Math.cos(spin) * side,
		27 + 12 * Math.sin(spin) * side,
	];
	function foot(side: number) {
		const [x, y] = cycle(side);
		const knee: Point = [x * 0.4 + 13, y * 0.45 - 9];
		const p: Point[] = [[-19, -15], knee, [x - 4, y - 4]];
		poly(c, p, ink, 7);
		poly(c, p, "#ffad24", 3);
		c.save();
		c.translate(x, y);
		draw(
			"M-7 -6 Q-12 0 -7 2 L12 2 Q15 0 10 -3 L2 -7 L0 -4 L-3 -7Z",
			"#ffa01b",
			2.6,
		);
		draw("M-6 4L9 4", "", 3);
		c.restore();
	}
	if (!face) {
		for (const x of [-60, 60]) {
			c.save();
			c.translate(x, 32);
			wheel(c, spin * 1.35, hue);
			c.restore();
		}
		draw("M-60 28L0 17 A10 10 0 0 1 0 37 L-60 36 Z", "", 1.7);
		if (!crash) foot(-1);
		line(
			"M-60 32 L-19 -10 L1 27 L-60 32 M1 27 L41 -10 L-19 -10 M60 32 L38 -21 L48 -29",
		);
		draw("M-19 -10L-24 -21 M-33 -21L-10 -22 M43 -26L54 -32", "", 6);
		oval(c, 0, 27, 9, 9, white, 3);
		oval(c, 0, 27, 5, 5, ink);
		poly(c, [cycle(-1), cycle(1)], ink, 3);
	}
	if (crash) {
		c.translate(-52 * crash, -65 * Math.sin(crash * Math.PI));
		c.rotate(-crash * 3);
	}
	if (!face) foot(1);
	c.translate(0, face ? 0 : flap * 1.5 - air * 3);
	if (id === 2) c.rotate(0.09);
	draw(
		"M-24 -58 Q-69 -46 -80 -71 L-72 -58 L-87 -60 Q-63 -33 -31 -37",
		"#dedfdc",
	);
	draw(
		"M-48 -52 Q-69 -11 -15 -14 Q19 -11 19 -43 Q6 -63 16 -96 L-2 -104 Q-20 -98 -11 -64 Q-37 -70 -48 -52Z",
		white,
	);
	draw(
		"M-46 -36 Q-40 -21 -12 -20 Q11 -22 12 -47 Q-9 -28 -46 -36",
		"#d4e1e7",
		0,
	);
	draw(
		"M-44 -44 Q-66 -43 -72 -54 Q-68 -40 -58 -40 Q-65 -39 -62 -37 Q-54 -30 -40 -33",
		white,
		2,
	);
	draw("M-37 -56Q-28 -66 -15 -61 M-43 -50l5 -4 M-42 -45l5 -4", "", 1.5);
	draw(
		"M-20 -53 Q-4 -55 16 -40 L46 -35 Q54 -35 51 -30 Q48 -25 43 -27 Q43 -20 36 -25 Q33 -20 27 -25 Q-7 -26 -26 -40",
		white,
	);
	draw("M-13 -36Q7 -28 29 -28L17 -32L-4 -36", "#c6d7e0", 0);
	draw("M30 -24l-4 -5 M39 -25l-5 -5", "", 1.6);
	c.save();
	c.translate(-5, -77);
	c.rotate(flap * 0.11);
	draw(
		"M0 0 C-29 -17 -46 5 -76 -15 L-68 -4 L-84 -2 C-51 20 -35 -1 -2 12Z",
		hue,
	);
	draw("M-69 -6Q-49 5 -29 -3", "", 2, white);
	draw("M-3 4Q-24 -1 -40 18 L-34 17L-37 24 Q-13 9 3 12Z", hue, 2.5);
	c.restore();
	draw("M-13 -83 Q0 -74 16 -78 L19 -64 Q-2 -59 -18 -71 Z", hue);
	draw("M-9 -76L5 -71", "", 1.8, white);
	c.translate(0, -air * 4);
	draw(
		"M-10 -84 Q-15 -98 -8 -113 L-19 -119 Q-8 -122 -1 -119 L-9 -130 Q4 -130 10 -126 Q36 -146 52 -118 Q61 -97 38 -86 Q21 -76 -10 -84Z",
		white,
	);
	draw("M-8 -96 Q-4 -84 13 -84 L-5 -85Z", "#d4e1e7", 0);
	c.save();
	c.translate(29, -100);
	c.rotate(air * 0.08 + flap * 0.02);
	draw("M-6 0 Q4 40 49 28 Q75 20 95 3 Q49 -1 -6 0Z", "#ff9628");
	draw("M3 7 Q20 31 48 22 Q63 19 80 8Z", "#ffb841", 0);
	draw(
		"M-6 -3 Q19 -20 85 -7 Q100 -4 97 7 Q97 12 92 13 L90 6 Q50 8 -6 3Z",
		gold,
	);
	draw("M21 -8Q50 -12 76 -6", "", 2.5, white);
	draw("M7 -4L12 -5 M15 15L18 18 M22 17L24 20", "", 1.7);
	c.restore();
	const blink = (t + id * 0.7) % 3.3 < 0.11;
	if (crash) draw("M15 -117l11 12M26 -117l-11 12", "", 4);
	else if (blink) draw("M13 -109q8 -5 17 0", "", 3);
	else {
		oval(c, 23, -111, 10, 11 + air * 3, white, 2.6);
		oval(c, 27, -110, 4.7, 6, ink);
		oval(c, 28, -112, 1.5, 1.5, white);
		draw(id === 3 ? "M9 -126L34 -116" : "M10 -125Q17 -131 25 -127", "", 3.4);
	}
	draw("M-1 -103l-2 4 M4 -102l-2 4 M9 -100l-2 4", "", 2, "#ef7766");
	if (id === 1) {
		draw("M-14 -119Q-16 -146 10 -148Q35 -152 43 -126L55 -125L54 -119Z", hue);
		draw("M8 -147Q18 -141 18 -126 M-10 -125L39 -125");
	} else if (id === 2) {
		draw("M-10 -114L15 -110", "", 8, hue);
		oval(c, 24, -111, 16, 15, "#52ded955", 5);
		draw("M16 -108l9 -12 M22 -106l8 -10", "", 2, white);
	} else if (id === 3) {
		draw(
			"M-13 -109Q-8 -148 31 -132L47 -122Q18 -127 -13 -109Z M-10 -114L-39 -125L-34 -118L-42 -110Z",
			hue,
		);
	}
	for (const d of doodle)
		poly(
			c,
			d.p.map(([x, y]) => [x * 220 - 90, y * 160 - 157]),
			d.black ? ink : hue,
			4,
		);
	c.restore();
}
