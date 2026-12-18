import type { Match, Rider } from "./match";
export function think(m: Match, r: Rider) {
	const { id, x, y } = r,
		k = m.keys[id],
		delay = [36, 21, 9][m.difficulty];
	k.lean = Math.abs(r.angle) > 0.15 ? -Math.sign(r.angle) * 0.45 : 0;
	if (m.map === 3 && x % 120 > 18 && x % 120 < 57) {
		k.lean = 0;
		return;
	}
	if ((m.tick - Math.floor(m.tick / 5) + id * 7) % delay !== 0) return;
	if (k.stuck > 40) {
		m.act(id, { type: "erase", a: [x + 1, y - 0.45], b: [x + 2, y + 1] });
		k.hop = true;
	}
	if ((!m.course && m.tick < 1020) || (m.map === 0 && x < 19 && m.tick < 1200))
		return;
	let h = m.ground(x, y, 8);
	if (!Number.isFinite(h)) return;
	for (let j = 1; j <= (id === 1 ? 17 : 11); j++) {
		const next = m.ground(x + j, h, 4);
		if (!Number.isFinite(next)) {
			let end = j + 1,
				other = -Infinity;
			for (; end <= j + 25; end++) {
				other = m.ground(x + end, h + 5, 15);
				if (Number.isFinite(other)) break;
			}
			if (!Number.isFinite(other)) {
				if (m.course && x + j >= m.end && j <= [7, 10, 14][m.difficulty]) {
					const a = x + j - 1;
					const span = [6, 9, 12][m.difficulty];
					const rise = (m.random() - 0.5) * (2 - m.difficulty);
					m.act(id, {
						type: "draw",
						points: [
							[a - 0.2, h],
							[a + span / 2, h + rise],
							[a + span, h],
						],
					});
				}
				break;
			}
			if (
				id === 1 &&
				r.falls === 0 &&
				Math.floor((x + j) / 30) % 4 === 2 &&
				j > 3
			)
				break;
			if (id !== 1 && j > 6) break;
			const a = x + j - 1,
				b = x + end;
			if (id === 2 && end - j > 4 && m.random() < 0.45) {
				m.act(id, {
					type: "draw",
					points: [
						[a - 3, h - 0.15],
						[a + 1, h + 1.5],
					],
				});
			} else
				m.act(id, {
					type: "draw",
					points: [
						[a, h],
						[
							(a + b) / 2,
							(h + other) / 2 + m.random() * (2 - m.difficulty) * 0.7,
						],
						[b, other],
					],
				});
			break;
		}
		if (next - h > 0.72 && j <= 4) k.hop = true;
		h = next;
	}
	if (
		id !== 3 ||
		m.tick < 1500 ||
		m.tick - k.last < [700, 510, 380][m.difficulty]
	)
		return;
	const lead = m.order()[0];
	if (lead === r || lead.down || lead.x - x > 25) return;
	const a = lead.x + 7,
		z = m.ground(a, lead.y, 6);
	if (!Number.isFinite(z)) return;
	k.last = m.tick;
	if (m.random() < 0.5) m.act(id, { type: "erase", a: [a, z], b: [a + 3, z] });
	else
		m.act(id, {
			type: "draw",
			points: [
				[a, z],
				[a + 1, z + 0.94],
				[a + 3, z],
			],
		});
}
