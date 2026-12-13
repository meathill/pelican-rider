import { type Pen, ink, white, colors, bird, oval, gold, poly } from "./bird";
import { label, scenery, star } from "./paper";
import { choose, tr } from "./menu";
import type { Effect, Match, Rider } from "./match";
import { clamp, type Point } from "./track";
import { clock } from "./locale";
function tag(
	c: Pen,
	s: string,
	x: number,
	y: number,
	size: number,
	bg = white,
) {
	c.font = "700 " + size + "px Kalam,sans-serif";
	const w = c.measureText(s).width + 24;
	c.beginPath();
	c.roundRect(x - w / 2, y - size * 0.8, w, size * 1.6, 8);
	c.fillStyle = bg;
	c.fill();
	c.lineWidth = 2.6;
	c.strokeStyle = ink;
	c.stroke();
	label(c, s, x, y + 2, size);
}
export class View {
	x = 0;
	y = 0;
	zoom = 1;
	scale = 42;
	w = 1440;
	h = 880;
	freeze = false;
	start = performance.now();
	fx: { x: number; y: number; e: Effect; t: number; id: number }[] = [];
	speaking = new Set<number>();
	sx(x: number) {
		return 720 + (x - this.x) * this.scale;
	}
	sy(y: number) {
		return 440 - (y - this.y) * this.scale;
	}
	world(x: number, y: number): Point {
		return [(x - 720) / this.scale + this.x, (440 - y) / this.scale + this.y];
	}
	add(r: Rider, e: Effect) {
		if (!r) return;
		this.fx.push({ x: r.x, y: r.y, e, t: performance.now(), id: r.id });
	}
	render(c: Pen, m: Match, id: number, t: number) {
		const r = m.riders[id],
			prep = m.phase === "prep";
		const f = clamp((t - this.start) / 500, 0, 1);
		if (!this.freeze) {
			this.scale = (prep ? 42 : 36) * this.zoom * (1 + 0.32 * (1 - f) ** 2);
			this.x +=
				((prep ? 1 : r.x + 7 + clamp(r.vx * 0.2, 0, 4)) - this.x) *
				(prep ? 0.12 : 0.16);
			this.y +=
				((prep ? 2.5 : clamp(r.y + 2, m.map === 0 && r.x < 42 ? -1 : -6, 120)) -
					this.y) *
				0.08;
		}
		scenery(c, this.x * 9, m.map);
		if (prep) {
			const x = this.sx(-10),
				y = this.sy(6);
			c.fillStyle = "#ffdd562b";
			c.fillRect(x, y, this.scale * 10, this.scale * 6);
			c.setLineDash([10, 7]);
			c.strokeStyle = "#24344d";
			c.lineWidth = 3;
			c.strokeRect(x, y, this.scale * 10, this.scale * 6);
			c.setLineDash([]);
			label(c, choose("START", "起跑区"), x + 54, y - 24, 26);
		}
		const l = this.world(720 - this.w / 2, 440 + this.h / 2),
			u = this.world(720 + this.w / 2, 440 - this.h / 2);
		for (const line of m.track.query(l, u, 1)) {
			const p = line.points.map(([x, y]) => [this.sx(x), this.sy(y)] as Point);
			const col = colors[line.owner] ?? "#49505b";
			c.lineCap = c.lineJoin = "round";
			poly(c, p, col, Math.max(3, this.scale * 0.13));
			c.globalAlpha = 0.63;
			poly(
				c,
				p.map(([x, y], i) => [x + 1, y + 4 + (i % 2) * 2]),
				col,
				1.4,
			);
			if (line.owner < 0)
				for (let j = 1; j < p.length; j++) {
					const [a, b] = p[j - 1],
						[d, e] = p[j];
					if (d - a < 28) continue;
					for (let x = a + 11; x < d; x += 15) {
						const y = b + ((e - b) * (x - a)) / (d - a);
						poly(
							c,
							[
								[x, y + 4],
								[x - 8, y + 15 + Math.sin(x - a) * 3],
							],
							"#747574",
							1.6,
						);
					}
				}
			c.globalAlpha = 1;
		}
		if (!prep && m.map === 0) {
			if (r.x < 35 && !Number.isFinite(m.ground(28, 2, 7))) {
				c.save();
				c.lineDashOffset = -t * 0.04;
				c.setLineDash([9, 12]);
				const a = this.sx(24),
					b = this.sx(32);
				poly(
					c,
					[
						[a, this.sy(1)],
						[b, this.sy(0)],
					],
					colors[id],
					3,
				);
				c.setLineDash([]);
				oval(c, a, this.sy(1), 8, 8, white, 3, colors[id]);
				oval(c, b, this.sy(0), 8, 8, white, 3, colors[id]);
				const u = (t % 1500) / 1500;
				oval(c, a + u * (b - a), this.sy(1 - u), 7, 7, gold, 2);
				c.restore();
			}
			const hints = [
				choose("Draw a bridge!", "画一座桥！"),
				choose("Space to hop", "空格跳跃"),
				choose("Right click to erase", "右键擦除"),
			];
			[28, 65, 105].forEach((x, i) => {
				if (this.sx(x) > 100 && (m.tick < 2100 || (i === 0 && r.x < 32)))
					label(c, hints[i], this.sx(x), this.sy(6), 26, "#275988");
			});
		}
		const edges = [0, 0];
		const all = m.riders.filter((o) => o !== r);
		all.push(r);
		for (const o of all) {
			const x = this.sx(o.x),
				y = this.sy(o.y),
				s = this.scale / 74;
			if (o !== r && (x < 60 || x > 1380 || y < 70 || y > 840)) {
				const xx = clamp(x, 86, 1350),
					yy = 320 + edges[Number(x > 720)]++ * 132;
				tag(
					c,
					(x < 720 ? "◀ " : "") +
						Math.round(Math.abs(r.x - o.x)) +
						"m" +
						(x >= 720 ? " ▶" : ""),
					xx,
					yy,
					17,
				);
				this.avatar(c, o, xx, yy - 45, 0.28);
				continue;
			}
			if (o !== r && !prep && Math.abs(r.x - o.x) < 2.5) c.globalAlpha = 0.48;
			c.save();
			c.translate(x, y);
			c.rotate(-o.angle);
			c.scale(s, s);
			const landed = this.fx.findLast((a) => a.e === "land" && a.id === o.id);
			if (landed) {
				const k = clamp((t - landed.t) / 210, 0, 1);
				c.scale(1, 1 - 0.15 * Math.sin(k * Math.PI));
			}
			if (o.vx > 12 && !o.down) {
				for (let k = 0; k < 3; k++)
					poly(
						c,
						[
							[-104, -k * 23],
							[-131 - Math.sin(t * 0.016 + k) * 16, -k * 23],
						],
						ink,
						2,
					);
			}
			bird(
				c,
				o.id,
				t * 0.001,
				o.spin,
				o.art,
				Math.min(1, o.air / 18),
				o.down ? Math.min(1, (150 - o.down) / 27) : 0,
			);
			c.restore();
			const name = o === r ? tr("you") : o.name;
			if (o === r || prep || Math.abs(o.x - r.x) > 3)
				tag(
					c,
					(this.speaking.has(o.id) ? "◉ " : "") + name,
					x,
					y - 175 * s - 11,
					18,
					colors[o.id] + "ee",
				);
			c.globalAlpha = 1;
		}
		this.effects(c, t, id);
		this.hud(c, m, r);
	}
	avatar(c: Pen, r: Rider, x: number, y: number, s: number) {
		c.save();
		c.translate(x - 32 * s, y + 102 * s);
		c.scale(s, s);
		bird(c, r.id, 1, 0, r.art, 0, 0, true);
		c.restore();
	}
	effects(c: Pen, t: number, id: number) {
		this.fx = this.fx.filter((a) => t - a.t < 1000);
		for (const a of this.fx) {
			const f = Math.max(0, t - a.t) / 1000,
				x = this.sx(a.x),
				y = this.sy(a.y);
			c.globalAlpha = 1 - f * f;
			if (a.e === "land" || a.e === "crash" || a.e === "fall") {
				for (let j = 0; j < 6; j++) {
					const px = x + Math.sin(j * 4) * 120 * f,
						py = y - 200 * f + 250 * f * f + j * 3;
					if (a.e === "land") oval(c, px, py + 34, 10 * f, 6 * f, "#aca59588");
					else if (j % 2) star(c, px, py, 10);
					else {
						c.save();
						c.translate(px, py);
						c.rotate(j + f * 5);
						oval(c, 0, 0, 5, 14, white, 1.5);
						poly(
							c,
							[
								[0, -9],
								[0, 18],
							],
							ink,
							1.5,
						);
						c.restore();
					}
				}
			} else if (a.e !== "jump" && (a.id === id || a.e === "cut"))
				tag(
					c,
					tr(a.e),
					clamp(x + 65, 130, 1310),
					clamp(y - 128 - f * 70, 180, 710),
					24,
					gold,
				);
			c.globalAlpha = 1;
		}
	}
	hud(c: Pen, m: Match, r: Rider) {
		const prep = m.phase === "prep";
		tag(
			c,
			prep ? tr("ready") + "  " + m.time : clock(m.time),
			720,
			64,
			39,
			m.time <= 15 ? colors[0] : gold,
		);
		if (prep) tag(c, tr("place"), 720, 132, 24);
		else {
			poly(
				c,
				[
					[480, 123],
					[960, 123],
				],
				ink,
				3,
			);
			const max = Math.max(50, m.order()[0].best);
			for (const o of m.riders) {
				const x = 480 + (480 * Math.max(0, o.x)) / max;
				oval(c, x, 123, 8, 8, colors[o.id], 2);
				poly(
					c,
					[
						[480 + (480 * o.best) / max, 109],
						[480 + (480 * o.best) / max, 116],
					],
					colors[o.id],
					3,
				);
			}
			if (m.tick < 956)
				label(c, tr("start"), 720, 265, 98, colors[0], "Lilita One");
		}
		const order = m.order();
		c.fillStyle = "#fffdf3dd";
		c.beginPath();
		c.roundRect(86, 32, 300, 196, 14);
		c.fill();
		order.forEach((o, i) => {
			const y = 62 + 46 * i;
			if (r === o)
				poly(
					c,
					[
						[102, y + 5],
						[368, y + 5],
					],
					"#ffde65",
					28,
				);
			this.avatar(c, o, 146, y - 4, 0.31);
			label(c, String(i + 1), 106, y, 20);
			label(
				c,
				(this.speaking.has(o.id) ? "◉ " : "") +
					(o === r ? tr("you") : o.name).slice(0, 8),
				186,
				y,
				20,
				ink,
				"Kalam",
				"left",
			);
			label(
				c,
				o.best.toFixed(1) + " m",
				372,
				y,
				21,
				i === 0 && m.time <= 15 ? "#ca3621" : ink,
				"Kalam",
				"right",
			);
		});
		tag(
			c,
			(r.earned - r.spent).toFixed(1) + " / " + r.earned.toFixed(1) + " m",
			527,
			826,
			22,
		);
	}
}
