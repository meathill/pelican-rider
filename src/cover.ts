import {
	bird,
	ink,
	white,
	colors,
	gold,
	paint,
	poly,
	oval,
	type Pen,
} from "./bird";
import { cloud, label, plane, star } from "./paper";
import { Track, type Point } from "./track";
import { Bike } from "./bike";
function logo(c: Pen) {
	c.save();
	c.translate(371, 243);
	c.rotate(-0.092);
	c.lineJoin = "round";
	function word(s: string, y: number, size: number, color: string) {
		c.font = size + 'px "Lilita One",sans-serif';
		c.textBaseline = "middle";
		c.textAlign = "center";
		c.save();
		c.translate(0, y);
		c.transform(1, 0, -0.075, 1, 0, 0);
		for (const [dy, w, col] of [
			[8, 26, white],
			[11, 15, ink],
			[6, 15, ink],
			[0, 14, ink],
		] as const) {
			c.lineWidth = w;
			c.strokeStyle = col;
			c.strokeText(s, 0, dy);
		}
		c.fillStyle = color;
		c.fillText(s, 0, 0);
		c.restore();
	}
	word("PELICAN", -49, 137, white);
	word("RIDER", 76, 170, colors[0]);
	paint(
		c,
		"M-212 151 Q-10 130 204 150 L133 152 Q157 155 184 160 Q-27 146 -221 161Z",
		ink,
		0,
	);
	c.restore();
}
export class Cover {
	track = new Track();
	bikes: Bike[] = [];
	tick = 0;
	bridge = 0;
	constructor() {
		this.reset();
	}
	reset() {
		this.tick = 0;
		this.track = new Track();
		this.track.draw(-1, [
			[-3, 0],
			[2, 0],
			[4, 1],
		]);
		this.track.draw(1, [
			[4, 1],
			[8, 0.2],
		]);
		this.bridge = this.track.serial;
		this.track.draw(-1, [
			[8, 0.2],
			[11, 0],
			[14, 2],
		]);
		this.bikes = [0, 1, 2, 3].map(
			(i) => new Bike(this.track, [1 - i * 0.8, 1 + i * 1.5]),
		);
	}
	step() {
		if (++this.tick < 360) return;
		if (this.tick > 540) {
			this.reset();
			return;
		}
		if (this.tick === 427 && this.track.lines.has(this.bridge))
			this.track.change(this.bridge);
		if (this.tick === 463)
			this.track.draw(1, [
				[4, 1],
				[6, 0.8],
				[8, 0.2],
			]);
		for (const b of this.bikes) b.drive(0, false);
		this.track.world.step(1 / 60);
	}
	point(x: number, y: number): Point {
		return [(x - 700) / 63, (715 - y) / 63];
	}
	render(c: Pen, t: number, zh: boolean) {
		c.save();
		c.lineJoin = c.lineCap = "round";
		cloud(c, 766, 175, 0.82);
		cloud(c, 1305, 270, 1.14);
		cloud(c, 121, 100, 0.54);
		plane(c, 1010, 106, 0.85);
		c.save();
		c.translate(1160, 326);
		c.globalAlpha = 0.72;
		oval(c, 0, 0, 125, 125, "#ffdb55");
		c.rotate(-0.3);
		for (let i = 0; i < 15; i++) {
			c.rotate(0.419);
			poly(
				c,
				[
					[0, 143],
					[0, 166 + (i % 3) * 8],
				],
				"#f9ab23",
				6,
			);
		}
		c.restore();
		paint(
			c,
			"M1258 155q14 -9 27 4q2 -17 22 -21 M1300 183q14 -9 24 2q2 -15 20 -18 M636 250l26 -15 M643 269l38 -6 M642 288l25 4",
			"",
			4,
		);
		star(c, 650, 87, 18);
		star(c, 114, 369, 14);
		star(c, 1334, 475, 16);
		logo(c);
		// 两侧断崖，纸边用短排线压暗
		c.save();
		c.translate(700, 715);
		paint(
			c,
			"M-102 184L-69 86L-44 98L-18 29L3 0L127 0L252 -63L233 -22L240 16L201 42L211 89L151 115L149 208Z",
			"#f2e9d4",
			3,
		);
		paint(
			c,
			"M504 -13L694 -35L815 -104L810 203L531 212L555 122L524 84L544 37Z",
			"#f2e9d4",
			3,
		);
		for (let i = 0; i < 12; i++) {
			const x = i * 17 + 4,
				y = Math.min(0, (126 - x) * 0.5);
			poly(
				c,
				[
					[x, 8 + y],
					[x - 21, 33 + y + (i % 3) * 5],
				],
				"#958f85",
				1.8,
			);
			poly(
				c,
				[
					[x + 543, -8 - x * 0.1],
					[x + 526, 15 - x * 0.1 + (i % 4) * 5],
				],
				"#958f85",
				1.8,
			);
		}
		paint(
			c,
			"M-153 87Q-109 84 0 0L126 0L252 -63 M-151 102Q-63 65 -18 25M504 -13Q720 24 891 -146",
			"",
			6,
		);
		paint(c, "M-154 104Q-70 86 -13 37 M532 0Q613 9 688 -13", "", 2);
		paint(
			c,
			"M265 135 Q277 119 288 135T311 135 M380 102 Q392 86 404 102T428 102 M310 170Q322 154 334 170T359 170",
			"",
			3,
			"#499dca",
		);
		c.restore();
		for (const l of this.track.lines.values())
			if (l.owner >= 0) {
				const points = l.points.map(
					([x, y]) => [700 + x * 63, 715 - y * 63] as Point,
				);
				poly(c, points, colors[l.owner], 6);
				poly(
					c,
					points.map(([x, y]) => [x + 3, y + 6]),
					colors[l.owner],
					1.5,
				);
			}
		const f = Math.min(
			1,
			Math.max(0, (this.tick - 360) / 23, (this.tick - 518) / 22),
		);
		if (this.tick >= 360) {
			c.save();
			c.beginPath();
			c.rect(575, 100, 990, 820);
			c.clip();
			c.globalAlpha = Math.min(
				1,
				(this.tick - 360) / 15,
				(540 - this.tick) / 20,
			);
			this.bikes.forEach((b, i) => {
				const p = b.frame.getPosition();
				c.save();
				c.translate(700 + p.x * 63, 715 - p.y * 63);
				c.rotate(-b.frame.getAngle());
				c.scale(0.85, 0.85);
				bird(c, i, t, -b.wheels[0].getAngle(), [], 0.2, b.hit ? 0.8 : 0);
				c.restore();
			});
			c.restore();
		}
		c.save();
		c.globalAlpha = 1 - f + Math.max(0, (this.tick - 518) / 22);
		function pose(i: number, x: number, y: number, s: number, a: number) {
			c.save();
			c.translate(x, y + Math.sin(t * 4 + i) * s * 3);
			c.rotate(a);
			c.scale(s, s);
			bird(c, i, t, t * (i + 3), [], i === 0 ? 0.8 : 0.1);
			c.restore();
		}
		pose(1, 779, 652, 0.89, -0.12);
		pose(2, 1242, 628, 0.87, 0.21);
		pose(3, 647, 724, 0.59, -0.53);
		paint(
			c,
			"M654 404l144 -19 M739 410l105 -13 M685 435l80 -9M612 482l111 -17M675 497l65 -13 M1170 531l-92 55M1110 549l-60 37 M765 285l-29 -18M774 268l-18 -31M792 264l-4 -18",
			"",
			3.5,
		);
		c.globalAlpha = 1;
		pose(0, 994, 450, 1.93, -0.24);
		star(c, 712, 336, 11);
		star(c, 1212, 454, 12);
		c.restore();
		c.save();
		c.translate(976, 804);
		c.rotate(0.04);
		label(c, zh ? "试试画条路！" : "Draw a track!", 0, 0, 26);
		paint(c, "M98 -4Q135 -26 126 -86L119 -69M126 -86L140 -65", "", 3);
		c.restore();
		c.restore();
	}
}
