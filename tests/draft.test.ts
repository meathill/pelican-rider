import { expect, it } from "vitest";
import { Draft } from "../src/draft";
it("单次拖动擦除只撤销一次，试骑副本和撤销历史独立", () => {
	const draft = new Draft();
	draft.draw([
		[0, 0],
		[10, 0],
	]);
	draft.finish();
	draft.erase([2, 0], [3, 0]);
	draft.erase([3, 0], [4, 0]);
	draft.finish();
	expect(draft.lines.length).toBe(2);
	draft.move(true);
	expect(draft.lines).toEqual([
		[
			[0, 0],
			[10, 0],
		],
	]);
	const copy = draft.snapshot("test");
	copy.lines.splice(0);
	expect(draft.lines.length).toBe(1);
	draft.move(false);
	expect(draft.lines.length).toBe(2);
});
