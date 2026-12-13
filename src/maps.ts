import type { Point, Track } from "./track";
export const maps = [
	"First Ride",
	"The Gap",
	"High & Low",
	"Loop-de-Loop",
	"Stairway Hills",
];
export const zone = [-10, 0, 0, 6] as const;
export function terrain(track: Track, map: number, n: number) {
	const x = n * 120;
	function road(...points: Point[]) {
		track.draw(
			-1,
			points.map(([a, b]) => {
				if (!n || a === 0 || a === 120 || (map === 3 && a <= 54))
					return [a + x, b];
				const wave = Math.sin(n * 2.71 + a * 0.08);
				return [a + x + wave * 1.3, b + 0.9 * Math.sin(n * 1.5 + a * 0.095)];
			}),
		);
	}
	if (!n) road([-11, 9], [-11, 0], [0, 0]);
	if (map === 0) {
		road([0, 0], [10, 0], [18, 1], [24, 1]);
		road([32, 0], [43, -2], [51, -2], [67, 2], [75, 2], [83, 0], [88, 1]);
		road([96, -1], [104, -1], [115, 0], [120, 0]);
	} else if (map === 1) {
		road([0, 0], [8, 0], [26, -6], [35, -6], [42, -3]);
		road([61, -2], [73, -2], [83, 3], [92, 4]);
		road([103, 0], [120, 0]);
	} else if (map === 2) {
		road([0, 0], [11, 0], [19, 3], [25, 4], [35, 4]);
		road([42, 4], [63, 4], [72, 5]);
		road([79, 4], [91, 3], [96, 3]);
		road(
			[14, -1],
			[25, -5],
			[31, -5],
			[42, -2],
			[51, -6],
			[58, -6],
			[73, -2],
			[82, -4],
			[96, -4],
			[109, 0],
			[120, 0],
		);
	} else if (map === 3) {
		road([0, 0], [9, 0], [24, -6], [30, -6]);
		track.draw(-2, [
			[x + 30, -6],
			[x + 40, -6],
		]);
		const loop: Point[] = [];
		for (let i = 0; i <= 56; i++) {
			const a = (i * Math.PI) / 28;
			loop.push([40 + 5 * Math.sin(a) + (i * 3) / 56, -1 - 5 * Math.cos(a)]);
		}
		track.draw(
			-2,
			loop.slice(0, 29).map(([a, b]) => [a + x, b]),
		);
		track.draw(
			-3,
			loop.slice(28).map(([a, b]) => [a + x, b]),
		);
		track.draw(-3, [
			[x + 43, -6],
			[x + 54, -6],
		]);
		road([54, -6], [74, 1], [80, 3]);
		road([91, 0], [120, 0]);
	} else {
		road([0, 0], [9, 0], [15, 2], [20, 2]);
		road([24, 2], [33, 5], [39, 5]);
		road([45, 4], [55, 1], [61, 2]);
		road([68, 0], [78, -3], [84, -3], [92, 0]);
		road([99, 0], [104, 2], [114, 0], [120, 0]);
	}
}
