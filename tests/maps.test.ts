import { expect, it } from "vitest";
import { Match } from "../src/match";
it.each([0, 1, 2, 3, 4])(
	"全场 AI 地图 %i",
	(map) => {
		for (const seed of [7, 31]) {
			const m = new Match(map, 1, seed);
			m.riders[0].ai = true;
			for (let i = 0; i < 8100; i++) m.step();
			console.log(
				map,
				m.riders.map((r) => [Math.round(r.best), r.falls]),
			);
			expect(m.order()[0].best).toBeGreaterThan(150);
		}
	},
	20000,
);
