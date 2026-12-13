import { expect, it } from "vitest";
import { saveRun } from "../src/scores";
it("个人最佳独立于最近十局", () => {
	let log = saveRun({ best: 0, runs: [] }, 300.035);
	for (let i = 0; i < 20; i++) log = saveRun(log, i);
	expect(log.best).toBe(300);
	expect(log.runs.length).toBe(10);
	expect(log.runs[0]).toBe(19);
});
