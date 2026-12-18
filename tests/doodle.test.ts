import { it, expect } from "vitest";
import { accept } from "../src/protocol";
import { eraseInk, type Doodle } from "../src/doodle";
it("涂鸦擦除只影响笔尖附近，保留笔画颜色和原稿", () => {
	const ink: Doodle = [
		{
			color: 2,
			p: [
				[0, 100],
				[440, 100],
			],
		},
	];
	const next = eraseInk(ink, [220, 80], [220, 120]);
	expect(next).toHaveLength(2);
	expect(next.map((d) => d.color)).toEqual([2, 2]);
	expect(ink).toHaveLength(1);
	expect(accept({ type: "sketch", art: next })).toBe(true);
	expect(accept({ type: "sketch", art: [{ ...ink[0], color: 20 }] })).toBe(
		false,
	);
	expect(
		accept({
			type: "sketch",
			art: [
				{
					color: 1,
					p: [
						[0, 20],
						[441, 20],
					],
				},
			],
		}),
	).toBe(false);
});
